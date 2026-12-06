
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const EMBEDDING_MODEL =
  process.env.EMBEDDING_MODEL || 'gemini-embedding-001';

export async function generateEmbeddings(
  texts: string[],
  taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY' = 'RETRIEVAL_DOCUMENT'
): Promise<number[][]> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing.');
  }

  if (!texts.length) return [];

  const response = await ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: texts,
    config: {
      taskType,
      outputDimensionality: 768,
    },
  });

  if (!response.embeddings || response.embeddings.length !== texts.length) {
    throw new Error('Invalid embedding response from Gemini.');
  }

  return response.embeddings.map((embedding) => {
    if (!embedding.values || embedding.values.length !== 768) {
      throw new Error('Invalid embedding dimensions returned by Gemini.');
    }

    return embedding.values;
  });
}
