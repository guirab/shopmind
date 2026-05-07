import { z } from 'zod';
import { orderRepository } from '../data/orderRepository.js';

export const consultarPedidoSchema = {
  name: 'consultar_pedido',
  description: 'Retorna status e histórico completo de um pedido existente. Use quando o usuário perguntar sobre o status de um pedido específico.',
  inputSchema: z.object({
    pedido_id: z.string().describe('Número do pedido, ex: "PED-2891"')
  })
};

export async function consultarPedido({ pedido_id }) {
  const pedido = orderRepository.getOrder(pedido_id);

  if (!pedido) {
    return {
      encontrado: false,
      erro: `Pedido "${pedido_id}" não encontrado. Verifique o número e tente novamente.`
    };
  }

  const statusLabel = {
    confirmado: 'Confirmado',
    em_separacao: 'Em separação',
    enviado: 'Enviado',
    entregue: 'Entregue'
  };

  return {
    encontrado: true,
    id: pedido.id,
    status: pedido.status,
    status_label: statusLabel[pedido.status] || pedido.status,
    historico: pedido.historico,
    previsao_entrega: pedido.previsao_entrega,
    itens: pedido.itens,
    total: pedido.total
  };
}
