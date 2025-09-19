#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 AI Navigation Setup Script\n');

// Check if Node.js version is sufficient
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 18) {
  console.error('❌ Node.js 18 or higher is required');
  console.error(`   Current version: ${nodeVersion}`);
  process.exit(1);
}

console.log('✅ Node.js version check passed');

// Check if Ollama is installed
try {
  execSync('ollama --version', { stdio: 'pipe' });
  console.log('✅ Ollama is installed');
} catch (error) {
  console.log('⚠️  Ollama not found. Please install from: https://ollama.ai');
}

// Check if embedding model is available
try {
  const result = execSync('ollama list', { encoding: 'utf8' });
  if (result.includes('nomic-embed-text')) {
    console.log('✅ Embedding model (nomic-embed-text) is available');
  } else {
    console.log('⚠️  Embedding model not found. Run: ollama pull nomic-embed-text');
  }
} catch (error) {
  console.log('⚠️  Could not check Ollama models. Make sure Ollama is running.');
}

// Create necessary directories
const directories = ['data', 'scripts'];
directories.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  }
});

// Copy example data if no pages exist
const pagesPath = path.join('data', 'pages.json');
const examplePath = path.join('data', 'example-pages.json');

if (!fs.existsSync(pagesPath) && fs.existsSync(examplePath)) {
  fs.copyFileSync(examplePath, pagesPath);
  console.log('✅ Copied example pages for testing');
} else if (fs.existsSync(pagesPath)) {
  console.log('✅ Pages data already exists');
}

// Create .env.local if it doesn't exist
const envPath = '.env.local';
if (!fs.existsSync(envPath)) {
  const envContent = `# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434

# Optional: Custom embedding model
# EMBEDDING_MODEL=nomic-embed-text

# Optional: Search threshold (0.0 - 1.0)  
# SEARCH_THRESHOLD=0.75
`;
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created .env.local file');
}

console.log('\n🎉 Setup complete!');
console.log('\nNext steps:');
console.log('1. Start Ollama: ollama serve');
console.log('2. Pull embedding model: ollama pull nomic-embed-text');
console.log('3. Scrape a website: npm run scrape https://example.com');
console.log('4. Precompute embeddings: npm run precompute');
console.log('5. Start dev server: npm run dev');
console.log('\nFor example data testing:');
console.log('- Skip steps 3-4 and use the included example pages');
console.log('- Run: node scripts/precomputeEmbeddings.js');
console.log('- Then: npm run dev');

console.log('\n📖 See README.md for detailed instructions');
