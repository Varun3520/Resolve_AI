import { ChromaClient, registerEmbeddingFunction } from 'chromadb';
import { generateEmbeddings } from './embeddings.js';
import fs from 'fs/promises';
import path from 'path';

const CHROMA_URL = process.env.CHROMA_URL || 'http://localhost:8000';
const COLLECTION_NAME = 'hotel_policies';
const KB_DIR = path.resolve(process.cwd(), 'knowledge_base');

export interface RetrievedChunk {
  text: string;
  source: string;
  section: string;
  distance: number;
}

let chromaClient: ChromaClient | null = null;
let isChromaOnline = false;
// Gemini embedding function registered with ChromaDB
class GeminiEmbeddingFunction {
  name = 'gemini-custom';

  async generate(texts: string[]): Promise<number[][]> {
    return generateEmbeddings(texts, 'RETRIEVAL_DOCUMENT');
  }

  async generateForQueries(texts: string[]): Promise<number[][]> {
    return generateEmbeddings(texts, 'RETRIEVAL_QUERY');
  }

  defaultSpace(): 'cosine' {
    return 'cosine';
  }

  supportedSpaces(): ('cosine')[] {
    return ['cosine'];
  }

  getConfig(): Record<string, never> {
    return {};
  }

  static buildFromConfig(): GeminiEmbeddingFunction {
    return new GeminiEmbeddingFunction();
  }
}

registerEmbeddingFunction('gemini-custom', GeminiEmbeddingFunction);

const geminiChromaEmbeddingFunction = new GeminiEmbeddingFunction();
export async function initChroma(): Promise<boolean> {
  try {
    const chromaUrl = new URL(CHROMA_URL);

    chromaClient = new ChromaClient({
      host: chromaUrl.hostname,
      port: Number(chromaUrl.port || 8000),
      ssl: chromaUrl.protocol === 'https:',
    });
    await chromaClient.heartbeat();
    await chromaClient.getOrCreateCollection({
      name: COLLECTION_NAME,
      embeddingFunction: geminiChromaEmbeddingFunction,
      metadata: { 'hnsw:space': 'cosine' },
    });
    isChromaOnline = true;
    console.log(`ChromaDB is ONLINE and connected at ${CHROMA_URL}`);
    return true;
  } catch (error: any) {
    console.warn(`ChromaDB server at ${CHROMA_URL} is offline. Local policy knowledge fallback is active.`);
    isChromaOnline = false;
    return false;
  }
}

export async function getAllHashes(): Promise<Set<string>> {
  if (!isChromaOnline || !chromaClient) return new Set();

  try {
    const collection = await chromaClient.getOrCreateCollection({
      name: COLLECTION_NAME,
      embeddingFunction: geminiChromaEmbeddingFunction,
    });
    const response = await collection.get({});
    
    const existingHashes = new Set<string>();
    if (response.metadatas) {
      for (const meta of response.metadatas) {
        if (meta && meta.hash) {
          existingHashes.add(meta.hash as string);
        }
      }
    }
    return existingHashes;
  } catch (e) {
    console.error('Failed to get existing hashes from Chroma', e);
    return new Set();
  }
}

export async function storeChunks(chunks: any[], embeddings?: number[][]): Promise<boolean> {
  if (!isChromaOnline || !chromaClient) {
    console.log('ChromaDB offline; chunks will be retrieved from local knowledge base directly.');
    return false;
  }

  try {
    const collection = await chromaClient.getOrCreateCollection({
      name: COLLECTION_NAME,
      embeddingFunction: geminiChromaEmbeddingFunction,
    });
    
    const ids = chunks.map(c => c.id);
    const documents = chunks.map(c => c.text);
    const metadatas = chunks.map(c => ({
      source: c.source,
      title: c.title,
      section: c.section,
      index: c.index,
      hash: c.hash,
    }));

    if (embeddings && embeddings.length === chunks.length) {
      await collection.upsert({
        ids,
        embeddings,
        metadatas,
        documents,
      });
    } else {
      await collection.upsert({
        ids,
        metadatas,
        documents,
      });
    }
    
    return true;
  } catch (error) {
    console.error('Error storing vectors in Chroma:', error);
    throw error;
  }
}

