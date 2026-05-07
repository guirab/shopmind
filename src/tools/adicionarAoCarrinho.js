import { z } from 'zod';
import { produtos } from '../data/mock.js';
import { cartRepository } from '../data/cartRepository.js';

export const adicionarAoCarrinhoSchema = {
  name: 'adicionar_ao_carrinho',
  description: 'Adiciona um produto ao carrinho do usuário. Verifica disponibilidade em estoque antes de confirmar. Para produtos com tamanhos (calçados, roupas), o campo tamanho é obrigatório — se não souber qual tamanho o usuário quer, pergunte antes de chamar esta ferramenta.',
  inputSchema: z.object({
    produto_id: z.string().describe('ID do produto a adicionar (ex: "prod-004"). Deve ser o id retornado por buscar_catalogo ou ver_produto.'),
    nome_produto: z.string().describe('Nome do produto conforme retornado por buscar_catalogo ou ver_produto. Usado para validar que o produto_id está correto.'),
    quantidade: z.number().int().min(1).describe('Quantidade desejada'),
    session_id: z.string().describe('ID da sessão do usuário'),
    tamanho: z.string().optional().describe('Tamanho do produto (obrigatório para calçados e roupas)')
  })
};

export async function adicionarAoCarrinho({ produto_id, nome_produto, quantidade, session_id, tamanho }) {
  const produto = produtos.find(p => p.id === produto_id);

  if (!produto) {
    return { sucesso: false, erro: `Produto "${produto_id}" não encontrado. Use buscar_catalogo para obter o id correto.` };
  }

  // Valida que o nome bate com o produto encontrado pelo id (evita alucinação de IDs)
  const nomeEsperado = produto.nome.toLowerCase();
  const nomeInformado = nome_produto.toLowerCase();
  if (!nomeEsperado.includes(nomeInformado.split(' ')[0]) && !nomeInformado.includes(nomeEsperado.split(' ')[0])) {
    return {
      sucesso: false,
      erro: `O produto_id "${produto_id}" corresponde a "${produto.nome}", não "${nome_produto}". Chame buscar_catalogo para obter o id correto do produto desejado.`
    };
  }

  const temVariacoes = produto.skus && produto.skus.length > 1;
  if (temVariacoes && !tamanho) {
    const tamanhos = produto.skus.map(s => `${s.tamanho} (${s.estoque} un.)`).join(', ');
    return {
      sucesso: false,
      erro: `Este produto tem tamanhos disponíveis. Informe o tamanho desejado antes de adicionar ao carrinho.`,
      tamanhos_disponiveis: tamanhos
    };
  }

  let estoqueDisponivel = produto.estoque;
  if (tamanho) {
    const sku = produto.skus?.find(s => s.tamanho === tamanho);
    if (!sku) {
      const tamanhos = produto.skus.map(s => s.tamanho).join(', ');
      return { sucesso: false, erro: `Tamanho "${tamanho}" não disponível. Tamanhos disponíveis: ${tamanhos}.` };
    }
    estoqueDisponivel = sku.estoque;
  }

  if (estoqueDisponivel < quantidade) {
    return {
      sucesso: false,
      erro: `Estoque insuficiente${tamanho ? ` para o tamanho ${tamanho}` : ''}. Disponível: ${estoqueDisponivel} unidade(s).`
    };
  }

  // NOTA: a verificação de estoque e o decremento abaixo não são atômicos.
  // Em ambiente com múltiplas requisições simultâneas para a mesma sessão,
  // há risco de race condition. Soluções por escopo:
  //   - In-process (este contexto): usar async-mutex (npm) para serializar
  //     acesso ao estoque por produto_id com um Mutex/Semaphore.
  //   - Produção multi-instância: transação no banco de dados ou Redis SETNX
  //     com TTL para garantir atomicidade entre processos.
  const carrinho = cartRepository.getCart(session_id);
  const chaveItem = tamanho ? `${produto_id}:${tamanho}` : produto_id;
  const itemExistente = carrinho.itens.find(i => i.chave === chaveItem);

  if (itemExistente) {
    itemExistente.quantidade += quantidade;
    itemExistente.subtotal = itemExistente.quantidade * itemExistente.preco_unitario;
  } else {
    carrinho.itens.push({
      chave: chaveItem,
      produto_id,
      nome: produto.nome + (tamanho ? ` (tam. ${tamanho})` : ''),
      quantidade,
      preco_unitario: produto.preco,
      subtotal: produto.preco * quantidade
    });
  }

  carrinho.total = carrinho.itens.reduce((acc, i) => acc + i.subtotal, 0);
  cartRepository.setCart(session_id, carrinho);

  if (tamanho) {
    const sku = produto.skus.find(s => s.tamanho === tamanho);
    if (sku) sku.estoque -= quantidade;
  }
  produto.estoque -= quantidade;

  return {
    sucesso: true,
    mensagem: `"${produto.nome}"${tamanho ? ` (tam. ${tamanho})` : ''} adicionado ao carrinho com sucesso.`,
    item_adicionado: {
      nome: produto.nome + (tamanho ? ` (tam. ${tamanho})` : ''),
      quantidade,
      preco_unitario: produto.preco,
      subtotal: produto.preco * quantidade
    },
    carrinho_total: carrinho.total
  };
}
