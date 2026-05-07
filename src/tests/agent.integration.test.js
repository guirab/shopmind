/**
 * Testes de integração dos cenários do enunciado.
 *
 * Estes testes mocam o ai.generate do Genkit para simular respostas do LLM
 * e verificam que o agente orquestra as ferramentas corretamente — sem
 * depender de uma chave de API real.
 *
 * Cenários cobertos:
 *   1. Busca simples — chama buscar_catalogo, não chama outras tools
 *   2. Fluxo encadeado — ver_produto → adicionar_ao_carrinho em sequência
 *   3. Confirmação antes de fechar — verificar_carrinho → aguarda confirmação
 *   4. Consulta de status — consultar_pedido resume o status
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cartRepository } from '../data/cartRepository.js';

// --------------------------------------------------------------------------
// Mock do módulo genkit — deve ser declarado antes dos imports que o usam
// --------------------------------------------------------------------------
const mockGenerate = vi.fn();

vi.mock('genkit', () => ({
  genkit: () => ({
    defineFlow: (_config, fn) => fn,
    defineTool: (schema, impl) => ({ ...schema, impl }),
    generate: mockGenerate
  })
}));

vi.mock('@genkit-ai/compat-oai/openai', () => ({
  openAI: () => ({}),
  model: () => 'gpt-4o-mock'
}));

// Import do agente DEPOIS dos mocks
const { runAgent } = await import('../agent/agent.js');

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------
const SESSION = '123e4567-e89b-4d3c-a456-426614174001';

/** Monta uma resposta simulada do LLM sem tool calls (resposta final). */
function textResponse(text) {
  return { toolRequests: [], text, messages: [{ role: 'model', content: [{ text }] }] };
}

/**
 * Monta uma resposta simulada do LLM com tool calls.
 * @param {Array<{name: string, input: object, ref?: string}>} calls
 */
function toolResponse(calls) {
  const toolRequests = calls.map(c => ({
    toolRequest: { name: c.name, input: c.input, ref: c.ref ?? c.name }
  }));
  return {
    toolRequests,
    text: '',
    messages: [{ role: 'model', content: toolRequests }]
  };
}

// --------------------------------------------------------------------------
// Cenário 1 — Busca simples
// --------------------------------------------------------------------------
describe('Cenário 1 — Busca simples', () => {
  beforeEach(() => {
    mockGenerate.mockReset();
  });

  it('chama buscar_catalogo e retorna resposta sem chamar outras ferramentas', async () => {
    // 1ª chamada ao LLM → pede buscar_catalogo
    mockGenerate.mockResolvedValueOnce(
      toolResponse([{ name: 'buscar_catalogo', input: { query: 'tênis de corrida', preco_max: 400 } }])
    );
    // 2ª chamada ao LLM → resposta final com os produtos
    mockGenerate.mockResolvedValueOnce(
      textResponse('Encontrei 2 opções de tênis de corrida até R$ 400: Nike Air Zoom (R$ 349,90) e Asics Gel-Nimbus (R$ 299,90).')
    );

    const result = await runAgent({ message: 'Quero um tênis de corrida até R$ 400', session_id: SESSION });

    expect(result.response).toContain('tênis');
    expect(result.tool_calls_log).toHaveLength(1);
    expect(result.tool_calls_log[0].tool).toBe('buscar_catalogo');
    expect(result.tool_calls_log[0].input.preco_max).toBe(400);

    // Não deve ter chamado nenhuma outra ferramenta
    const toolsChamadas = result.tool_calls_log.map(t => t.tool);
    expect(toolsChamadas).not.toContain('ver_produto');
    expect(toolsChamadas).not.toContain('adicionar_ao_carrinho');
  });
});

// --------------------------------------------------------------------------
// Cenário 2 — Fluxo encadeado: ver_produto → adicionar_ao_carrinho
// --------------------------------------------------------------------------
describe('Cenário 2 — Fluxo encadeado', () => {
  beforeEach(() => {
    mockGenerate.mockReset();
    cartRepository.clearCart(SESSION);
  });

  it('encadeia ver_produto e adicionar_ao_carrinho em sequência', async () => {
    // 1ª chamada → ver_produto
    mockGenerate.mockResolvedValueOnce(
      toolResponse([{ name: 'ver_produto', input: { produto_id: 'prod-005' } }])
    );
    // 2ª chamada → adicionar_ao_carrinho (prod-005 tem SKU único, não exige tamanho)
    mockGenerate.mockResolvedValueOnce(
      toolResponse([{ name: 'adicionar_ao_carrinho', input: { produto_id: 'prod-005', nome_produto: 'Mochila Esportiva Nike Brasilia', quantidade: 1, session_id: SESSION } }])
    );
    // 3ª chamada → resposta final
    mockGenerate.mockResolvedValueOnce(
      textResponse('Adicionei a Mochila Esportiva Nike Brasilia ao seu carrinho. Total: R$ 189,90.')
    );

    const result = await runAgent({
      message: 'Me mostra detalhes da mochila Nike e, se disponível, coloca no carrinho',
      session_id: SESSION
    });

    const toolsChamadas = result.tool_calls_log.map(t => t.tool);
    expect(toolsChamadas).toContain('ver_produto');
    expect(toolsChamadas).toContain('adicionar_ao_carrinho');

    // ver_produto deve ter sido chamado ANTES de adicionar_ao_carrinho
    const idxVer = toolsChamadas.indexOf('ver_produto');
    const idxAdd = toolsChamadas.indexOf('adicionar_ao_carrinho');
    expect(idxVer).toBeLessThan(idxAdd);

    // Produto deve ter sido efetivamente adicionado ao carrinho
    const carrinho = cartRepository.getCart(SESSION);
    expect(carrinho.itens.length).toBeGreaterThan(0);
  });
});

// --------------------------------------------------------------------------
// Cenário 3 — Confirmação antes de fechar pedido
// --------------------------------------------------------------------------
describe('Cenário 3 — Confirmação antes de fechar', () => {
  beforeEach(() => {
    mockGenerate.mockReset();
    cartRepository.clearCart(SESSION);
    // Popula o carrinho para o cenário
    cartRepository.setCart(SESSION, {
      itens: [{ produto_id: 'prod-001', nome: 'Tênis Nike', quantidade: 1, preco_unitario: 349.90, subtotal: 349.90 }],
      total: 349.90
    });
  });

  it('chama verificar_carrinho e NÃO fecha o pedido antes da confirmação', async () => {
    // LLM chama verificar_carrinho para apresentar resumo
    mockGenerate.mockResolvedValueOnce(
      toolResponse([{ name: 'verificar_carrinho', input: { session_id: SESSION } }])
    );
    // LLM pede confirmação ao usuário (sem chamar fechar_pedido)
    mockGenerate.mockResolvedValueOnce(
      textResponse('Seu carrinho tem: Tênis Nike R$ 349,90. Confirma o fechamento do pedido?')
    );

    const result = await runAgent({ message: 'Fecha o pedido pra mim', session_id: SESSION });

    const toolsChamadas = result.tool_calls_log.map(t => t.tool);
    expect(toolsChamadas).toContain('verificar_carrinho');
    expect(toolsChamadas).not.toContain('fechar_pedido');
    expect(result.response).toMatch(/confirm/i);
  });

  it('fecha o pedido após confirmação explícita do usuário', async () => {
    // LLM chama fechar_pedido com confirmado=true após confirmação
    mockGenerate.mockResolvedValueOnce(
      toolResponse([{ name: 'fechar_pedido', input: { session_id: SESSION, confirmado: true } }])
    );
    mockGenerate.mockResolvedValueOnce(
      textResponse('Pedido PED-XXXXX confirmado! Previsão de entrega: 3-5 dias úteis.')
    );

    const result = await runAgent({ message: 'Sim, pode fechar', session_id: SESSION });

    const toolsChamadas = result.tool_calls_log.map(t => t.tool);
    expect(toolsChamadas).toContain('fechar_pedido');

    const logFechar = result.tool_calls_log.find(t => t.tool === 'fechar_pedido');
    expect(logFechar.input.confirmado).toBe(true);
    expect(logFechar.output.sucesso).toBe(true);
    expect(logFechar.output.numero_pedido).toMatch(/^PED-/);
  });

  it('fechar_pedido com confirmado=false nunca gera pedido', async () => {
    // Garante que mesmo se o LLM errar e passar confirmado=false, a tool rejeita
    mockGenerate.mockResolvedValueOnce(
      toolResponse([{ name: 'fechar_pedido', input: { session_id: SESSION, confirmado: false } }])
    );
    mockGenerate.mockResolvedValueOnce(
      textResponse('Pedido não finalizado. Você confirma o fechamento?')
    );

    const result = await runAgent({ message: 'fecha', session_id: SESSION });

    const logFechar = result.tool_calls_log.find(t => t.tool === 'fechar_pedido');
    expect(logFechar.output.sucesso).toBe(false);
    expect(logFechar.output.requer_confirmacao).toBe(true);
  });
});

// --------------------------------------------------------------------------
// Cenário 4 — Consulta de status de pedido
// --------------------------------------------------------------------------
describe('Cenário 4 — Consulta de status', () => {
  beforeEach(() => {
    mockGenerate.mockReset();
  });

  it('chama consultar_pedido e resume o status sem inventar dados', async () => {
    mockGenerate.mockResolvedValueOnce(
      toolResponse([{ name: 'consultar_pedido', input: { pedido_id: 'PED-2891' } }])
    );
    mockGenerate.mockResolvedValueOnce(
      textResponse('Seu pedido PED-2891 está enviado e tem previsão de entrega para 06/05/2025.')
    );

    const result = await runAgent({ message: 'Cadê meu pedido #PED-2891?', session_id: SESSION });

    expect(result.tool_calls_log).toHaveLength(1);
    expect(result.tool_calls_log[0].tool).toBe('consultar_pedido');
    expect(result.tool_calls_log[0].input.pedido_id).toBe('PED-2891');
    expect(result.tool_calls_log[0].output.encontrado).toBe(true);
    expect(result.tool_calls_log[0].output.status).toBe('enviado');
  });

  it('retorna erro amigável para pedido inexistente', async () => {
    mockGenerate.mockResolvedValueOnce(
      toolResponse([{ name: 'consultar_pedido', input: { pedido_id: 'PED-0000' } }])
    );
    mockGenerate.mockResolvedValueOnce(
      textResponse('Não encontrei o pedido PED-0000. Verifique o número e tente novamente.')
    );

    const result = await runAgent({ message: 'Cadê meu pedido #PED-0000?', session_id: SESSION });

    const log = result.tool_calls_log[0];
    expect(log.output.encontrado).toBe(false);
    expect(log.output.erro).toBeDefined();
  });
});
