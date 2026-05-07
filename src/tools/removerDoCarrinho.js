import { z } from 'zod';
import { produtos } from '../data/mock.js';
import { cartRepository } from '../data/cartRepository.js';

export const removerDoCarrinhoSchema = {
  name: 'remover_do_carrinho',
  description: 'Remove uma quantidade de um produto do carrinho. Se a quantidade for maior ou igual à quantidade atual, o item é removido completamente. Para produtos adicionados com tamanho, informe o mesmo tamanho usado ao adicionar.',
  inputSchema: z.object({
    produto_id: z.string().describe('ID do produto a remover (ex: "prod-004")'),
    quantidade: z.number().int().min(1).describe('Quantidade a remover'),
    session_id: z.string().describe('ID da sessão do usuário'),
    tamanho: z.string().optional().describe('Tamanho do item a remover (obrigatório quando o produto foi adicionado com tamanho)')
  })
};

export async function removerDoCarrinho({ produto_id, quantidade, session_id, tamanho }) {
  const carrinho = cartRepository.getCart(session_id);
  const chave = tamanho ? `${produto_id}:${tamanho}` : produto_id;
  const index = carrinho.itens.findIndex(i => i.chave === chave);

  if (index === -1) {
    return { sucesso: false, erro: `Produto "${produto_id}"${tamanho ? ` (tam. ${tamanho})` : ''} não encontrado no carrinho.` };
  }

  const item = carrinho.itens[index];
  const qtdRemovida = Math.min(quantidade, item.quantidade);

  const produto = produtos.find(p => p.id === produto_id);
  if (produto) {
    if (tamanho) {
      const sku = produto.skus?.find(s => s.tamanho === tamanho);
      if (sku) sku.estoque += qtdRemovida;
    }
    produto.estoque += qtdRemovida;
  }

  if (quantidade >= item.quantidade) {
    carrinho.itens.splice(index, 1);
  } else {
    item.quantidade -= quantidade;
    item.subtotal = item.quantidade * item.preco_unitario;
  }

  carrinho.total = carrinho.itens.reduce((acc, i) => acc + i.subtotal, 0);
  cartRepository.setCart(session_id, carrinho);

  return {
    sucesso: true,
    mensagem: `${qtdRemovida} unidade(s) de "${item.nome}" removida(s) do carrinho.`,
    carrinho_total: carrinho.total
  };
}
