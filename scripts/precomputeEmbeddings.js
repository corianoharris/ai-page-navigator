const fs = require('fs');
const path = require('path');
const axios = require('axios');

class EmbeddingsPrecomputer {
  constructor(options = {}) {
    this.ollamaUrl = options.ollamaUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.model = options.model || 'nomic-embed-text';
    this.batchSize = options.batchSize || 5;
  }

  async precomputeEmbeddings() {
    try {
      console.log('Starting embeddings precomputation...');
      
      // Load pages data
      const pagesPath = path.join(__dirname, '../data/pages.json');
      if (!fs.existsSync(pagesPath)) {
        throw new Error('pages.json not found. Run the scraper first.');
      }
      
      const pages = JSON.parse(fs.readFileSync(pagesPath, 'utf8'));
      console.log(`Loaded ${pages.length} pages`);
      
      // Check if Ollama is running
      await this.checkOllamaConnection();
      
      // Process pages in batches
      const embeddedPages = [];
      
      for (let i = 0; i < pages.length; i += this.batchSize) {
        const batch = pages.slice(i, i + this.batchSize);
        console.log(`Processing batch ${Math.floor(i / this.batchSize) + 1}/${Math.ceil(pages.length / this.batchSize)}`);
        
        const batchPromises = batch.map(async (page, index) => {
          try {
            const embedding = await this.getEmbedding(page);
            console.log(`  ✓ Embedded: ${page.title.substring(0, 50)}...`);
            return { ...page, embedding };
          } catch (error) {
            console.error(`  ✗ Failed to embed page ${i + index}: ${error.message}`);
            return { ...page, embedding: null };
          }
        });
        
        const batchResults = await Promise.all(batchPromises);
        embeddedPages.push(...batchResults);
        
        // Small delay between batches to avoid overwhelming Ollama
        if (i + this.batchSize < pages.length) {
          await this.delay(500);
        }
      }
      
      // Filter out failed embeddings
      const validEmbeddings = embeddedPages.filter(page => page.embedding !== null);
      console.log(`Successfully embedded ${validEmbeddings.length}/${pages.length} pages`);
      
      // Save results
      const outputPath = path.join(__dirname, '../data/pages_embedded.json');
      fs.writeFileSync(outputPath, JSON.stringify(validEmbeddings, null, 2));
      
      console.log(`Embeddings saved to: ${outputPath}`);
      console.log('Precomputation completed successfully!');
      
      return validEmbeddings;
    } catch (error) {
      console.error('Precomputation failed:', error.message);
      throw error;
    }
  }

  async checkOllamaConnection() {
    try {
      console.log(`Checking Ollama connection at ${this.ollamaUrl}...`);
      const response = await axios.get(`${this.ollamaUrl}/api/tags`);
      console.log('✓ Ollama connection successful');
      
      // Check if the embedding model is available
      const models = response.data.models || [];
      const hasEmbedModel = models.some(model => 
        model.name === this.model || model.name === `${this.model}:latest`
      );
      
      if (!hasEmbedModel) {
        console.log(`⚠️  Model '${this.model}' not found in available models.`);
        console.log('Available models:', models.map(m => m.name).join(', '));
        console.log(`Please run: ollama pull ${this.model}`);
        throw new Error(`Model '${this.model}' not available. Run: ollama pull ${this.model}`);
      }
      
      console.log(`✓ Model '${this.model}' is available`);
    } catch (error) {
      if (error.message.includes('Model')) {
        throw error;
      }
      throw new Error(`Cannot connect to Ollama at ${this.ollamaUrl}. Make sure Ollama is running.`);
    }
  }

  async getEmbedding(page) {
    // Combine title and content for embedding
    const text = `${page.title}\n\n${page.content}`;
    
    // Truncate if too long (Ollama has token limits)
    const truncatedText = text.substring(0, 8000);
    
    try {
      const response = await axios.post(`${this.ollamaUrl}/api/embeddings`, {
        model: this.model,
        prompt: truncatedText
      }, {
        timeout: 30000
      });
      
      if (!response.data.embedding) {
        throw new Error('No embedding returned from Ollama');
      }
      
      return response.data.embedding;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error(`Model '${this.model}' not found. Try: ollama pull ${this.model}`);
      }
      throw error;
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Utility function to compute cosine similarity
  static cosineSimilarity(a, b) {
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

// CLI usage
async function main() {
  const args = process.argv.slice(2);
  
  const options = {};
  
  // Parse command line arguments
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i];
    const value = args[i + 1];
    
    switch (key) {
      case '--ollama-url':
        options.ollamaUrl = value;
        break;
      case '--model':
        options.model = value;
        break;
      case '--batch-size':
        options.batchSize = parseInt(value);
        break;
      case '--help':
        console.log('Usage: node precomputeEmbeddings.js [options]');
        console.log('Options:');
        console.log('  --ollama-url <url>    Ollama server URL (default: http://localhost:11434)');
        console.log('  --model <model>       Embedding model (default: nomic-embed-text)');
        console.log('  --batch-size <size>   Batch size for processing (default: 5)');
        console.log('  --help               Show this help message');
        process.exit(0);
    }
  }
  
  const precomputer = new EmbeddingsPrecomputer(options);
  
  try {
    await precomputer.precomputeEmbeddings();
  } catch (error) {
    console.error('Precomputation failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = EmbeddingsPrecomputer;
