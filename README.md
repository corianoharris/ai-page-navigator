# 🧠 AI Navigation

A complete Next.js project that enables intelligent website navigation using AI-powered semantic search. Users can find pages using natural language queries instead of traditional navigation menus.

## ✨ Features

- **🤖 AI-Powered Search**: Use natural language to find pages (e.g., "pricing page", "contact info")
- **⚡ Smart Redirects**: Single matches auto-redirect with pulse animation
- **📋 Multiple Results**: Multiple matches display as clickable list with similarity scores
- **🎨 Modern UI**: Beautiful TailwindCSS interface with dark mode support
- **🔄 Toggle Control**: Easy enable/disable for AI navigation
- **📊 Real-time Status**: Shows loaded pages count and API status
- **📱 Responsive**: Works on desktop and mobile devices

## 🏗️ Architecture

```
AI-Navigation/
├── app/
│   ├── page.tsx              # Main UI with search interface
│   ├── layout.tsx            # App layout
│   ├── globals.css           # Global styles and animations
│   └── api/search/route.ts   # Search API with cosine similarity
├── data/
│   ├── pages.json            # Scraped website content
│   └── pages_embedded.json   # Precomputed embeddings
├── scripts/
│   ├── scraper.js            # Website content scraper
│   └── precomputeEmbeddings.js # Embedding precomputation
└── [config files]
```

## 🚀 Quick Start

### Prerequisites

1. **Node.js** (v18 or higher)
2. **Ollama** with embedding model

### 1. Install Ollama and Model

```bash
# Install Ollama (macOS)
brew install ollama

# Or download from: https://ollama.ai

# Pull the embedding model
ollama pull nomic-embed-text

# Start Ollama server
ollama serve
```

### 2. Setup Project

```bash
# Clone or create project directory
cd AI-page-navigator

# Install dependencies
npm install

# Create data directory (if not exists)
mkdir -p data
```

### 3. Scrape Website Content

```bash
# Scrape a website (replace with your target URL)
npm run scrape https://example.com

# With custom options
node scripts/scraper.js https://example.com 2 25
# Arguments: URL, max-depth, max-pages
```

### 4. Precompute Embeddings

```bash
# Generate embeddings for all scraped pages
npm run precompute

# With custom options
node scripts/precomputeEmbeddings.js --batch-size 10 --model nomic-embed-text
```

### 5. Start Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` to use the AI Navigation interface!

## 📖 Usage Guide

### Web Scraper

The scraper extracts clean content from websites:

```bash
node scripts/scraper.js <URL> [max-depth] [max-pages]

# Examples:
node scripts/scraper.js https://docs.example.com 3 50
node scripts/scraper.js https://company.com 2 30
```

**Features:**
- Removes navigation, headers, footers, scripts
- Extracts main content areas
- Follows internal links only
- Respects depth and page limits
- Saves to `data/pages.json`

### Embedding Precomputation

Convert text content to vector embeddings:

```bash
node scripts/precomputeEmbeddings.js [options]

# Options:
--ollama-url <url>     # Ollama server URL (default: http://localhost:11434)
--model <model>        # Embedding model (default: nomic-embed-text)  
--batch-size <size>    # Processing batch size (default: 5)
--help                 # Show help
```

### Search API

**Endpoint**: `POST /api/search`

```json
{
  "query": "pricing information"
}
```

**Response**:
```json
{
  "query": "pricing information",
  "results": [
    {
      "title": "Pricing Plans",
      "url": "https://example.com/pricing",
      "content": "Choose from our flexible pricing options...",
      "similarity": 0.87,
      "parent": "https://example.com"
    }
  ],
  "total_results": 1,
  "processing_time": 245
}
```

### Frontend Interface

1. **Toggle AI Navigation**: Enable/disable the AI search feature
2. **Natural Language Search**: Type queries like:
   - "Find pricing page"
   - "Contact information"
   - "API documentation"
   - "How to get started"
3. **Results Handling**:
   - **1 result**: Auto-redirects after 1-second pulse animation
   - **Multiple results**: Shows clickable list with similarity scores
   - **No results**: Displays helpful message

## 🎨 Customization

### Similarity Threshold

Adjust in `app/api/search/route.ts`:

```typescript
this.threshold = 0.75; // Minimum similarity score (0.0 - 1.0)
```

### UI Styling

Modify colors and animations in `tailwind.config.js` and `app/globals.css`.

### Scraper Limits

Configure in `scripts/scraper.js`:

```javascript
this.maxDepth = 3;    // Maximum crawl depth
this.maxPages = 50;   // Maximum pages to scrape
```

## 🔧 Configuration

### Environment Variables

Create `.env.local`:

```env
OLLAMA_BASE_URL=http://localhost:11434
```

### Next.js Config

The `next.config.js` includes Ollama URL configuration and experimental app directory support.

## 🐛 Troubleshooting

### Common Issues

**"Cannot connect to Ollama"**
- Ensure Ollama is running: `ollama serve`
- Check URL in config: `http://localhost:11434`

**"Model not found"**
- Pull the model: `ollama pull nomic-embed-text`
- Verify available models: `ollama list`

**"No embedded pages found"**
- Run scraper first: `npm run scrape <URL>`
- Run precompute: `npm run precompute`
- Check `data/pages_embedded.json` exists

**Poor search results**
- Lower similarity threshold in API
- Improve scraped content quality
- Try different search phrases

### Performance Tips

1. **Batch Processing**: Use smaller batch sizes for embedding generation
2. **Content Quality**: Ensure scraper extracts clean, relevant content
3. **Model Choice**: `nomic-embed-text` is fast and effective for most use cases
4. **Caching**: Embeddings are precomputed for fast search responses

## 📊 API Status

Check API health at: `GET /api/search`

Returns:
- Pages loaded count
- Ollama connection status
- Model information
- Current threshold

## 🚀 Production Deployment

1. **Build the app**:
   ```bash
   npm run build
   npm start
   ```

2. **Environment Setup**:
   - Ensure Ollama is accessible
   - Configure `OLLAMA_BASE_URL` for production
   - Upload `data/pages_embedded.json`

3. **Scaling Considerations**:
   - Use Redis for embedding caching
   - Implement rate limiting
   - Add monitoring and logging

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🙏 Acknowledgments

- **Ollama** for local AI model hosting
- **Next.js** for the React framework
- **TailwindCSS** for styling
- **Cheerio** for web scraping

---

**Built for hackathons and rapid prototyping!** 🚀

Ready to demo in minutes with intelligent, AI-powered website navigation.
