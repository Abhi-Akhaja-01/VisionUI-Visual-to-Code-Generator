"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Code2, MonitorPlay, Copy, Download, Moon, Sun, LayoutTemplate, Send, Check } from "lucide-react";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { LiveProvider, LiveError, LivePreview } from "react-live";
import * as LucideIcons from "lucide-react";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [copied, setCopied] = useState(false);

  // Inject Tailwind CDN globally so generated classes work instantly
  React.useEffect(() => {
    if (!document.getElementById("tailwind-cdn")) {
      // Suppress the Tailwind CDN warning in the console so Turbopack doesn't forward it to the terminal
      const originalWarn = console.warn;
      console.warn = (...args) => {
        if (typeof args[0] === 'string' && args[0].includes('cdn.tailwindcss.com should not be used')) {
          return;
        }
        originalWarn(...args);
      };

      const script = document.createElement("script");
      script.id = "tailwind-cdn";
      script.src = "https://cdn.tailwindcss.com";
      document.head.appendChild(script);
    }
  }, []);

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });

      const data = await response.json();
      if (response.ok && data.code) {
        setGeneratedCode(data.code);
      } else {
        alert("Generation Error: " + (data.error || "Unknown error"));
      }
    } catch (error) {
      console.error("Generation failed", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (!generatedCode) return;
    navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Transform code for react-live
  const getLiveCode = () => {
    if (!generatedCode) return "";
    let code = generatedCode;
    // Remove imports
    code = code.replace(/import.*?;/g, '');
    // Remove export default
    code = code.replace(/export default /g, '');

    // Auto render the component
    const match = code.match(/function\s+([A-Za-z0-9_]+)/);
    if (match) {
      code += `\nrender(<${match[1]} />);`;
    }
    return code;
  };

  const liveScope = {
    ...React,
    ...LucideIcons
  };

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      {/* Left Panel - Controls */}
      <motion.div
        initial={{ x: -300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-[320px] h-full glass-panel border-r border-slate-200 flex flex-col z-10"
      >
        <header className="h-16 border-b border-slate-200 flex items-center px-6 shrink-0 bg-white/40">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-gradient-to-br from-indigo-600/20 to-sky-500/20 rounded-lg border border-slate-300">
              <Sparkles className="w-5 h-5 text-indigo-600" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-indigo-600">
              VisionUI
            </h1>
          </div>
        </header>

        <div className="flex-1 flex flex-col gap-6 p-6 overflow-y-auto">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-900">Describe your UI</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A modern pricing section with glassmorphism cards and purple gradients..."
              className="w-full h-40 bg-white/60 border border-slate-300 rounded-2xl p-4 text-sm text-slate-900 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-600/50 transition-all placeholder:text-slate-600 shadow-inner"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt}
            className="w-full py-3.5 rounded-2xl bg-indigo-600 text-white font-semibold flex items-center justify-center gap-2 hover:bg-indigo-700 hover:shadow-[0_0_20px_rgba(79,70,229,0.3)] transition-all disabled:opacity-50 disabled:hover:shadow-none"
          >
            {isGenerating ? (
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                <Sparkles className="w-5 h-5" />
              </motion.div>
            ) : (
              <Send className="w-5 h-5" />
            )}
            {isGenerating ? "Generating Magic..." : "Generate UI"}
          </button>

          <div className="mt-8 space-y-4">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4" />
              Template Suggestions
            </h3>
            <div className="flex flex-wrap gap-2">
              {["Pricing Table", "Hero Section", "Dashboard Profile", "Login Form"].map((t) => (
                <button
                  key={t}
                  onClick={() => setPrompt(`A premium dark-themed ${t.toLowerCase()} using modern Tailwind CSS...`)}
                  className="px-4 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-full transition-colors text-slate-900"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Center Panel - Live Preview */}
      <div className="flex-1 h-full flex flex-col relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,rgba(79,70,229,0.1),transparent_70%)]" />

        <header className="h-16 border-b border-slate-200 flex items-center justify-between px-6 bg-white/40 shrink-0 z-10">
          <div className="flex items-center gap-2 text-slate-700">
            <MonitorPlay className="w-5 h-5 text-indigo-600" />
            <span className="text-sm font-semibold">Live Preview</span>
          </div>
          <div className="flex gap-2">
            <div className="p-1.5 bg-white/60 border border-slate-300 rounded-full flex items-center">
              <button className="p-1.5 rounded-full hover:bg-slate-200 text-slate-800 transition-colors">
                <Sun className="w-4 h-4" />
              </button>
              <button className="p-1.5 rounded-full bg-slate-800 text-white transition-colors">
                <Moon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-8 flex items-center justify-center relative z-0">
          {generatedCode ? (
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              className="w-full max-w-5xl h-[600px] rounded-3xl shadow-2xl overflow-hidden border border-slate-300 relative"
            >
              <div className="absolute top-4 left-4 flex gap-2 z-50">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
              </div>
              <div className="h-full w-full pt-12 bg-slate-50 overflow-auto flex flex-col relative">
                <LiveProvider code={getLiveCode()} scope={liveScope} noInline={true}>
                  <LiveError className="bg-red-900/90 text-white p-4 font-mono text-sm absolute top-12 left-0 w-full z-40 whitespace-pre-wrap" />
                  <LivePreview className="w-full h-full min-h-[550px] flex items-center justify-center p-8" />
                </LiveProvider>
              </div>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500 gap-4">
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              >
                <Sparkles className="w-12 h-12 opacity-20" />
              </motion.div>
              <p className="text-sm font-medium tracking-wide">Ready to create magic</p>
            </div>
          )}
        </main>
      </div>

      {/* Right Panel - Code Output */}
      <motion.div
        initial={{ x: 300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-[550px] h-full glass-panel border-l border-slate-200 flex flex-col z-10"
      >
        <header className="h-16 border-b border-slate-200 flex items-center justify-between px-6 bg-white/40 shrink-0">
          <div className="flex items-center gap-2 text-slate-700">
            <Code2 className="w-5 h-5 text-sky-500" />
            <span className="text-sm font-semibold">React + Tailwind</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={copyToClipboard}
              className="p-2 rounded-full hover:bg-slate-200 text-slate-800 transition-colors relative"
              title="Copy Code"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>
            <button className="p-2 rounded-full hover:bg-slate-200 text-slate-800 transition-colors" title="Download Component">
              <Download className="w-4 h-4" />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-8 flex items-center justify-center relative z-0">
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="w-full h-[600px] bg-[#1e1e1e] rounded-3xl shadow-2xl border border-slate-800 relative overflow-hidden"
          >
            <div className="absolute top-4 left-4 flex gap-2 z-50">
              <div className="w-3 h-3 rounded-full bg-red-500/80" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
              <div className="w-3 h-3 rounded-full bg-green-500/80" />
            </div>
            <div className="h-full w-full pt-12 overflow-auto">
              {generatedCode ? (
                <SyntaxHighlighter
                  language="jsx"
                  style={vscDarkPlus}
                  customStyle={{ margin: 0, padding: '0 1.5rem 1.5rem 1.5rem', background: 'transparent', fontSize: '13px' }}
                  showLineNumbers={true}
                >
                  {generatedCode}
                </SyntaxHighlighter>
              ) : (
                <div className="h-full w-full flex items-center justify-center text-slate-400 text-sm italic">
                  // Generated code will appear here
                </div>
              )}
            </div>
          </motion.div>
        </main>
      </motion.div>
    </div>
  );
}
