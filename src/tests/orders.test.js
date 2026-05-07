import { describe, it, expect } from 'vitest';
import { consultarPedido } from '../tools/consultarPedido.js';
import { listarPedidos } from '../tools/listarPedidos.js';

describe('consultarPedido', () => {
  it('retorna status e histórico de pedido existente', async () => {
    const result = await consultarPedido({ pedido_id: 'PED-2891' });
    expect(result.encontrado).toBe(true);
    expect(result.id).toBe('PED-2891');
    expect(result.status).toBeDefined();
    expect(result.status_label).toBeDefined();
    expect(result.historico).toBeInstanceOf(Array);
    expect(result.historico.length).toBeGreaterThan(0);
  });

  it('é case-insensitive para o id do pedido', async () => {
    const result = await consultarPedido({ pedido_id: 'ped-2891' });
    expect(result.encontrado).toBe(true);
  });

  it('retorna erro para pedido inexistente', async () => {
    const result = await consultarPedido({ pedido_id: 'PED-0000' });
    expect(result.encontrado).toBe(false);
    expect(result.erro).toBeDefined();
  });

  it('retorna campos obrigatórios no pedido', async () => {
    const result = await consultarPedido({ pedido_id: 'PED-2891' });
    expect(result).toHaveProperty('itens');
    expect(result).toHaveProperty('total');
    expect(result).toHaveProperty('previsao_entrega');
  });
});

describe('listarPedidos', () => {
  it('retorna os pedidos mock para qualquer sessão', async () => {
    const result = await listarPedidos({ session_id: 'qualquer-sessao' });
    expect(result.encontrados).toBeGreaterThan(0);
    expect(result.pedidos).toBeInstanceOf(Array);
  });

  it('retorna campos obrigatórios em cada pedido', async () => {
    const result = await listarPedidos({ session_id: 'qualquer-sessao' });
    result.pedidos.forEach(p => {
      expect(p).toHaveProperty('id');
      expect(p).toHaveProperty('status');
      expect(p).toHaveProperty('status_label');
      expect(p).toHaveProperty('total');
      expect(p).toHaveProperty('itens');
    });
  });

  it('retorna status bruto e label traduzida separadamente', async () => {
    const result = await listarPedidos({ session_id: 'qualquer-sessao' });
    const enviado = result.pedidos.find(p => p.id === 'PED-2891');
    expect(enviado.status).toBe('enviado');
    expect(enviado.status_label).toBe('Enviado');
  });

  it('inclui pedidos da sessão junto com os mocks', async () => {
    const SESSION = '123e4567-e89b-4d3c-a456-426614174000';
    const { orderRepository } = await import('../data/orderRepository.js');
    orderRepository.setOrder({ id: 'PED-TEST', session_id: SESSION, status: 'confirmado', total: 100, itens: [], previsao_entrega: '3-5 dias' });
    const result = await listarPedidos({ session_id: SESSION });
    const ids = result.pedidos.map(p => p.id);
    expect(ids).toContain('PED-TEST');
    expect(ids).toContain('PED-2891');
  });
});
