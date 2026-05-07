/**
 * OrderRepository — gerencia pedidos criados em runtime.
 * Inicializado com os pedidos mock e acumulando os novos gerados pelo fecharPedido.
 *
 * Em produção, esta camada seria substituída por banco de dados.
 */

import { pedidos as pedidosMock } from './mock.js';

// Inicializa com os pedidos do mock para manter compatibilidade com PED-2891, etc.
const store = new Map(Object.entries(pedidosMock));

function getOrder(pedido_id) {
  return store.get(pedido_id.toUpperCase()) ?? null;
}

function setOrder(pedido) {
  store.set(pedido.id.toUpperCase(), pedido);
}

function getOrdersBySession(session_id) {
  return [...store.values()].filter(p => !p.session_id || p.session_id === session_id);
}

export const orderRepository = { getOrder, setOrder, getOrdersBySession };
