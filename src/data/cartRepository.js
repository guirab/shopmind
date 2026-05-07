/**
 * CartRepository — gerencia estado mutável dos carrinhos em memória.
 * Separado dos dados estáticos de mock para não misturar
 * dados de referência com estado da aplicação.
 *
 * Em produção, esta camada seria substituída por Redis ou banco de dados.
 */

const store = new Map();

function getCart(session_id) {
  if (!store.has(session_id)) {
    store.set(session_id, { itens: [], total: 0 });
  }
  return store.get(session_id);
}

function setCart(session_id, cart) {
  store.set(session_id, cart);
}

function clearCart(session_id) {
  store.set(session_id, { itens: [], total: 0 });
}

export const cartRepository = { getCart, setCart, clearCart };
