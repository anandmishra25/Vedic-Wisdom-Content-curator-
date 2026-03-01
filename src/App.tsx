import React, { useState } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import { BookOpen, BookText, Download, Loader2, Sparkles, ArrowRight, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type AppState = 'input' | 'planning' | 'plan_review' | 'generating' | 'done';

export default function App() {
  const [topic, setTopic] = useState('');
  const [numPages, setNumPages] = useState<number>(3);
  const [appState, setAppState] = useState<AppState>('input');
  const [plan, setPlan] = useState<string[]>([]);
  const [generatedContent, setGeneratedContent] = useState<string[]>([]);
  const [currentGeneratingPage, setCurrentGeneratingPage] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || numPages < 1) return;

    setAppState('planning');
    setError(null);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Create a detailed outline for a ${numPages}-page comprehensive guide on the topic: "${topic}". 
        Return the response as a JSON array of strings, where each string is the title or main focus of a single page. 
        There must be exactly ${numPages} items in the array.`,
        config: {
          systemInstruction: 'You are an expert Vedic wisdom curator with 40 years of experience teaching and explaining Vedic concepts in depth.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING,
            },
          },
        },
      });

      if (response.text) {
        const generatedPlan = JSON.parse(response.text);
        if (Array.isArray(generatedPlan) && generatedPlan.length === numPages) {
          setPlan(generatedPlan);
          setAppState('plan_review');
        } else {
          throw new Error('Invalid plan format received from AI.');
        }
      } else {
        throw new Error('No response received from AI.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to generate plan. Please try again.');
      setAppState('input');
    }
  };

  const handleGenerateContent = async () => {
    setAppState('generating');
    setError(null);
    setGeneratedContent([]);
    
    const newContent: string[] = [];

    for (let i = 0; i < plan.length; i++) {
      setCurrentGeneratingPage(i);
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.1-pro-preview',
          contents: `Write the complete content for Page ${i + 1} of a ${numPages}-page guide on the topic: "${topic}".
          The focus of this specific page is: "${plan[i]}".
          
          Make the content deep, insightful, and formatted in Markdown. 
          Include profound explanations, relevant Sanskrit terms (with translations), and practical wisdom.
          Do not include the page title as an H1, just start with the content or an appropriate H2.
          Ensure the tone is reverent, authoritative, and accessible.`,
          config: {
            systemInstruction: 'You are an expert Vedic wisdom curator with 40 years of experience teaching and explaining Vedic concepts in depth. You provide profound, accurate, and insightful explanations of Vedic texts, philosophies (like Advaita Vedanta, Samkhya, Yoga), Upanishads, Bhagavad Gita, and Vedas.',
          },
        });

        if (response.text) {
          newContent.push(response.text);
          setGeneratedContent([...newContent]);
        } else {
          throw new Error(`Failed to generate content for page ${i + 1}`);
        }
      } catch (err: any) {
        console.error(err);
        setError(`Error generating page ${i + 1}: ${err.message}`);
        setAppState('plan_review');
        return;
      }
    }

    setAppState('done');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleReset = () => {
    setTopic('');
    setNumPages(3);
    setPlan([]);
    setGeneratedContent([]);
    setAppState('input');
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-4xl no-print">
        <header className="text-center mb-12">
          <div className="inline-flex items-center justify-center p-3 bg-vedic-surface rounded-full mb-4 shadow-sm border border-vedic-ink/5">
            <BookOpen className="w-8 h-8 text-vedic-accent" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-serif font-bold text-vedic-ink mb-4">
            Vedic Wisdom Curator
          </h1>
          <p className="text-lg text-vedic-ink/70 max-w-2xl mx-auto font-sans">
            Explore profound insights from ancient texts. Enter a topic, and our expert curator will craft a comprehensive, multi-page guide.
          </p>
        </header>

        <main className="bg-white rounded-3xl shadow-xl shadow-vedic-ink/5 border border-vedic-ink/5 overflow-hidden">
          <AnimatePresence mode="wait">
            {appState === 'input' && (
              <motion.div
                key="input"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="p-8 sm:p-12"
              >
                <form onSubmit={handleGeneratePlan} className="space-y-8">
                  <div>
                    <label htmlFor="topic" className="block text-sm font-medium text-vedic-ink/80 uppercase tracking-wider mb-2">
                      Sacred Topic
                    </label>
                    <input
                      type="text"
                      id="topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="e.g., Karma Yoga, Advaita Vedanta, The Nature of Self"
                      className="w-full px-4 py-4 text-lg bg-vedic-surface/50 border border-vedic-ink/10 rounded-xl focus:ring-2 focus:ring-vedic-accent focus:border-transparent transition-all font-serif placeholder:text-vedic-ink/30"
                      required
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="pages" className="block text-sm font-medium text-vedic-ink/80 uppercase tracking-wider mb-2">
                      Number of Pages
                    </label>
                    <input
                      type="number"
                      id="pages"
                      min="1"
                      max="20"
                      value={numPages}
                      onChange={(e) => setNumPages(parseInt(e.target.value) || 1)}
                      className="w-full sm:w-48 px-4 py-4 text-lg bg-vedic-surface/50 border border-vedic-ink/10 rounded-xl focus:ring-2 focus:ring-vedic-accent focus:border-transparent transition-all font-sans"
                      required
                    />
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-vedic-accent text-white rounded-xl font-medium hover:bg-vedic-accent/90 transition-colors shadow-lg shadow-vedic-accent/20"
                  >
                    <Sparkles className="w-5 h-5" />
                    Generate Outline
                  </button>
                </form>
              </motion.div>
            )}

            {appState === 'planning' && (
              <motion.div
                key="planning"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-16 flex flex-col items-center justify-center text-center space-y-6"
              >
                <Loader2 className="w-12 h-12 text-vedic-accent animate-spin" />
                <h2 className="text-2xl font-serif text-vedic-ink">Consulting the ancient texts...</h2>
                <p className="text-vedic-ink/60">Structuring a {numPages}-page guide on "{topic}"</p>
              </motion.div>
            )}

            {appState === 'plan_review' && (
              <motion.div
                key="plan_review"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="p-8 sm:p-12"
              >
                <h2 className="text-3xl font-serif font-bold text-vedic-ink mb-2">Proposed Outline</h2>
                <p className="text-vedic-ink/70 mb-8">Review the structure for your guide on "{topic}".</p>
                
                <div className="space-y-4 mb-10">
                  {plan.map((pageTitle, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 rounded-xl bg-vedic-surface/30 border border-vedic-ink/5">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-vedic-accent/10 text-vedic-accent flex items-center justify-center font-serif font-bold">
                        {index + 1}
                      </div>
                      <p className="text-lg font-serif pt-1">{pageTitle}</p>
                    </div>
                  ))}
                </div>

                {error && (
                  <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm mb-6">
                    {error}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={handleGenerateContent}
                    className="flex-1 flex items-center justify-center gap-2 px-8 py-4 bg-vedic-accent text-white rounded-xl font-medium hover:bg-vedic-accent/90 transition-colors shadow-lg shadow-vedic-accent/20"
                  >
                    <BookText className="w-5 h-5" />
                    Begin Writing Content
                  </button>
                  <button
                    onClick={() => setAppState('input')}
                    className="px-8 py-4 bg-transparent border border-vedic-ink/20 text-vedic-ink rounded-xl font-medium hover:bg-vedic-surface transition-colors"
                  >
                    Go Back
                  </button>
                </div>
              </motion.div>
            )}

            {appState === 'generating' && (
              <motion.div
                key="generating"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-16 flex flex-col items-center justify-center text-center space-y-8"
              >
                <div className="relative">
                  <Loader2 className="w-16 h-16 text-vedic-accent animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center font-serif font-bold text-vedic-accent">
                    {currentGeneratingPage + 1}
                  </div>
                </div>
                <div>
                  <h2 className="text-2xl font-serif text-vedic-ink mb-2">Scribing Wisdom...</h2>
                  <p className="text-vedic-ink/60">
                    Writing page {currentGeneratingPage + 1} of {numPages}
                  </p>
                  <p className="text-sm font-serif italic text-vedic-ink/50 mt-4 max-w-md mx-auto">
                    "{plan[currentGeneratingPage]}"
                  </p>
                </div>
                
                {/* Progress bar */}
                <div className="w-full max-w-md bg-vedic-surface rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-vedic-accent h-full transition-all duration-500 ease-out"
                    style={{ width: `${((currentGeneratingPage) / numPages) * 100}%` }}
                  />
                </div>
              </motion.div>
            )}

            {appState === 'done' && (
              <motion.div
                key="done"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-8 sm:p-12 flex flex-col items-center text-center"
              >
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h2 className="text-3xl font-serif font-bold text-vedic-ink mb-4">Your Guide is Ready</h2>
                <p className="text-vedic-ink/70 mb-8 max-w-lg">
                  The wisdom has been compiled into a comprehensive {numPages}-page guide. You can now read it below or download it as a PDF.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                  <button
                    onClick={handlePrint}
                    className="flex items-center justify-center gap-2 px-8 py-4 bg-vedic-accent text-white rounded-xl font-medium hover:bg-vedic-accent/90 transition-colors shadow-lg shadow-vedic-accent/20"
                  >
                    <Download className="w-5 h-5" />
                    Download as PDF
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center justify-center gap-2 px-8 py-4 bg-transparent border border-vedic-ink/20 text-vedic-ink rounded-xl font-medium hover:bg-vedic-surface transition-colors"
                  >
                    <RefreshCw className="w-5 h-5" />
                    Create Another
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Print / Generated Content Area */}
      {generatedContent.length > 0 && (
        <div className="w-full max-w-4xl mt-12 print:mt-0 bg-white print:bg-transparent rounded-3xl print:rounded-none shadow-xl print:shadow-none shadow-vedic-ink/5 border border-vedic-ink/5 print:border-none p-8 sm:p-16 print:p-0">
          <div className="text-center mb-16 print:mb-24">
            <h1 className="text-5xl font-serif font-bold text-vedic-ink mb-6 print:text-black">
              {topic}
            </h1>
            <p className="text-xl font-serif italic text-vedic-ink/60 print:text-black/80">
              A Comprehensive Guide
            </p>
          </div>

          {generatedContent.map((content, index) => (
            <div key={index} className="mb-16 print:mb-0 print:page-break">
              <div className="mb-8 pb-4 border-b border-vedic-ink/10 print:border-black/20">
                <h2 className="text-3xl font-serif font-bold text-vedic-accent print:text-black">
                  Page {index + 1}: {plan[index]}
                </h2>
              </div>
              <div className="markdown-body">
                <ReactMarkdown>{content}</ReactMarkdown>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
