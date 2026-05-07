// Mock data para todas as ferramentas do ShopMind

export const produtos = [
  {
    id: "prod-001",
    nome: "Tênis de Corrida Nike Air Zoom",
    categoria: "calcados",
    preco: 349.90,
    estoque: 12,
    descricao: "Tênis leve e responsivo para corridas de longa distância.",
    especificacoes: {
      marca: "Nike",
      modelo: "Air Zoom Pegasus 40",
      peso: "280g",
      solado: "Borracha com amortecimento React",
      indicado_para: "Corrida em asfalto e trilhas leves"
    },
    avaliacoes: { media: 4.7, total: 312 },
    skus: [
      { sku: "NK-AZ-38", tamanho: "38", estoque: 3 },
      { sku: "NK-AZ-39", tamanho: "39", estoque: 4 },
      { sku: "NK-AZ-40", tamanho: "40", estoque: 2 },
      { sku: "NK-AZ-41", tamanho: "41", estoque: 3 }
    ],
    prazo_entrega: "3-5 dias úteis"
  },
  {
    id: "prod-002",
    nome: "Tênis de Corrida Adidas Ultraboost",
    categoria: "calcados",
    preco: 389.90,
    estoque: 8,
    descricao: "Amortecimento premium com tecnologia Boost para máximo conforto.",
    especificacoes: {
      marca: "Adidas",
      modelo: "Ultraboost 23",
      peso: "310g",
      solado: "Continental Rubber + Boost",
      indicado_para: "Corridas longas e treinos diários"
    },
    avaliacoes: { media: 4.8, total: 489 },
    skus: [
      { sku: "AD-UB-38", tamanho: "38", estoque: 2 },
      { sku: "AD-UB-39", tamanho: "39", estoque: 3 },
      { sku: "AD-UB-40", tamanho: "40", estoque: 3 }
    ],
    prazo_entrega: "3-5 dias úteis"
  },
  {
    id: "prod-003",
    nome: "Tênis de Corrida Asics Gel-Nimbus",
    categoria: "calcados",
    preco: 299.90,
    estoque: 15,
    descricao: "Clássico tênis de corrida com gel de amortecimento na entressola.",
    especificacoes: {
      marca: "Asics",
      modelo: "Gel-Nimbus 25",
      peso: "295g",
      solado: "AHAR Rubber + GEL",
      indicado_para: "Corredores neutros, longas distâncias"
    },
    avaliacoes: { media: 4.6, total: 278 },
    skus: [
      { sku: "AS-GN-37", tamanho: "37", estoque: 5 },
      { sku: "AS-GN-38", tamanho: "38", estoque: 4 },
      { sku: "AS-GN-39", tamanho: "39", estoque: 6 }
    ],
    prazo_entrega: "2-4 dias úteis"
  },
  {
    id: "prod-004",
    nome: "Notebook Gamer Dell G15",
    categoria: "eletronicos",
    preco: 4299.00,
    estoque: 5,
    descricao: "Notebook gamer com RTX 3060 e tela de 165Hz.",
    especificacoes: {
      marca: "Dell",
      modelo: "G15 5520",
      processador: "Intel Core i7-12700H",
      ram: "16GB DDR5",
      armazenamento: "512GB NVMe SSD",
      gpu: "NVIDIA RTX 3060 6GB",
      tela: "15.6\" FHD 165Hz"
    },
    avaliacoes: { media: 4.5, total: 156 },
    skus: [
      { sku: "DL-G15-UNICO", tamanho: "único", estoque: 5 }
    ],
    prazo_entrega: "5-7 dias úteis"
  },
  {
    id: "prod-005",
    nome: "Mochila Esportiva Nike Brasilia",
    categoria: "acessorios",
    preco: 189.90,
    estoque: 20,
    descricao: "Mochila resistente com compartimento para tênis e bolso lateral.",
    especificacoes: {
      marca: "Nike",
      modelo: "Brasilia 9.5",
      capacidade: "24L",
      material: "Poliéster reciclado",
      cor: "Preto/Branco"
    },
    avaliacoes: { media: 4.4, total: 203 },
    skus: [
      { sku: "NK-MB-UNICO", tamanho: "único", estoque: 20 }
    ],
    prazo_entrega: "2-3 dias úteis"
  }
];



export const pedidos = {
  "PED-2891": {
    id: "PED-2891",
    status: "enviado",
    historico: [
      { evento: "Pedido confirmado", data: "2025-04-28 10:32" },
      { evento: "Em separação no estoque", data: "2025-04-28 14:15" },
      { evento: "Coletado pela transportadora", data: "2025-04-29 09:00" },
      { evento: "Em trânsito - Curitiba/PR", data: "2025-04-30 11:40" }
    ],
    previsao_entrega: "2025-05-06",
    itens: [{ nome: "Tênis Asics Gel-Nimbus", quantidade: 1, preco: 299.90 }],
    total: 299.90
  },
  "PED-3100": {
    id: "PED-3100",
    status: "entregue",
    historico: [
      { evento: "Pedido confirmado", data: "2025-04-20 09:10" },
      { evento: "Entregue ao destinatário", data: "2025-04-23 14:30" }
    ],
    previsao_entrega: "2025-04-23",
    itens: [{ nome: "Mochila Nike Brasilia", quantidade: 1, preco: 189.90 }],
    total: 189.90
  }
};
