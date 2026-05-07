import { describe, it, expect, beforeEach } from 'vitest';
import { cartRepository } from '../data/cartRepository.js';
import { verificarCarrinho } from '../tools/verificarCarrinho.js';
import { adicionarAoCarrinho } from '../tools/adicionarAoCarrinho.js';
import { removerDoCarrinho } from '../tools/removerDoCarrinho.js';
import { limparCarrinho } from '../tools/limparCarrinho.js';
import { fecharPedido } from '../tools/fecharPedido.js';

const SESSION = '123e4567-e89b-4d3c-a456-426614174000';

beforeEach(() => {
  cartRepository.clearCart(SESSION);
});

describe('cartRepository', () => {
  it('retorna carrinho vazio para sessão nova', () => {
    const cart = cartRepository.getCart('sessao-nova-xyz');
    expect(cart.itens).toHaveLength(0);
    expect(cart.total).toBe(0);
  });

  it('persiste e recupera um carrinho', () => {
    cartRepository.setCart(SESSION, { itens: [{ nome: 'Tênis', subtotal: 300 }], total: 300 });
    const cart = cartRepository.getCart(SESSION);
    expect(cart.total).toBe(300);
    expect(cart.itens).toHaveLength(1);
  });

  it('limpa o carrinho corretamente', () => {
    cartRepository.setCart(SESSION, { itens: [{ nome: 'Tênis', subtotal: 300 }], total: 300 });
    cartRepository.clearCart(SESSION);
    const cart = cartRepository.getCart(SESSION);
    expect(cart.itens).toHaveLength(0);
    expect(cart.total).toBe(0);
  });
});

describe('verificarCarrinho', () => {
  it('retorna vazio quando carrinho não tem itens', async () => {
    const result = await verificarCarrinho({ session_id: SESSION });
    expect(result.vazio).toBe(true);
    expect(result.itens).toHaveLength(0);
  });

  it('retorna itens e total quando carrinho tem produtos', async () => {
    cartRepository.setCart(SESSION, {
      itens: [{ chave: 'prod-001', produto_id: 'prod-001', nome: 'Tênis Nike', quantidade: 1, preco_unitario: 349.90, subtotal: 349.90 }],
      total: 349.90
    });
    const result = await verificarCarrinho({ session_id: SESSION });
    expect(result.vazio).toBe(false);
    expect(result.total).toBe(349.90);
    expect(result.itens).toHaveLength(1);
  });

  it('não expõe o campo interno chave nos itens retornados', async () => {
    cartRepository.setCart(SESSION, {
      itens: [{ chave: 'prod-001:39', produto_id: 'prod-001', nome: 'Tênis Nike (tam. 39)', quantidade: 1, preco_unitario: 349.90, subtotal: 349.90 }],
      total: 349.90
    });
    const result = await verificarCarrinho({ session_id: SESSION });
    expect(result.itens[0]).not.toHaveProperty('chave');
    expect(result.itens[0]).toHaveProperty('produto_id');
    expect(result.itens[0]).toHaveProperty('quantidade');
    expect(result.itens[0]).toHaveProperty('subtotal');
  });
});

describe('adicionarAoCarrinho', () => {
  it('adiciona produto disponível ao carrinho com sucesso', async () => {
    const result = await adicionarAoCarrinho({ produto_id: 'prod-005', nome_produto: 'Mochila Esportiva Nike Brasilia', quantidade: 1, session_id: SESSION });
    expect(result.sucesso).toBe(true);
    expect(result.item_adicionado.nome).toBeDefined();
    expect(result.carrinho_total).toBeGreaterThan(0);
  });

  it('adiciona produto com tamanho ao carrinho', async () => {
    const result = await adicionarAoCarrinho({ produto_id: 'prod-001', nome_produto: 'Tênis de Corrida Nike Air Zoom', quantidade: 1, session_id: SESSION, tamanho: '39' });
    expect(result.sucesso).toBe(true);
    expect(result.item_adicionado.nome).toContain('39');
    const carrinho = cartRepository.getCart(SESSION);
    expect(carrinho.itens[0].chave).toBe('prod-001:39');
  });

  it('falha ao tentar adicionar produto com tamanhos sem informar o tamanho', async () => {
    const result = await adicionarAoCarrinho({ produto_id: 'prod-001', nome_produto: 'Tênis de Corrida Nike Air Zoom', quantidade: 1, session_id: SESSION });
    expect(result.sucesso).toBe(false);
    expect(result.tamanhos_disponiveis).toBeDefined();
  });

  it('falha ao adicionar produto inexistente', async () => {
    const result = await adicionarAoCarrinho({ produto_id: 'prod-999', nome_produto: 'Produto Inexistente', quantidade: 1, session_id: SESSION });
    expect(result.sucesso).toBe(false);
    expect(result.erro).toBeDefined();
  });

  it('falha quando quantidade excede o estoque', async () => {
    const result = await adicionarAoCarrinho({ produto_id: 'prod-004', nome_produto: 'Notebook Gamer Dell G15', quantidade: 999, session_id: SESSION });
    expect(result.sucesso).toBe(false);
    expect(result.erro).toMatch(/estoque/i);
  });

  it('acumula quantidade ao adicionar o mesmo produto duas vezes', async () => {
    await adicionarAoCarrinho({ produto_id: 'prod-005', nome_produto: 'Mochila Esportiva Nike Brasilia', quantidade: 1, session_id: SESSION });
    await adicionarAoCarrinho({ produto_id: 'prod-005', nome_produto: 'Mochila Esportiva Nike Brasilia', quantidade: 1, session_id: SESSION });
    const carrinho = cartRepository.getCart(SESSION);
    const item = carrinho.itens.find(i => i.produto_id === 'prod-005');
    expect(item.quantidade).toBe(2);
  });
});

