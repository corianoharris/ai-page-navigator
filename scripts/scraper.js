const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

class WebScraper {
  constructor(options = {}) {
    this.maxDepth = options.maxDepth || 3;
    this.maxPages = options.maxPages || 50;
    this.visited = new Set();
    this.pages = [];
    this.baseUrl = '';
    this.domain = '';
  }

  async scrape(startUrl) {
    try {
      const url = new URL(startUrl);
      this.baseUrl = `${url.protocol}//${url.host}`;
      this.domain = url.host;
      
      console.log(`Starting scrape from: ${startUrl}`);
      console.log(`Max depth: ${this.maxDepth}, Max pages: ${this.maxPages}`);
      
      await this.crawlPage(startUrl, 0);
      
      // Save results
      const outputPath = path.join(__dirname, '../data/pages.json');
      fs.writeFileSync(outputPath, JSON.stringify(this.pages, null, 2));
      
      console.log(`\nScraping completed!`);
      console.log(`Total pages scraped: ${this.pages.length}`);
      console.log(`Results saved to: ${outputPath}`);
      
      return this.pages;
    } catch (error) {
      console.error('Scraping failed:', error.message);
      throw error;
    }
  }

  async crawlPage(url, depth, parent = null) {
    if (depth > this.maxDepth || this.pages.length >= this.maxPages) {
      return;
    }

    if (this.visited.has(url)) {
      return;
    }

    this.visited.add(url);

    try {
      console.log(`Scraping (depth ${depth}): ${url}`);
      
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AI-Navigator-Bot/1.0)'
        }
      });

      if (!response.headers['content-type']?.includes('text/html')) {
        return;
      }

      const $ = cheerio.load(response.data);
      
      // Extract title
      const title = $('title').text().trim() || 
                   $('h1').first().text().trim() || 
                   'Untitled Page';

      // Remove unwanted elements
      $('script, style, nav, header, footer, .nav, .navbar, .header, .footer, .sidebar').remove();
      
      // Extract main content
      let content = '';
      
      // Try to find main content area
      const mainSelectors = ['main', 'article', '.content', '.main-content', '#content', '#main'];
      let mainContent = null;
      
      for (const selector of mainSelectors) {
        const element = $(selector);
        if (element.length && element.text().trim().length > 100) {
          mainContent = element;
          break;
        }
      }
      
      if (mainContent) {
        content = mainContent.text();
      } else {
        // Fallback: extract from body, excluding common non-content elements
        $('aside, .sidebar, .ads, .advertisement, .social-share, .comments').remove();
        content = $('body').text();
      }
      
      // Clean up content
      content = content
        .replace(/\s+/g, ' ')
        .replace(/\n+/g, '\n')
        .trim();

      if (content.length < 50) {
        console.log(`Skipping ${url} - insufficient content`);
        return;
      }

      // Create page object
      const pageData = {
        title: title.substring(0, 200),
        url: url,
        content: content.substring(0, 5000), // Limit content length
        scraped_at: new Date().toISOString()
      };

      if (parent) {
        pageData.parent = parent;
      }

      this.pages.push(pageData);

      // Find links to crawl deeper
      const links = new Set();
      $('a[href]').each((_, element) => {
        const href = $(element).attr('href');
        if (href) {
          const absoluteUrl = this.resolveUrl(href, url);
          if (this.shouldCrawl(absoluteUrl)) {
            links.add(absoluteUrl);
          }
        }
      });

      // Crawl child pages
      const childPromises = Array.from(links).slice(0, 10).map(link => 
        this.crawlPage(link, depth + 1, url)
      );
      
      await Promise.allSettled(childPromises);

    } catch (error) {
      console.error(`Failed to scrape ${url}:`, error.message);
    }
  }

  resolveUrl(href, baseUrl) {
    try {
      return new URL(href, baseUrl).toString();
    } catch {
      return null;
    }
  }

  shouldCrawl(url) {
    if (!url) return false;
    
    try {
      const urlObj = new URL(url);
      
      // Only crawl same domain
      if (urlObj.host !== this.domain) {
        return false;
      }
      
      // Skip common non-content URLs
      const skipPatterns = [
        /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar|exe|dmg)$/i,
        /\.(jpg|jpeg|png|gif|svg|ico|webp)$/i,
        /\.(css|js|json|xml|rss)$/i,
        /#/,
        /\/search\?/,
        /\/login/,
        /\/register/,
        /\/admin/,
        /\/wp-admin/,
        /\/api\//,
        /mailto:/,
        /tel:/
      ];
      
      return !skipPatterns.some(pattern => pattern.test(url));
    } catch {
      return false;
    }
  }
}

// CLI usage
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log('Usage: node scraper.js <start-url> [max-depth] [max-pages]');
    console.log('Example: node scraper.js https://example.com 2 25');
    process.exit(1);
  }
  
  const startUrl = args[0];
  const maxDepth = parseInt(args[1]) || 3;
  const maxPages = parseInt(args[2]) || 50;
  
  const scraper = new WebScraper({ maxDepth, maxPages });
  
  try {
    await scraper.scrape(startUrl);
  } catch (error) {
    console.error('Scraper failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = WebScraper;
