import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import axios from 'axios';

interface Page {
  title: string;
  url: string;
  content: string;
  embedding: number[];
  parent?: string;
  scraped_at: string;
}

interface SearchResult {
  title: string;
  url: string;
  content: string;
  similarity: number;
  parent?: string;
}

interface SearchResponse {
  query: string;
  results: SearchResult[];
  total_results: number;
  processing_time: number;
}

class SearchEngine {
  private pages: Page[] = [];
  private ollamaUrl: string;
  private model: string;
  private threshold: number;

  constructor() {
    this.ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.model = 'nomic-embed-text';
    this.threshold = 0.5;
    this.loadPages();
  }

  private loadPages() {
    try {
      const pagesPath = path.join(process.cwd(), 'data', 'pages_embedded.json');
      if (fs.existsSync(pagesPath)) {
        const data = fs.readFileSync(pagesPath, 'utf8');
        this.pages = JSON.parse(data);
        console.log(`Loaded ${this.pages.length} embedded pages`);
      } else {
        console.warn('No embedded pages found. Run precomputation first.');
        this.pages = [];
      }
    } catch (error) {
      console.error('Failed to load embedded pages:', error);
      this.pages = [];
    }
  }

  async search(query: string): Promise<SearchResponse> {
    const startTime = Date.now();

    try {
      // Get query embedding
      const queryEmbedding = await this.getQueryEmbedding(query);
      
      // Calculate similarities
      const results: SearchResult[] = [];
      
      for (const page of this.pages) {
        if (!page.embedding) continue;
        
        const similarity = this.cosineSimilarity(queryEmbedding, page.embedding);
        
        if (similarity >= this.threshold) {
          results.push({
            title: page.title,
            url: page.url,
            content: page.content.substring(0, 200) + '...',
            similarity: similarity,
            parent: page.parent
          });
        }
      }
      
      // Sort by similarity (highest first)
      results.sort((a, b) => b.similarity - a.similarity);
      
      const processingTime = Date.now() - startTime;
      
      return {
        query,
        results,
        total_results: results.length,
        processing_time: processingTime
      };
      
    } catch (error) {
      console.error('Search failed:', error);
      throw error;
    }
  }

  private async getQueryEmbedding(query: string): Promise<number[]> {
    try {
      const response = await axios.post(`${this.ollamaUrl}/api/embeddings`, {
        model: this.model,
        prompt: query
      }, {
        timeout: 10000
      });
      
      if (!response.data.embedding) {
        throw new Error('No embedding returned from Ollama');
      }
      
      return response.data.embedding;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNREFUSED') {
          throw new Error('Cannot connect to Ollama. Make sure it\'s running.');
        }
        if (error.response?.status === 404) {
          throw new Error(`Model '${this.model}' not found. Try: ollama pull ${this.model}`);
        }
      }
      throw error;
    }
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vectors must have the same length');
    }
    
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}

// Global search engine instance
let searchEngine: SearchEngine | null = null;

function getSearchEngine(): SearchEngine {
  if (!searchEngine) {
    searchEngine = new SearchEngine();
  }
  return searchEngine;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query } = body;
    
    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { error: 'Query is required and must be a string' },
        { status: 400 }
      );
    }
    
    if (query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Query cannot be empty' },
        { status: 400 }
      );
    }
    
    const engine = getSearchEngine();
    const results = await engine.search(query.trim());
    
    return NextResponse.json(results);
    
  } catch (error) {
    console.error('Search API error:', error);
    
    let errorMessage = 'Internal server error';
    let statusCode = 500;
    
    if (error instanceof Error) {
      errorMessage = error.message;
      
      if (errorMessage.includes('Cannot connect to Ollama')) {
        statusCode = 503;
      } else if (errorMessage.includes('Model') && errorMessage.includes('not found')) {
        statusCode = 502;
      }
    }
    
    return NextResponse.json(
      { 
        error: errorMessage,
        timestamp: new Date().toISOString()
      },
      { status: statusCode }
    );
  }
}

export async function GET() {
  const engine = getSearchEngine();
  
  return NextResponse.json({
    status: 'AI Navigation Search API',
    version: '1.0.0',
    pages_loaded: (engine as any).pages.length,
    ollama_url: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    model: 'nomic-embed-text',
    threshold: 0.75
  });
}