describe('removerDoCarrinho', () => {
  beforeEach(async () => {
    await adicionarAoCarrinho({ produto_id: 'prod-005', nome_produto: 'Mochila Esportiva Nike Brasilia', quantidade: 3, session_id: SESSION });
  });

  it('remove item existente do carrinho com sucesso', async () => {
    const result = await removerDoCarrinho({ produto_id: 'prod-005', quantidade: 1, session_id: SESSION });
    expect(result.sucesso).toBe(true);
    const carrinho = cartRepository.getCart(SESSION);
    expect(carrinho.itens[0].quantidade).toBe(2);
  });

  it('remove item completamente quando quantidade >= quantidade no carrinho', async () => {
    const result = await removerDoCarrinho({ produto_id: 'prod-005', quantidade: 10, session_id: SESSION });
    expect(result.sucesso).toBe(true);
    const carrinho = cartRepository.getCart(SESSION);
    expect(carrinho.itens).toHaveLength(0);
  });

  it('falha ao remover produto que não está no carrinho', async () => {
    const result = await removerDoCarrinho({ produto_id: 'prod-004', quantidade: 1, session_id: SESSION });
    expect(result.sucesso).toBe(false);
    expect(result.erro).toBeDefined();
  });

  it('remove item com tamanho pelo chave correto', async () => {
    await adicionarAoCarrinho({ produto_id: 'prod-001', nome_produto: 'Tênis de Corrida Nike Air Zoom', quantidade: 1, session_id: SESSION, tamanho: '39' });
    const result = await removerDoCarrinho({ produto_id: 'prod-001', quantidade: 1, session_id: SESSION, tamanho: '39' });
    expect(result.sucesso).toBe(true);
    const carrinho = cartRepository.getCart(SESSION);
    expect(carrinho.itens.find(i => i.chave === 'prod-001:39')).toBeUndefined();
  });
});

describe('limparCarrinho', () => {
  it('limpa todos os itens do carrinho', async () => {
    await adicionarAoCarrinho({ produto_id: 'prod-005', nome_produto: 'Mochila Esportiva Nike Brasilia', quantidade: 1, session_id: SESSION });
    const result = await limparCarrinho({ session_id: SESSION });
    expect(result.sucesso).toBe(true);
    const carrinho = cartRepository.getCart(SESSION);
    expect(carrinho.itens).toHaveLength(0);
    expect(carrinho.total).toBe(0);
  });

  it('retorna sucesso para carrinho já vazio', async () => {
    const result = await limparCarrinho({ session_id: SESSION });
    expect(result.sucesso).toBe(true);
    expect(result.mensagem).toMatch(/vazio/i);
  });
});

describe('fecharPedido', () => {
  it('recusa fechar pedido sem confirmação explícita', async () => {
    const result = await fecharPedido({ session_id: SESSION, confirmado: false });
    expect(result.sucesso).toBe(false);
    expect(result.requer_confirmacao).toBe(true);
    expect(result.erro).toBeDefined();
  });

  it('recusa fechar pedido com carrinho vazio', async () => {
    const result = await fecharPedido({ session_id: SESSION, confirmado: true });
    expect(result.sucesso).toBe(false);
    expect(result.erro).toMatch(/vazio/i);
  });

  it('fecha pedido com sucesso quando confirmado e carrinho tem itens', async () => {
    cartRepository.setCart(SESSION, {
      itens: [{ chave: 'prod-001', produto_id: 'prod-001', nome: 'Tênis Nike', quantidade: 1, preco_unitario: 349.90, subtotal: 349.90 }],
      total: 349.90
    });
    const result = await fecharPedido({ session_id: SESSION, confirmado: true });
    expect(result.sucesso).toBe(true);
    expect(result.numero_pedido).toMatch(/^PED-/);
    expect(result.prazo_entrega).toBeDefined();
  });

  it('itens do pedido fechado não expõem o campo chave', async () => {
    cartRepository.setCart(SESSION, {
      itens: [{ chave: 'prod-001:39', produto_id: 'prod-001', nome: 'Tênis Nike (tam. 39)', quantidade: 1, preco_unitario: 349.90, subtotal: 349.90 }],
      total: 349.90
    });
    const result = await fecharPedido({ session_id: SESSION, confirmado: true });
    expect(result.itens[0]).not.toHaveProperty('chave');
    expect(result.itens[0]).toHaveProperty('produto_id');
  });

  it('limpa o carrinho após fechar o pedido', async () => {
    cartRepository.setCart(SESSION, {
      itens: [{ chave: 'prod-001', produto_id: 'prod-001', nome: 'Tênis Nike', quantidade: 1, preco_unitario: 349.90, subtotal: 349.90 }],
      total: 349.90
    });
    await fecharPedido({ session_id: SESSION, confirmado: true });
    const carrinho = cartRepository.getCart(SESSION);
    expect(carrinho.itens).toHaveLength(0);
  });
});
