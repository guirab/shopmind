import { z } from 'zod';
import { produtos } from '../data/mock.js';
import { cartRepository } from '../data/cartRepository.js';

export const limparCarrinhoSchema = {
  name: 'limpar_carrinho',
  description: 'Remove todos os itens do carrinho do usuário. Use quando o usuário pedir para limpar, esvaziar ou resetar o carrinho.',
  inputSchema: z.object({
    session_id: z.string().describe('ID da sessão do usuário')
  })
};

export async function limparCarrinho({ session_id }) {
  const carrinho = cartRepository.getCart(session_id);

  if (carrinho.itens.length === 0) {
    return { sucesso: true, mensagem: 'O carrinho já estava vazio.' };
  }

  for (const item of carrinho.itens) {
    const produto = produtos.find(p => p.id === item.produto_id);
    if (!produto) continue;
    const tamanho = item.chave?.includes(':') ? item.chave.split(':')[1] : null;
    if (tamanho) {
      const sku = produto.skus?.find(s => s.tamanho === tamanho);
      if (sku) sku.estoque += item.quantidade;
    }
    produto.estoque += item.quantidade;
  }

  const totalItens = carrinho.itens.length;
  cartRepository.clearCart(session_id);

  return {
    sucesso: true,
    mensagem: `Carrinho limpo com sucesso. ${totalItens} item(ns) removido(s).`
  };
}
