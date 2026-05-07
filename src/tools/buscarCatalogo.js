import { z } from 'zod';
import { produtos } from '../data/mock.js';

export const buscarCatalogoSchema = {
  name: 'buscar_catalogo',
  description: 'Busca produtos no catálogo por termo de pesquisa, categoria e/ou preço máximo. Use esta ferramenta quando o usuário quiser encontrar produtos.',
  inputSchema: z.object({
    query: z.string().optional().describe('Termo de busca, ex: "tênis de corrida", "notebook"'),
    categoria: z.string().optional().describe('Categoria do produto: calcados, eletronicos, acessorios'),
    preco_max: z.number().optional().describe('Preço máximo em reais')
  })
};

export async function buscarCatalogo({ query, categoria, preco_max }) {
  let resultados = [...produtos];

  if (query) {
    const q = query.toLowerCase();
    resultados = resultados.filter(p =>
      p.nome.toLowerCase().includes(q) ||
      p.descricao.toLowerCase().includes(q) ||
      p.categoria.toLowerCase().includes(q)
    );
  }

  if (categoria) {
    resultados = resultados.filter(p => p.categoria === categoria.toLowerCase());
  }

  if (preco_max !== undefined) {
    resultados = resultados.filter(p => p.preco <= preco_max);
  }

  if (resultados.length === 0) {
    return { encontrados: 0, produtos: [], mensagem: 'Nenhum produto encontrado com os filtros informados.' };
  }

  return {
    encontrados: resultados.length,
    produtos: resultados.map(p => ({
      id: p.id,
      nome: p.nome,
      preco: p.preco,
      estoque: p.estoque,
      descricao: p.descricao,
      avaliacao: p.avaliacoes.media
    }))
  };
}
