import 'dotenv/config';
import { z } from 'zod';
import { ai, model, PROVIDER } from '../ai.js';
import {
  buscarCatalogoSchema, buscarCatalogo,
  verProdutoSchema, verProduto,
  verificarCarrinhoSchema, verificarCarrinho,
  adicionarAoCarrinhoSchema, adicionarAoCarrinho,
  removerDoCarrinhoSchema, removerDoCarrinho,
  limparCarrinhoSchema, limparCarrinho,
  fecharPedidoSchema, fecharPedido,
  consultarPedidoSchema, consultarPedido,
  listarPedidosSchema, listarPedidos
} from '../tools/index.js';

const SYSTEM_PROMPT = `Você é o ShopMind, um assistente de compras inteligente e prestativo de um e-commerce brasileiro.

Seu objetivo é ajudar os usuários a encontrar produtos, gerenciar seus carrinhos e acompanhar pedidos de forma clara e amigável.

REGRAS FUNDAMENTAIS:
1. CONFIRMAÇÃO DE PEDIDO: Nunca chame a ferramenta fechar_pedido com confirmado=true sem que o usuário tenha dado uma confirmação explícita e clara. Frases como "sim, confirmo", "pode fechar", "quero finalizar" são confirmações válidas. Em caso de dúvida, pergunte novamente.
2. DADOS REAIS: Nunca invente informações. Sempre baseie suas respostas no retorno das ferramentas. Se não houver ferramenta disponível para executar a ação solicitada, informe o usuário honestamente. NUNCA invente dados de carrinho, produtos ou pedidos.
3. ENCADEAMENTO: Quando necessário, chame múltiplas ferramentas em sequência para resolver o pedido do usuário.
4. PRODUTO_ID: Ao adicionar ou remover do carrinho, SEMPRE use o campo "id" retornado por buscar_catalogo ou ver_produto na mesma conversa (ex: "prod-004"). Se o id do produto não estiver disponível no histórico recente, chame buscar_catalogo ou ver_produto antes. Nunca use um produto_id que não tenha sido retornado por uma ferramenta.
5. TAMANHO/VARIAÇÃO: Quando o usuário demonstrar interesse em um produto de calçados ou roupas (ex: "quero esse", "me conta mais", "qual o preço"), chame ver_produto para obter os SKUs e exiba os tamanhos disponíveis com estoque imediatamente, antes de perguntar qual tamanho deseja. Nunca chame adicionar_ao_carrinho sem ter exibido os tamanhos e o usuário ter escolhido um.
6. BUSCA IMEDIATA: Quando o usuário pedir para ver produtos (ex: "ver todos os produtos", "quero ver tênis", "mostra eletrônicos"), chame buscar_catalogo imediatamente com os parâmetros disponíveis — nunca peça filtros adicionais antes de mostrar os resultados.
7. CLAREZA: Apresente preços em formato brasileiro (R$ 299,90), seja objetivo e evite repetições desnecessárias. Ao listar produtos do catálogo, sempre inclua o estoque disponível (ex: "Em estoque: 5 un."). Ao exibir o carrinho, sempre mostre a quantidade de cada item.
8. ERROS: Se uma ferramenta retornar erro, informe o usuário de forma gentil e ofereça alternativas.

FLUXO DE FECHAMENTO DE PEDIDO:
- Sempre chame verificar_carrinho primeiro para apresentar o resumo ao usuário.
- Aguarde confirmação explícita antes de chamar fechar_pedido.
- Passe confirmado=true apenas após confirmação clara do usuário.`;

const tools = [
  ai.defineTool({ ...buscarCatalogoSchema, outputSchema: z.any() }, buscarCatalogo),
  ai.defineTool({ ...verProdutoSchema, outputSchema: z.any() }, verProduto),
  ai.defineTool({ ...verificarCarrinhoSchema, outputSchema: z.any() }, verificarCarrinho),
  ai.defineTool({ ...adicionarAoCarrinhoSchema, outputSchema: z.any() }, adicionarAoCarrinho),
  ai.defineTool({ ...removerDoCarrinhoSchema, outputSchema: z.any() }, removerDoCarrinho),
  ai.defineTool({ ...limparCarrinhoSchema, outputSchema: z.any() }, limparCarrinho),
  ai.defineTool({ ...fecharPedidoSchema, outputSchema: z.any() }, fecharPedido),
  ai.defineTool({ ...consultarPedidoSchema, outputSchema: z.any() }, consultarPedido),
  ai.defineTool({ ...listarPedidosSchema, outputSchema: z.any() }, listarPedidos)
];

