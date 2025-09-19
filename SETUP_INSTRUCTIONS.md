# 🚀 AI Navigation - Quick Setup Guide

## 📋 What You've Got

A complete Next.js application with AI-powered website navigation! Here's what's included:

### 🗂️ Project Structure
```
AI-page-navigator/
├── 📱 Frontend (app/)
│   ├── page.tsx              # Main UI with search interface
│   ├── layout.tsx            # App layout and metadata
│   ├── globals.css           # Styling and animations
│   └── api/search/route.ts   # Search API endpoint
├── 🤖 Scripts (scripts/)
│   ├── scraper.js            # Website content scraper
│   ├── precomputeEmbeddings.js # AI embedding generator
│   └── setup.js              # Automated setup helper
├── 💾 Data (data/)
│   └── example-pages.json    # Sample data for testing
└── ⚙️ Config Files
    ├── package.json          # Dependencies and scripts
    ├── next.config.js        # Next.js configuration
    ├── tailwind.config.js    # Styling configuration
    └── tsconfig.json         # TypeScript configuration
```

## 🏃‍♂️ Quick Start (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Setup Script
```bash
npm run setup
```
This will:
- Check your Node.js version
- Verify Ollama installation
- Create necessary directories
- Set up environment files
- Copy example data for testing

### 3. Install & Start Ollama
```bash
# Install Ollama (if not already installed)
# Visit: https://ollama.ai for installation

# Start Ollama server (in a separate terminal - KEEP THIS RUNNING)
ollama serve

# In another terminal, pull the embedding model (this will take a few minutes)
ollama pull nomic-embed-text

# Wait for the download to complete before proceeding!
# You should see "success" when it's done
```

### 4. Prepare Data
```bash
# Make sure example data is in the right place
cp data/example-pages.json data/pages.json
```

### 5. Generate Embeddings
```bash
# Using example data (for quick testing)
npm run precompute

# OR scrape a real website first
npm run scrape https://your-target-website.com
npm run precompute
```

### 6. Start Development Server
```bash
npm run dev
```

Visit **http://localhost:3000** and start searching! 🎉

## ✨ Features You Can Demo

### 🔍 AI-Powered Search
- Toggle AI Navigation on/off
- Type natural language queries:
  - "Find pricing information"
  - "Contact details"
  - "Getting started guide"
  - "API documentation"

### 🎯 Smart Results
- **Single match**: Auto-redirects with pulse animation
- **Multiple matches**: Shows clickable list with similarity scores
- **No matches**: Helpful fallback message

### 🎨 Beautiful UI
- Modern TailwindCSS design
- Dark mode support
- Responsive mobile layout
- Smooth animations and transitions
- Real-time API status display

## 🛠️ How It Works

1. **Web Scraper** (`scripts/scraper.js`)
   - Crawls websites and extracts clean content
   - Removes navigation, ads, and clutter
   - Saves structured data to `data/pages.json`

2. **Embedding Generator** (`scripts/precomputeEmbeddings.js`)
   - Converts text content to vector embeddings using Ollama
   - Stores embeddings in `data/pages_embedded.json`
   - Enables fast semantic search

3. **Search API** (`app/api/search/route.ts`)
   - Converts user queries to embeddings
   - Compares with stored page embeddings
   - Returns matches above similarity threshold (75%)

4. **Frontend UI** (`app/page.tsx`)
   - React interface with toggle control
   - Real-time search with loading states
   - Auto-redirect or list display based on results

## 🧪 Testing with Example Data

The project includes sample pages for immediate testing:
- Home page content
- Pricing information
- Contact details
- API documentation
- Getting started guide

Try these queries:
- "How much does it cost?"
- "Contact information"
- "API documentation"
- "Getting started"

## 🔧 Customization

### Adjust Search Sensitivity
In `app/api/search/route.ts`:
```typescript
this.threshold = 0.75; // Lower = more results, Higher = more precise
```

### Modify Scraper Limits
In `scripts/scraper.js`:
```javascript
this.maxDepth = 3;    // How deep to crawl
this.maxPages = 50;   # Maximum pages to scrape
```

### Change UI Colors
Edit `tailwind.config.js` and `app/globals.css` for custom styling.

## 🚨 Troubleshooting

### "Cannot connect to Ollama"
- Make sure Ollama is running: `ollama serve`
- Check the URL in `.env.local`

### "Model not found"
- Pull the embedding model: `ollama pull nomic-embed-text`
- Verify with: `ollama list`

### "No embedded pages found"
- Run the precompute script: `npm run precompute`
- Check that `data/pages_embedded.json` exists

### Poor Search Results
- Lower the similarity threshold
- Improve scraped content quality
- Try different search phrases

## 🎯 Perfect for Hackathons!

This project is designed for rapid deployment and impressive demos:

- ✅ **5-minute setup** with example data
- ✅ **Modern, polished UI** that impresses judges
- ✅ **Real AI functionality** using local models
- ✅ **Fully documented** and easy to understand
- ✅ **Production-ready** architecture
- ✅ **Extensible** for additional features

## 🌟 Next Steps

### Enhance the Project
- Add user authentication
- Implement search history
- Add more embedding models
- Create admin dashboard
- Add analytics and metrics

### Deploy to Production
- Build for production: `pnpm run build`
- Deploy to Vercel, Netlify, or similar
- Set up production Ollama instance
- Configure environment variables

---

**You're ready to demo! 🚀**

Show off intelligent website navigation that understands natural language and provides instant, relevant results. Perfect for impressing hackathon judges and users alike!
