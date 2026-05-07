/**
 * Configuração do provider de IA.
 *
 * Seleciona o provider (Gemini ou OpenAI) com base na variável de ambiente
 * AI_PROVIDER — demonstrando a portabilidade que o Genkit oferece.
 * Trocar de modelo não exige nenhuma alteração na lógica do agente.
 *
 * Valores aceitos para AI_PROVIDER:
 *   gemini  → Google Gemini 2.0 Flash via @genkit-ai/google-genai
 *   openai  → OpenAI GPT-4o via @genkit-ai/compat-oai (padrão)
 */

import { genkit } from 'genkit';

const PROVIDER = process.env.AI_PROVIDER?.toLowerCase() ?? 'openai';

let plugin;
let model;

if (PROVIDER === 'gemini') {
  const { googleAI } = await import('@genkit-ai/google-genai');
  plugin = googleAI({ apiKey: process.env.GEMINI_API_KEY });
  model = 'googleai/gemini-2.0-flash-lite';

} else {
  const { openAI } = await import('@genkit-ai/compat-oai/openai');
  plugin = openAI({ apiKey: process.env.OPENAI_API_KEY });
  model = 'openai/gpt-4o';
}

export const ai = genkit({ plugins: [plugin] });
export { model, PROVIDER };
