import { z } from 'zod';
import { cartRepository } from '../data/cartRepository.js';
import { orderRepository } from '../data/orderRepository.js';

export const fecharPedidoSchema = {
  name: 'fechar_pedido',
  description: 'Finaliza a compra a partir do carrinho ativo. IMPORTANTE: só deve ser chamada quando o campo confirmado=true, ou seja, quando o usuário confirmou explicitamente que deseja finalizar o pedido.',
  inputSchema: z.object({
    session_id: z.string().describe('ID da sessão do usuário'),
    confirmado: z.boolean().describe('true somente se o usuário confirmou explicitamente a compra')
  })
};

export async function fecharPedido({ session_id, confirmado }) {
  if (!confirmado) {
    return {
      sucesso: false,
      requer_confirmacao: true,
      erro: 'O pedido não foi finalizado. É necessária confirmação explícita do usuário.'
    };
  }

  const carrinho = cartRepository.getCart(session_id);

  if (carrinho.itens.length === 0) {
    return {
      sucesso: false,
      erro: 'Carrinho vazio. Adicione produtos antes de finalizar o pedido.'
    };
  }

  const numeroPedido = `PED-${crypto.randomUUID().split('-')[0].toUpperCase()}`;
  const prazoEntrega = '3-5 dias úteis';
  const agora = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

  const itensFechados = carrinho.itens.map(({ produto_id, nome, quantidade, preco_unitario, subtotal }) => ({
    produto_id, nome, quantidade, preco_unitario, subtotal
  }));
  const totalFechado = carrinho.total;
  cartRepository.clearCart(session_id);

  // Persiste o pedido para consulta posterior
  const pedido = {
    id: numeroPedido,
    session_id,
    status: 'confirmado',
    historico: [{ evento: 'Pedido confirmado', data: agora }],
    previsao_entrega: prazoEntrega,
    itens: itensFechados,
    total: totalFechado
  };
  orderRepository.setOrder(pedido);

  return {
    sucesso: true,
    numero_pedido: numeroPedido,
    itens: itensFechados,
    total: totalFechado,
    prazo_entrega: prazoEntrega,
    mensagem: `Pedido ${numeroPedido} confirmado! Previsão de entrega: ${prazoEntrega}.`
  };
}
