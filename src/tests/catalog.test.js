import { describe, it, expect } from 'vitest';
import { buscarCatalogo } from '../tools/buscarCatalogo.js';
import { verProduto } from '../tools/verProduto.js';

describe('buscarCatalogo', () => {
  it('retorna produtos que correspondem ao termo de busca', async () => {
    const result = await buscarCatalogo({ query: 'tênis' });
    expect(result.encontrados).toBeGreaterThan(0);
    result.produtos.forEach(p => {
      expect(p.nome.toLowerCase() + p.descricao?.toLowerCase()).toMatch(/tênis/i);
    });
  });

  it('filtra por preço máximo', async () => {
    const result = await buscarCatalogo({ query: 'tênis', preco_max: 300 });
    result.produtos.forEach(p => {
      expect(p.preco).toBeLessThanOrEqual(300);
    });
  });

  it('filtra por categoria', async () => {
    const result = await buscarCatalogo({ categoria: 'eletronicos' });
    expect(result.encontrados).toBeGreaterThan(0);
    result.produtos.forEach(p => {
      expect(p).toHaveProperty('id');
      expect(p).toHaveProperty('preco');
    });
  });

  it('retorna mensagem quando nenhum produto é encontrado', async () => {
    const result = await buscarCatalogo({ query: 'produto-inexistente-xyz' });
    expect(result.encontrados).toBe(0);
    expect(result.produtos).toHaveLength(0);
    expect(result.mensagem).toBeDefined();
  });

  it('retorna campos obrigatórios em cada produto', async () => {
    const result = await buscarCatalogo({ query: 'tênis' });
    result.produtos.forEach(p => {
      expect(p).toHaveProperty('id');
      expect(p).toHaveProperty('nome');
      expect(p).toHaveProperty('preco');
      expect(p).toHaveProperty('estoque');
    });
  });
});

describe('verProduto', () => {
  it('retorna detalhes completos de um produto existente', async () => {
    const result = await verProduto({ produto_id: 'prod-001' });
    expect(result.id).toBe('prod-001');
    expect(result).toHaveProperty('especificacoes');
    expect(result).toHaveProperty('avaliacoes');
    expect(result).toHaveProperty('skus');
    expect(result).toHaveProperty('prazo_entrega');
  });

  it('indica disponibilidade corretamente quando há estoque', async () => {
    const result = await verProduto({ produto_id: 'prod-001' });
    expect(result.disponivel).toBe(true);
    expect(result.estoque_total).toBeGreaterThan(0);
  });

  it('retorna encontrado: true para produto existente', async () => {
    const result = await verProduto({ produto_id: 'prod-001' });
    expect(result.encontrado).toBe(true);
  });

  it('retorna erro para produto inexistente', async () => {
    const result = await verProduto({ produto_id: 'prod-999' });
    expect(result.encontrado).toBe(false);
    expect(result).toHaveProperty('erro');
    expect(result.erro).toMatch(/não encontrado/i);
  });
});
