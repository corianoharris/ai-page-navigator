'use client';

import React, { useState, useEffect } from 'react';
import axios from 'axios';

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

export default function Home() {
  const [isAiEnabled, setIsAiEnabled] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [apiStatus, setApiStatus] = useState<any>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [chatHistory, setChatHistory] = useState<Array<{query: string, results: SearchResult[], timestamp: Date}>>([]);
  const [showChat, setShowChat] = useState(false);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [currentResults, setCurrentResults] = useState<SearchResult[]>([]);
  const [currentQuery, setCurrentQuery] = useState<string>('');

  // Check API status on load
  useEffect(() => {
    checkApiStatus();
  }, []);

  // Handle keyboard shortcuts for modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showResultsModal) {
        if (e.key === 'Escape') {
          closeModal();
        } else if (e.key === 'Enter' && currentResults.length === 1) {
          handleResultClick(currentResults[0].url);
          closeModal();
        } else if (e.key === 'c' || e.key === 'C') {
          stayInChat();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showResultsModal, currentResults]);

  const checkApiStatus = async () => {
    try {
      const response = await axios.get('/api/search');
      setApiStatus(response.data);
    } catch (error) {
      console.error('API status check failed:', error);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isAiEnabled || !query.trim()) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults([]);
    setHasSearched(true);

    try {
      console.log('Searching for:', query.trim());
      const response = await axios.post<SearchResponse>('/api/search', {
        query: query.trim()
      });

      console.log('API Response:', response.data);
      const searchResults = response.data.results;
      console.log('Search results:', searchResults);
      setResults(searchResults);
      setCurrentResults(searchResults);
      setCurrentQuery(query.trim());

      // Add to chat history
      const newChatEntry = {
        query: query.trim(),
        results: searchResults,
        timestamp: new Date()
      };
      setChatHistory(prev => [...prev, newChatEntry]);
      setShowChat(true);

      // Handle results display
      if (searchResults.length === 1) {
        // Single result - show modal with auto-redirect option
        setShowResultsModal(true);
        setIsRedirecting(true);
        
        // Auto-redirect after delay, but user can cancel by staying in chat
        setTimeout(() => {
          if (showResultsModal) { // Only redirect if modal is still open
            window.open(searchResults[0].url, '_blank');
            setShowResultsModal(false);
            setIsRedirecting(false);
          }
        }, 3000); // Longer delay to allow user to choose
      } else if (searchResults.length > 1) {
        // Multiple results - show modal
        setShowResultsModal(true);
      }
      
      // Clear input for next query
      setQuery('');
      
    } catch (error: any) {
      console.error('Search failed:', error);
      
      if (error.response?.data?.error) {
        setError(error.response.data.error);
      } else if (error.code === 'ECONNREFUSED') {
        setError('Cannot connect to search service. Please check if the server is running.');
      } else {
        setError('Search failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResultClick = (url: string) => {
    window.open(url, '_blank');
    // Don't clear chat history or results, just clear the input for next query
    setQuery('');
  };

  const clearChat = () => {
    setChatHistory([]);
    setResults([]);
    setCurrentResults([]);
    setCurrentQuery('');
    setShowChat(false);
    setShowResultsModal(false);
    setHasSearched(false);
    setQuery('');
  };

  const closeModal = () => {
    setShowResultsModal(false);
    setIsRedirecting(false);
  };

  const stayInChat = () => {
    setShowResultsModal(false);
    setIsRedirecting(false);
    // Keep chat open for continued conversation
  };

  const getBreadcrumbs = (result: SearchResult) => {
    if (!result.parent) return null;
    
    try {
      const parentUrl = new URL(result.parent);
      const currentUrl = new URL(result.url);
      
      return (
        <div className="text-xs text-gray-500 mt-1">
          <span>{parentUrl.pathname}</span>
          <span className="mx-1">→</span>
          <span>{currentUrl.pathname}</span>
        </div>
      );
    } catch {
      return null;
    }
  };

  const formatSimilarity = (similarity: number) => {
    return `${(similarity * 100).toFixed(1)}%`;
  };

  const highlightText = (text: string, searchTerms: string) => {
    if (!searchTerms.trim()) return text;
    
    // Split search terms into individual words
    const terms = searchTerms.toLowerCase().split(/\s+/).filter(term => term.length > 2);
    if (terms.length === 0) return text;
    
    let highlightedText = text;
    
    // Create a regex pattern for all terms
    const pattern = new RegExp(`(${terms.map(term => 
      term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') // Escape special regex chars
    ).join('|')})`, 'gi');
    
    // Replace matches with highlighted version
    highlightedText = text.replace(pattern, (match) => 
      `<mark class="bg-yellow-200 dark:bg-yellow-600 px-1 rounded">${match}</mark>`
    );
    
    return highlightedText;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-4">
            🧠 AI Navigation
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
            Navigate websites using natural language queries
          </p>
          
          {/* API Status */}
          {apiStatus && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-8 shadow-md max-w-md mx-auto">
              <div className="text-sm text-gray-600 dark:text-gray-300">
                <div>📚 Pages loaded: <span className="font-semibold">{apiStatus.pages_loaded}</span></div>
                <div>🤖 Model: <span className="font-semibold">{apiStatus.model}</span></div>
                <div>🎯 Threshold: <span className="font-semibold">{(apiStatus.threshold * 100)}%</span></div>
              </div>
            </div>
          )}
        </div>

        {/* Main Interface */}
        <div className="max-w-2xl mx-auto">
          {/* Toggle Switch */}
          <div className="flex items-center justify-center mb-8">
            <label className="flex items-center cursor-pointer">
              <span className="mr-3 text-lg font-medium text-gray-700 dark:text-gray-300">
                AI Navigation
              </span>
              <div className="relative">
                <input
                  type="checkbox"
                  checked={isAiEnabled}
                  onChange={(e) => setIsAiEnabled(e.target.checked)}
                  className="sr-only"
                />
                <div className={`block w-14 h-8 rounded-full transition-colors duration-200 ease-in-out ${
                  isAiEnabled 
                    ? 'bg-blue-500' 
                    : 'bg-gray-300 dark:bg-gray-600'
                }`}>
                  <div className={`absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform duration-200 ease-in-out ${
                    isAiEnabled ? 'transform translate-x-6' : ''
                  }`}></div>
                </div>
              </div>
            </label>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="mb-8">
            <div className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim() === '') {
                    setHasSearched(false);
                    setResults([]);
                  }
                }}
                placeholder={isAiEnabled ? (showChat ? "Ask a follow-up question..." : "Ask me anything about the site...") : "Enable AI Navigation to search"}
                disabled={!isAiEnabled || isLoading}
                className={`w-full px-6 py-4 text-lg rounded-full border-2 transition-all duration-200 ${
                  isAiEnabled 
                    ? 'border-blue-300 focus:border-blue-500 bg-white dark:bg-gray-800' 
                    : 'border-gray-200 bg-gray-100 dark:bg-gray-700'
                } focus:outline-none focus:ring-4 focus:ring-blue-200 dark:focus:ring-blue-800 text-gray-800 dark:text-white placeholder-gray-500 dark:placeholder-gray-400`}
              />
              <button
                type="submit"
                disabled={!isAiEnabled || !query.trim() || isLoading}
                className={`absolute right-2 top-2 px-6 py-2 rounded-full font-medium transition-all duration-200 ${
                  isAiEnabled && query.trim() && !isLoading
                    ? 'bg-blue-500 hover:bg-blue-600 text-white cursor-pointer'
                    : 'bg-gray-300 dark:bg-gray-600 text-gray-500 cursor-not-allowed'
                }`}
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                    Searching...
                  </div>
                ) : (
                  'Search'
                )}
              </button>
            </div>
          </form>

          {/* Chat History */}
          {showChat && chatHistory.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6 max-h-96 overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                  💬 Conversation History
                </h3>
                <button
                  onClick={clearChat}
                  className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 px-3 py-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Clear Chat
                </button>
              </div>
              
              <div className="space-y-4">
                {chatHistory.map((entry, index) => (
                  <div key={index} className="border-b border-gray-200 dark:border-gray-600 pb-4 last:border-b-0">
                    {/* User Query */}
                    <div className="flex items-start mb-3">
                      <div className="bg-blue-500 text-white p-2 rounded-lg mr-3 flex-shrink-0">
                        👤
                      </div>
                      <div className="flex-1">
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                          <p className="text-gray-800 dark:text-white font-medium">"{entry.query}"</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {entry.timestamp.toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    {/* AI Response */}
                    <div className="flex items-start">
                      <div className="bg-green-500 text-white p-2 rounded-lg mr-3 flex-shrink-0">
                        🤖
                      </div>
                      <div className="flex-1">
                        <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                          {entry.results.length === 0 ? (
                            <p className="text-gray-600 dark:text-gray-300">
                              No matches found for "{entry.query}"
                            </p>
                          ) : entry.results.length === 1 ? (
                            <div>
                              <p className="text-gray-600 dark:text-gray-300 mb-2">
                                Found 1 match! Opening: <strong 
                                  dangerouslySetInnerHTML={{ 
                                    __html: highlightText(entry.results[0].title, entry.query) 
                                  }}
                                />
                              </p>
                              <button
                                onClick={() => handleResultClick(entry.results[0].url)}
                                className="text-blue-600 dark:text-blue-400 hover:underline text-sm"
                              >
                                🔗 {entry.results[0].url}
                              </button>
                            </div>
                          ) : (
                            <div>
                              <p className="text-gray-600 dark:text-gray-300 mb-2">
                                Found {entry.results.length} matches:
                              </p>
                              <div className="space-y-1">
                                {entry.results.slice(0, 3).map((result, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => handleResultClick(result.url)}
                                    className="block text-left text-blue-600 dark:text-blue-400 hover:underline text-sm w-full"
                                  >
                                    <span
                                      dangerouslySetInnerHTML={{ 
                                        __html: `📄 ${highlightText(result.title, entry.query)} (${(result.similarity * 100).toFixed(1)}% match)` 
                                      }}
                                    />
                                  </button>
                                ))}
                                {entry.results.length > 3 && (
                                  <p className="text-xs text-gray-500 dark:text-gray-400">
                                    ...and {entry.results.length - 3} more results
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-3">
                  💡 Try these follow-up questions:
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {['pricing', 'contact', 'getting started', 'API docs', 'company info'].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => {
                        setQuery(suggestion);
                        // Auto-submit the suggested query
                        setTimeout(() => {
                          const form = document.querySelector('form');
                          if (form) {
                            const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
                            form.dispatchEvent(submitEvent);
                          }
                        }, 100);
                      }}
                      className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
              <div className="flex items-center">
                <div className="text-red-400 mr-3">⚠️</div>
                <div className="text-red-700 dark:text-red-300">{error}</div>
              </div>
            </div>
          )}


          {/* No Results */}
          {results.length === 0 && !isLoading && !error && hasSearched && isAiEnabled && (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">🤔</div>
              <div className="text-lg text-gray-600 dark:text-gray-400">
                No matches found for "{query}"
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-500 mt-2">
                Try rephrasing your query or using different keywords
              </div>
            </div>
          )}

          {/* Instructions */}
          {!isAiEnabled && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
              <div className="text-2xl mb-4">🚀</div>
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
                Get Started with AI Chat
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Enable AI Navigation to start a conversation and search using natural language:
              </p>
              <div className="space-y-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                <div>💬 "Find the pricing page"</div>
                <div>💬 "Show me documentation about APIs"</div>
                <div>💬 "Where can I contact support?"</div>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  <strong>💡 Pro tip:</strong> After getting results, keep asking questions to continue the conversation!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Results Modal */}
      {showResultsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-600">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                  🎯 Search Results
                </h2>
                <button
                  onClick={closeModal}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
                >
                  ✕
                </button>
              </div>
              {currentQuery && (
                <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                  <span className="mr-2">🔍 Searching for:</span>
                  <span className="bg-yellow-100 dark:bg-yellow-900/30 px-2 py-1 rounded font-medium">
                    "{currentQuery}"
                  </span>
                  <span className="ml-2 text-xs">
                    (highlighted in <mark className="bg-yellow-200 dark:bg-yellow-600 px-1 rounded text-xs">yellow</mark>)
                  </span>
                </div>
              )}
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {currentResults.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">🤔</div>
                  <div className="text-lg text-gray-600 dark:text-gray-400">
                    No matches found
                  </div>
                </div>
              ) : currentResults.length === 1 ? (
                /* Single Result */
                <div className="text-center">
                  <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-6 mb-6">
                    {isRedirecting ? (
                      <div className="animate-pulse-redirect">
                        <div className="text-green-500 text-3xl mb-3">✨</div>
                        <div className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
                          Perfect match found!
                        </div>
                        <div 
                          className="text-lg text-blue-600 dark:text-blue-400 font-medium mb-3"
                          dangerouslySetInnerHTML={{ 
                            __html: highlightText(currentResults[0].title, currentQuery) 
                          }}
                        />
                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                          Opening in 3 seconds... or choose an option below
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="text-green-500 text-3xl mb-3">🎯</div>
                        <div className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
                          Found your page!
                        </div>
                        <div 
                          className="text-lg text-blue-600 dark:text-blue-400 font-medium"
                          dangerouslySetInnerHTML={{ 
                            __html: highlightText(currentResults[0].title, currentQuery) 
                          }}
                        />
                      </div>
                    )}
                  </div>
                  
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
                    <p 
                      className="text-gray-600 dark:text-gray-300 mb-3"
                      dangerouslySetInnerHTML={{ 
                        __html: highlightText(currentResults[0].content, currentQuery) 
                      }}
                    />
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      Similarity: {formatSimilarity(currentResults[0].similarity)}
                    </div>
                  </div>
                </div>
              ) : (
                /* Multiple Results */
                <div>
                  <div className="text-center mb-6">
                    <div className="text-2xl mb-2">📋</div>
                    <div className="text-lg font-semibold text-gray-800 dark:text-white">
                      Found {currentResults.length} matches
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    {currentResults.map((result, index) => (
                      <div
                        key={index}
                        onClick={() => {
                          handleResultClick(result.url);
                          closeModal();
                        }}
                        className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-all duration-200 hover:scale-[1.02] border border-transparent hover:border-blue-300 dark:hover:border-blue-600"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <h3 
                            className="text-lg font-semibold text-gray-800 dark:text-white line-clamp-2"
                            dangerouslySetInnerHTML={{ 
                              __html: highlightText(result.title, currentQuery) 
                            }}
                          />
                          <span className="text-sm font-medium text-green-600 dark:text-green-400 ml-4 flex-shrink-0">
                            {formatSimilarity(result.similarity)} match
                          </span>
                        </div>
                        
                        <p 
                          className="text-gray-600 dark:text-gray-300 mb-3 line-clamp-3"
                          dangerouslySetInnerHTML={{ 
                            __html: highlightText(result.content, currentQuery) 
                          }}
                        />
                        
                        <div className="text-sm text-blue-600 dark:text-blue-400 truncate">
                          🔗 {result.url}
                        </div>
                        
                        {getBreadcrumbs(result)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex space-x-3">
                  {currentResults.length === 1 && (
                    <button
                      onClick={() => {
                        handleResultClick(currentResults[0].url);
                        closeModal();
                      }}
                      className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
                    >
                      🔗 Open Page {currentResults.length === 1 && <span className="text-xs opacity-75">(Enter)</span>}
                    </button>
                  )}
                  <button
                    onClick={stayInChat}
                    className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors"
                  >
                    💬 Continue Chat <span className="text-xs opacity-75">(C)</span>
                  </button>
                </div>
                <button
                  onClick={closeModal}
                  className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                >
                  ✕ Close <span className="text-xs opacity-75">(Esc)</span>
                </button>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                💡 Use keyboard shortcuts: <strong>Enter</strong> to open • <strong>C</strong> to continue chat • <strong>Esc</strong> to close
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