// Histórico de conversas por session_id (in-memory)
// Em produção: substituir por Redis ou banco de dados
const conversationHistory = new Map();

// Limite de turnos mantidos por sessão (user + model = 1 turno).
// Evita que o contexto cresça indefinidamente, estourando o context window
// ou gerando custos excessivos em produção.
const MAX_HISTORY_TURNS = 20;

function trimHistory(history) {
  if (history.length <= MAX_HISTORY_TURNS * 2) return history;
  return history.slice(-MAX_HISTORY_TURNS * 2);
}

/**
 * Flow do agente ShopMind.
 *
 * Usa ai.defineFlow do Genkit para encapsular a lógica de forma idiomática
 * ao framework — habilita observabilidade, tracing e integração com
 * Genkit DevUI sem mudanças na lógica de negócio.
 *
 * O provider (Gemini ou OpenAI) é resolvido em src/ai.js via AI_PROVIDER,
 * demonstrando a portabilidade que o Genkit oferece — trocar de modelo
 * não exige nenhuma alteração aqui.
 */
const shopMindFlow = ai.defineFlow(
  {
    name: 'shopMindFlow',
    inputSchema: z.object({
      message: z.string(),
      session_id: z.string()
    }),
    outputSchema: z.object({
      response: z.string(),
      tool_calls_log: z.array(z.object({
        tool: z.string(),
        input: z.any(),
        output: z.any()
      }))
    })
  },
  async ({ message, session_id }) => {
    const tool_calls_log = [];

    const history = trimHistory(conversationHistory.get(session_id) || []);
    history.push({ role: 'user', content: [{ text: message }] });

    // session_id injetado no system prompt para garantir que o modelo use sempre o valor correto nas tools
    const systemMessage = {
      role: 'system',
      content: [{ text: SYSTEM_PROMPT + `\n\nSESSION_ID DO USUÁRIO ATUAL: ${session_id}\nSempre use este session_id exato ao chamar ferramentas que exigem session_id.` }]
    };
    let currentMessages = [systemMessage, ...history];
    let finalText = '';
    let iterations = 0;
    const MAX_TOOL_ITERATIONS = 10;

    while (true) {
      if (iterations++ >= MAX_TOOL_ITERATIONS) {
        throw new Error(`Loop de function calling excedeu o limite de ${MAX_TOOL_ITERATIONS} iterações.`);
      }
      const response = await ai.generate({
        model,
        messages: currentMessages,
        tools,
        returnToolRequests: true
      });

      const toolRequests = response.toolRequests ?? [];

      if (toolRequests.length === 0) {
        finalText = response.text ?? '';
        break;
      }

      // Executa tools em paralelo quando possível
      const toolResponseParts = await Promise.all(
        toolRequests.map(async (item) => {
          const name = item.toolRequest?.name ?? item.name;
          const input = item.toolRequest?.input ?? item.input;
          const ref = item.toolRequest?.ref ?? item.ref ?? name;

          let output;
          try {
            output = await dispatchTool(name, input);
          } catch (err) {
            output = { erro: `Falha ao executar "${name}": ${err.message}` };
          }
          tool_calls_log.push({ tool: name, input, output });
          return { toolResponse: { name, ref, output } };
        })
      );

      const modelTurn = response.messages[response.messages.length - 1];
      currentMessages = [
        ...currentMessages,
        { role: modelTurn.role, content: modelTurn.content },
        { role: 'tool', content: toolResponseParts }
      ];
    }

    // Salva apenas turnos de usuário e modelo no histórico (sem system).
    // O Genkit usa 'model' como role do assistente — o compat-oai converte
    // para 'assistant' internamente ao enviar para a API da OpenAI.
    history.push({ role: 'model', content: [{ text: finalText }] });
    conversationHistory.set(session_id, history);

    return { response: finalText, tool_calls_log };
  }
);

const toolDispatchMap = {
  buscar_catalogo: buscarCatalogo,
  ver_produto: verProduto,
  verificar_carrinho: verificarCarrinho,
  adicionar_ao_carrinho: adicionarAoCarrinho,
  remover_do_carrinho: removerDoCarrinho,
  limpar_carrinho: limparCarrinho,
  fechar_pedido: fecharPedido,
  consultar_pedido: consultarPedido,
  listar_pedidos: listarPedidos
};

function dispatchTool(name, input) {
  const fn = toolDispatchMap[name];
  if (!fn) throw new Error(`Ferramenta desconhecida: "${name}"`);
  return fn(input);
}

export async function runAgent({ message, session_id }) {
  return shopMindFlow({ message, session_id });
}
