import { z } from 'zod';
import { orderRepository } from '../data/orderRepository.js';

export const listarPedidosSchema = {
  name: 'listar_pedidos',
  description: 'Lista todos os pedidos da sessão do usuário, incluindo status e total. Use quando o usuário quiser ver seu histórico de pedidos.',
  inputSchema: z.object({
    session_id: z.string().describe('ID da sessão do usuário')
  })
};

const STATUS_LABEL = {
  confirmado: 'Confirmado',
  em_separacao: 'Em separação',
  enviado: 'Enviado',
  entregue: 'Entregue'
};

function normalizeItem(i) {
  const preco_unitario = i.preco_unitario ?? i.preco;
  return {
    nome: i.nome,
    quantidade: i.quantidade,
    preco_unitario,
    subtotal: i.subtotal ?? preco_unitario * i.quantidade
  };
}

export async function listarPedidos({ session_id }) {
  const pedidos = orderRepository.getOrdersBySession(session_id);

  if (pedidos.length === 0) {
    return { encontrados: 0, pedidos: [], mensagem: 'Nenhum pedido encontrado para esta sessão.' };
  }

  return {
    encontrados: pedidos.length,
    pedidos: pedidos.map(p => ({
      id: p.id,
      status: p.status,
      status_label: STATUS_LABEL[p.status] || p.status,
      total: p.total,
      previsao_entrega: p.previsao_entrega,
      itens: p.itens.map(normalizeItem)
    }))
  };
}
