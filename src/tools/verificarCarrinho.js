import { z } from 'zod';
import { cartRepository } from '../data/cartRepository.js';

export const verificarCarrinhoSchema = {
  name: 'verificar_carrinho',
  description: 'Retorna os itens atuais no carrinho do usuário com quantidades, subtotais e total. Use antes de fechar um pedido ou quando o usuário quiser ver o carrinho.',
  inputSchema: z.object({
    session_id: z.string().describe('ID da sessão do usuário')
  })
};

export async function verificarCarrinho({ session_id }) {
  const carrinho = cartRepository.getCart(session_id);

  if (carrinho.itens.length === 0) {
    return { vazio: true, itens: [], total: 0, mensagem: 'O carrinho está vazio.' };
  }

  const itens = carrinho.itens.map(({ produto_id, nome, quantidade, preco_unitario, subtotal }) => ({
    produto_id, nome, quantidade, preco_unitario, subtotal
  }));

  return { vazio: false, itens, total: carrinho.total };
}
