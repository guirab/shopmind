import { z } from 'zod';
import { produtos } from '../data/mock.js';

export const verProdutoSchema = {
  name: 'ver_produto',
  description: 'Retorna detalhes completos de um produto: especificações técnicas, avaliações, estoque por SKU e prazo de entrega. Use quando o usuário quiser mais informações sobre um produto específico.',
  inputSchema: z.object({
    produto_id: z.string().describe('ID do produto, ex: "prod-001"')
  })
};

export async function verProduto({ produto_id }) {
  const produto = produtos.find(p => p.id === produto_id);

  if (!produto) {
    return { encontrado: false, erro: `Produto com id "${produto_id}" não encontrado.` };
  }

  const disponivel = produto.estoque > 0;

  return {
    encontrado: true,
    id: produto.id,
    nome: produto.nome,
    preco: produto.preco,
    descricao: produto.descricao,
    especificacoes: produto.especificacoes,
    avaliacoes: produto.avaliacoes,
    estoque_total: produto.estoque,
    disponivel,
    skus: produto.skus,
    prazo_entrega: produto.prazo_entrega
  };
}
