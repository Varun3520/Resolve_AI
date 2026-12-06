import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { generateEmbeddings } from './embeddings.js';
import { initChroma, storeChunks, getAllHashes } from './chroma.js';

const KB_DIR = path.resolve(process.cwd(), 'knowledge_base');

function chunkMarkdown(markdown: string, filename: string) {
  // A simplistic markdown chunker based on headers
  const lines = markdown.split('\n');
  const chunks = [];
  let currentSection = 'General';
  let currentBuffer: string[] = [];
  let currentTitle = filename.replace(/\.md$/, '').replace(/_/g, ' ');

  const flush = (index: number) => {
    const text = currentBuffer.join('\n').trim();
    if (text.length > 50) { // skip tiny fragments
      const hash = crypto.createHash('md5').update(text).digest('hex');
      chunks.push({
        id: `${filename}-${index}-${hash.substring(0, 8)}`, // Idempotent ID
        text,
        source: filename,
        title: currentTitle,
        section: currentSection,
        index,
        hash
      });
    }
    currentBuffer = [];
  };

  let chunkIdx = 0;
  for (const line of lines) {
    // If it's a heading (e.g. #, ##, ###)
    if (line.match(/^#{1,4}\s+(.*)/)) {
      flush(chunkIdx++);
      
      const match = line.match(/^#{1,4}\s+(.*)/);
      if (match) {
        currentSection = match[1].trim();
      }
      currentBuffer.push(line);
    } else {
      currentBuffer.push(line);
      // Soft max chunk size (~500 chars)
      if (currentBuffer.join('\n').length > 500 && line.trim() === '') {
        flush(chunkIdx++);
      }
    }
  }
  flush(chunkIdx);

  return chunks;
}

async function runIngestion() {
  console.log('Initializing Chroma DB...');
  const isUp = await initChroma();
  if (!isUp) {
    console.error('ChromaDB is not running or accessible. Exiting.');
    process.exit(1);
  }

  // To prevent duplicate embeddings and save quota, we load existing IDs from Chroma
  let existingHashes = await getAllHashes();

  console.log(`Reading knowledge base from: ${KB_DIR}`);
  let files;
  try {
    files = await fs.readdir(KB_DIR);
  } catch (err) {
    console.error('Failed to read knowledge base directory.', err);
    process.exit(1);
  }

  const mdFiles = files.filter(f => f.endsWith('.md'));
  
  let totalChunks = 0;
  let totalEmbeddings = 0;

  for (const file of mdFiles) {
    console.log(`Processing ${file}...`);
    const content = await fs.readFile(path.join(KB_DIR, file), 'utf-8');
    const chunks = chunkMarkdown(content, file);
    
    // Filter out chunks we already have
    const newChunks = chunks.filter(c => !existingHashes.has(c.hash));

    if (newChunks.length === 0) {
      console.log(`- No new or modified chunks found for ${file}. Skipping embedding.`);
      continue;
    }

    console.log(`- Created ${newChunks.length} new chunks. Generating embeddings...`);
    
    try {
      const texts = newChunks.map(c => c.text);
      const embeddings = await generateEmbeddings(texts);
      totalEmbeddings += embeddings.length;

      console.log(`- Storing in Chroma...`);
      await storeChunks(newChunks, embeddings);
      totalChunks += newChunks.length;
      
      newChunks.forEach(c => existingHashes.add(c.hash));
    } catch (e) {
      console.error(`Error processing ${file}:`, e);
    }
  }

  console.log('\n=== Ingestion Complete ===');
  console.log(`Documents processed: ${mdFiles.length}`);
  console.log(`Chunks created: ${totalChunks}`);
  console.log(`Embeddings generated: ${totalEmbeddings}`);
  console.log(`Vectors stored: ${totalChunks}`);
}

runIngestion().catch(console.error);