const SOP_KEYWORDS: Record<string, string[]> = {
  '01_Maintenance_Engineering_SOP.md': ['ac', 'hvac', 'air condition', 'leak', 'plumb', 'pipe', 'ceiling', 'water', 'faucet', 'drain', 'toilet', 'thermostat', 'heat', 'warm', 'cold water', 'electrical', 'spark', 'breaker', 'tv', 'wifi', 'lamp', 'door latch', 'construction', 'sulfur', 'odor', 'sewage'],
  '02_Guest_Service_Policy.md': ['towel', 'linen', 'bed', 'pillow', 'clean', 'dirty', 'bed bug', 'smoke', 'cigarette', 'laundry', 'dry cleaning', 'makeup room', 'skipped', 'dnd', 'do not disturb', 'stain', 'sofa', 'housekeeper', 'rollaway', 'service'],
  '03_Emergency_Safety_SOP.md': ['security', 'safety', 'noise', 'party', 'safe', 'passports', 'elevator', 'stuck', 'loitering', 'suspicious', 'fire escape', 'window lock', 'gold watch', 'stolen', 'theft', 'keycard reader', 'emergency', 'allergic', 'peanut', 'hazard'],
  '04_Food_Beverage_Policy.md': ['food', 'beverage', 'dining', 'breakfast', 'room service', 'salad', 'chicken', 'raw', 'soup', 'allergy', 'allergic', 'peanut', 'egg', 'hair', 'wine', 'champagne', 'milk', 'expired', 'buffet', 'bacon', 'pork', 'vegetarian'],
  '05_Billing_Front_Desk_Policy.md': ['bill', 'charge', 'folio', 'deposit', 'checkout', 'check-in', 'reception', 'keycard', 'key card', 'currency', 'rate', 'clerk', 'diamond', 'elite', 'bellhop', 'luggage bellhop', 'locked out'],
  '06_Escalation_SLA_Policy.md': ['valet', 'vehicle', 'car', 'shuttle', 'airport transfer', 'wake up call', 'missed flight', 'swimming pool', 'recovery', 'escalation', 'compensation', 'lost car keys', 'damaged front bumper']
};

/**
 * Fallback policy search directly from knowledge_base Markdown documents
 */
async function localPolicySearch(query: string, topK: number = 4): Promise<RetrievedChunk[]> {
  try {
    const files = await fs.readdir(KB_DIR);
    const mdFiles = files.filter(f => f.endsWith('.md'));
    const lowerQuery = query.toLowerCase();
    const terms = lowerQuery.split(/\s+/).filter(t => t.length > 2);

    const candidates: Array<RetrievedChunk & { score: number }> = [];

    for (const file of mdFiles) {
      const content = await fs.readFile(path.join(KB_DIR, file), 'utf-8');
      const lines = content.split('\n');

      let docBoost = 0;
      const targetKeywords = SOP_KEYWORDS[file] || [];
      for (const kw of targetKeywords) {
        if (lowerQuery.includes(kw)) {
          docBoost += 10;
        }
      }

      let currentSection = 'General';
      let buffer: string[] = [];

      const evaluateChunk = () => {
        const text = buffer.join('\n').trim();
        if (text.length > 60) {
          let score = docBoost;
          const lower = text.toLowerCase();
          for (const term of terms) {
            if (lower.includes(term)) score += 2;
          }
          if (currentSection.toLowerCase().includes(lowerQuery)) score += 3;
          
          if (score > 0) {
            candidates.push({
              text,
              source: file,
              section: currentSection,
              distance: Math.max(0.05, 1 - (score / 30)),
              score
            });
          }
        }
        buffer = [];
      };

      for (const line of lines) {
        const hMatch = line.match(/^#{1,3}\s+(.*)/);
        if (hMatch) {
          evaluateChunk();
          currentSection = hMatch[1].trim();
        } else {
          buffer.push(line);
          if (buffer.join('\n').length > 500 && line.trim() === '') {
            evaluateChunk();
          }
        }
      }
      evaluateChunk();
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates.slice(0, topK).map(({ text, source, section, distance }) => ({
      text,
      source,
      section,
      distance
    }));
  } catch (err) {
    console.error('Local policy search error:', err);
    return [];
  }
}

/**
 * Primary policy retrieval: Attempts ChromaDB semantic search first; falls back to local knowledge base.
 */
export async function retrieveRelevantPolicies(query: string, topK: number = 4): Promise<RetrievedChunk[]> {
  if (isChromaOnline && chromaClient) {
    try {
      const collection = await chromaClient.getCollection({
        name: COLLECTION_NAME,
        embeddingFunction: geminiChromaEmbeddingFunction,
      });
      
      let queryEmbeddings: number[][] | undefined;
      try {
        queryEmbeddings = await generateEmbeddings(
          [query],
          'RETRIEVAL_QUERY'
      );
      } catch (embErr) {
        console.warn('Could not generate query embedding via Gemini. Falling back to local search.');
      }

      if (queryEmbeddings && queryEmbeddings.length > 0) {
        const results = await collection.query({
          queryEmbeddings,
          nResults: topK,
        });

        const retrieved: RetrievedChunk[] = [];
        if (results.documents && results.documents[0]) {
          for (let i = 0; i < results.documents[0].length; i++) {
            const docText = results.documents[0][i];
            const meta = results.metadatas?.[0]?.[i];
            const distance = results.distances?.[0]?.[i];

            if (docText && meta) {
              retrieved.push({
                text: docText as string,
                source: (meta.source as string) || 'Unknown Source',
                section: (meta.section as string) || 'General',
                distance: typeof distance === 'number' ? distance : 0,
              });
            }
          }
        }

        if (retrieved.length > 0) {
          return retrieved;
        }
      }
    } catch (chromaErr) {
      console.warn('ChromaDB query failed; using local policy fallback:', chromaErr);
    }
  }

  // Fallback to local markdown search
  return await localPolicySearch(query, topK);
}
