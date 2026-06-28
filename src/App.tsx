import React, { useState, useEffect } from "react";
import { MVP_TOOLS, BACKLOG_TOOLS, ToolCategory } from "./toolsData";
import { LucideIcon } from "./components/LucideIcon";
import { parseMarkdownToHtml } from "./utils/markdown";
import logoImg from "./assets/images/onejob_logo_1782662971312.jpg";

export default function App() {
  // Navigation & Search State
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | "All">("All");

  // Input state for active tool
  const [inputValues, setInputValues] = useState<Record<string, string>>({});

  // Code Generation Streaming & Copy States
  const [streamingResult, setStreamingResult] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Rate Limiting (5 free per day, resets every 24 hours)
  const [rateLimitCount, setRateLimitCount] = useState(5);

  // Backlog Upvote State
  const [votes, setVotes] = useState<Record<string, number>>({});

  // Sync state with Window location hash (Router-less SEO deep linking)
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#tools/")) {
        const toolId = hash.replace("#tools/", "");
        const matchedTool = MVP_TOOLS.find((t) => t.id === toolId);
        if (matchedTool) {
          setActiveToolId(toolId);
          // Set initial default values
          const initialVals: Record<string, string> = {};
          matchedTool.inputs.forEach((input) => {
            initialVals[input.key] = input.defaultValue || "";
          });
          setInputValues(initialVals);
          setStreamingResult("");
          setErrorMessage(null);
        } else {
          setActiveToolId(null);
        }
      } else {
        setActiveToolId(null);
      }
    };

    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  // Update document title & meta tags dynamically for SEO previews
  useEffect(() => {
    if (activeToolId) {
      const tool = MVP_TOOLS.find((t) => t.id === activeToolId);
      if (tool) {
        document.title = `${tool.seoTitle} | Onejob`;
      }
    } else {
      document.title = "Onejob — Single-Purpose AI Utilities Hub";
    }
  }, [activeToolId]);

  // Load and check rate limits
  useEffect(() => {
    const limitDate = localStorage.getItem("onejob_rate_limit_date");
    const now = Date.now();
    const resetPeriod = 24 * 60 * 60 * 1000; // 24 hours

    if (!limitDate || now - Number(limitDate) > resetPeriod) {
      setRateLimitCount(5);
      localStorage.setItem("onejob_rate_limit", "5");
      localStorage.setItem("onejob_rate_limit_date", String(now));
    } else {
      const savedLimit = localStorage.getItem("onejob_rate_limit");
      setRateLimitCount(savedLimit ? Number(savedLimit) : 5);
    }

    // Load upvotes
    const savedVotes = localStorage.getItem("onejob_backlog_votes");
    if (savedVotes) {
      try {
        setVotes(JSON.parse(savedVotes));
      } catch (e) {
        setVotes({});
      }
    }
  }, []);

  // Route navigation helper
  const navigateTo = (toolId: string | null) => {
    if (toolId) {
      window.location.hash = `#tools/${toolId}`;
    } else {
      window.location.hash = "";
    }
  };

  // Upvoting handler
  const handleVote = (name: string) => {
    const updated = { ...votes, [name]: (votes[name] || 0) + 1 };
    setVotes(updated);
    localStorage.setItem("onejob_backlog_votes", JSON.stringify(updated));
  };

  // Reset rate limit (mainly for demo / testing ease of use)
  const resetDemoLimits = () => {
    setRateLimitCount(5);
    localStorage.setItem("onejob_rate_limit", "5");
    localStorage.setItem("onejob_rate_limit_date", String(Date.now()));
  };

  // Run the AI completion stream
  const handleRunTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) return;

    if (rateLimitCount <= 0) {
      setErrorMessage("Daily rate limit reached. Non-logged users get 5 utilities/day. For testing, click the reset button!");
      return;
    }

    const tool = MVP_TOOLS.find((t) => t.id === activeToolId);
    if (!tool) return;

    // Validate inputs
    for (const input of tool.inputs) {
      if (!inputValues[input.key] && input.type !== "select") {
        setErrorMessage(`Please complete the "${input.label}" field.`);
        return;
      }
    }

    setErrorMessage(null);
    setStreamingResult("");
    setIsGenerating(true);

    try {
      const response = await fetch(`/api/tools/${tool.id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputData: inputValues }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");

      if (!reader) {
        throw new Error("Streaming connection could not be established.");
      }

      let done = false;
      let accumulatedText = "";

      // Stream parsing loop
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.slice(6).trim();
              if (dataStr === "[DONE]") {
                done = true;
                break;
              }
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.error) {
                  throw new Error(parsed.error);
                }
                if (parsed.text) {
                  accumulatedText += parsed.text;
                  setStreamingResult(accumulatedText);
                }
              } catch (err) {
                // Ignore parsing errors for cut-off stream lines
              }
            }
          }
        }
      }

      // Deduct from rate limit
      const nextLimit = Math.max(0, rateLimitCount - 1);
      setRateLimitCount(nextLimit);
      localStorage.setItem("onejob_rate_limit", String(nextLimit));
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An error occurred during text generation.");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (!streamingResult) return;
    navigator.clipboard.writeText(streamingResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filter tools
  const filteredTools = MVP_TOOLS.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.tagline.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || tool.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const activeTool = MVP_TOOLS.find((t) => t.id === activeToolId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-white">
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigateTo(null)}>
            <img src={logoImg} alt="Onejob Logo" className="w-9 h-9 rounded-xl object-cover shadow-lg shadow-sky-500/10 border border-slate-700/60" referrerPolicy="no-referrer" />
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-white">Onejob</span>
              <span className="hidden sm:inline-block ml-2 text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                Single-purpose AI
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Rate limit tracker */}
            <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/50">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-xs font-medium text-slate-300">
                Free Credits: <strong className="text-white font-semibold">{rateLimitCount}/5</strong>
              </span>
              {rateLimitCount === 0 && (
                <button
                  onClick={resetDemoLimits}
                  className="ml-1 text-[10px] text-sky-400 hover:text-sky-300 underline font-mono"
                  title="Reset daily credits for demonstration purposes"
                >
                  Reset Demo Limit
                </button>
              )}
            </div>
            <a
              href="https://ai.studio/build"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg transition-colors hidden sm:inline-block"
            >
              Get Unlimited
            </a>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!activeTool ? (
          /* ================= HOMEPAGE DIRECTORY ================= */
          <div className="space-y-12">
            {/* Hero Intro */}
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center justify-center p-1.5 rounded-2xl bg-slate-900 border border-slate-800/80 mb-2">
                <img src={logoImg} alt="Onejob Icon" className="w-16 h-16 rounded-xl object-cover shadow-md" referrerPolicy="no-referrer" />
              </div>
              <h1 className="text-4xl sm:text-5xl font-display font-extrabold text-white tracking-tight leading-none">
                Single-Purpose <span className="text-sky-400">Disposable AI</span> Utilities
              </h1>
              <p className="text-lg text-slate-400 font-light">
                No chat, no settings, no learning curve. Type or paste your material, click run, and receive precise results under 3 seconds.
              </p>

              {/* Instant Search Bar */}
              <div className="pt-4 max-w-xl mx-auto relative">
                <input
                  type="text"
                  placeholder="Search 14 tools (e.g., rewriter, bias, regex)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3.5 pl-11 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-sans text-sm shadow-inner"
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                  <LucideIcon name="Search" size={18} />
                </div>
              </div>
            </div>

            {/* Category Filter Chips */}
            <div className="border-y border-slate-800/80 py-4 flex flex-wrap gap-2 items-center justify-center">
              {(["All", "Writing", "Career", "Dev", "Business", "Lifestyle"] as const).map((cat) => {
                const count =
                  cat === "All"
                    ? MVP_TOOLS.length
                    : MVP_TOOLS.filter((t) => t.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all border ${
                      selectedCategory === cat
                        ? "bg-sky-500 text-slate-950 border-sky-400 shadow-md shadow-sky-500/10"
                        : "bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {cat} <span className="opacity-60 ml-0.5">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Live MVP Tools Grid */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-display font-bold text-white tracking-tight flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span> Active MVP Tools
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  Showing {filteredTools.length} of {MVP_TOOLS.length} tools
                </span>
              </div>

              {filteredTools.length === 0 ? (
                <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-12 text-center text-slate-400 font-light">
                  No active tools found matching "{searchQuery}". Try selecting a different category.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredTools.map((tool) => (
                    <div
                      key={tool.id}
                      onClick={() => navigateTo(tool.id)}
                      className="group bg-slate-900/40 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/70 p-6 rounded-2xl cursor-pointer transition-all flex flex-col justify-between h-full relative overflow-hidden"
                    >
                      {/* Hover subtle glow */}
                      <div className="absolute -right-12 -top-12 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl group-hover:bg-sky-500/10 transition-colors"></div>

                      <div className="space-y-4">
                        {/* Tool Icon and Category */}
                        <div className="flex items-center justify-between">
                          <div className="bg-slate-800 group-hover:bg-sky-500 group-hover:text-slate-950 p-2.5 rounded-xl text-sky-400 transition-colors">
                            <LucideIcon name={tool.iconName} size={20} />
                          </div>
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                            {tool.category}
                          </span>
                        </div>

                        {/* Text */}
                        <div>
                          <h3 className="font-display font-bold text-base text-white group-hover:text-sky-400 transition-colors">
                            {tool.name}
                          </h3>
                          <p className="text-xs text-slate-400 mt-1 font-light leading-relaxed">
                            {tool.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="pt-6 border-t border-slate-800/50 mt-4 flex items-center justify-between text-xs text-slate-500 font-mono">
                        <span>Instant (SSE)</span>
                        <span className="group-hover:translate-x-1 transition-transform">Launch ↗</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Roadmap / Upvote Backlog */}
            <div className="bg-slate-900/20 border border-slate-800/60 rounded-3xl p-8 space-y-6">
              <div className="max-w-2xl">
                <h2 className="text-xl font-display font-bold text-white tracking-tight flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-600"></span> Upvote Backlog Roadmap
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  These tiny utilities are currently under review. Upvote your favorite, and our developers will hand-tune the system prompts and push them live first.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {BACKLOG_TOOLS.map((item) => (
                  <div
                    key={item.name}
                    className="bg-slate-900/30 border border-slate-800/40 p-4 rounded-xl flex items-center justify-between gap-4"
                  >
                    <div>
                      <span className="text-[9px] uppercase tracking-widest text-slate-500 font-mono font-semibold">
                        {item.category}
                      </span>
                      <h4 className="font-semibold text-sm text-slate-200 mt-0.5">{item.name}</h4>
                      <p className="text-[11px] text-slate-400 line-clamp-1 font-light">{item.tagline}</p>
                    </div>

                    <button
                      onClick={() => handleVote(item.name)}
                      className="flex flex-col items-center justify-center bg-slate-800 hover:bg-slate-700/80 p-2 px-3 rounded-lg border border-slate-700/50 hover:border-slate-600 transition-colors shrink-0 group"
                    >
                      <LucideIcon name="ThumbsUp" size={14} className="text-slate-400 group-hover:text-sky-400 transition-colors" />
                      <span className="text-[10px] font-mono font-bold text-slate-300 mt-1">
                        {votes[item.name] || 0}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* ================= DEDICATED UTILITY WORKSPACE ================= */
          <div className="space-y-6">
            {/* Navigation back and title header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <button
                  onClick={() => navigateTo(null)}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-400 transition-colors group"
                >
                  <LucideIcon name="ArrowLeft" size={14} className="group-hover:-translate-x-0.5 transition-transform" />
                  Back to Directory
                </button>
                <div className="flex items-center gap-3 mt-1">
                  <div className="bg-sky-500/10 p-2 rounded-xl text-sky-400">
                    <LucideIcon name={activeTool.iconName} size={22} />
                  </div>
                  <div>
                    <h1 className="text-2xl font-display font-extrabold text-white tracking-tight flex items-center gap-2">
                      {activeTool.name}
                    </h1>
                    <p className="text-xs text-slate-400 font-light">{activeTool.tagline}</p>
                  </div>
                </div>
              </div>

              {/* Status and Rate indicator */}
              <div className="flex items-center gap-3 self-start sm:self-center">
                <span className="text-xs font-mono bg-slate-900 border border-slate-800 text-slate-400 px-2.5 py-1 rounded-lg">
                  Category: {activeTool.category}
                </span>
                <span className="text-xs font-mono bg-slate-900 border border-slate-800 text-slate-400 px-2.5 py-1 rounded-lg">
                  Credits Remaining: {rateLimitCount}/5
                </span>
              </div>
            </div>

            {/* Split Grid: Controls & Outputs */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Form & Inputs */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 shadow-xl space-y-5">
                  <h3 className="font-display font-bold text-sm text-white tracking-wide uppercase">
                    Setup Task Details
                  </h3>

                  <form onSubmit={handleRunTool} className="space-y-4">
                    {activeTool.inputs.map((input) => (
                      <div key={input.key} className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-300">
                          {input.label}
                        </label>

                        {input.type === "textarea" ? (
                          <textarea
                            rows={8}
                            placeholder={input.placeholder}
                            value={inputValues[input.key] || ""}
                            onChange={(e) =>
                              setInputValues((prev) => ({ ...prev, [input.key]: e.target.value }))
                            }
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all resize-y font-sans leading-relaxed"
                          />
                        ) : input.type === "select" ? (
                          <div className="relative">
                            <select
                              value={inputValues[input.key] || ""}
                              onChange={(e) =>
                                setInputValues((prev) => ({ ...prev, [input.key]: e.target.value }))
                              }
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-slate-200 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-sans appearance-none cursor-pointer"
                            >
                              {input.options?.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                              ▼
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ))}

                    {errorMessage && (
                      <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 leading-normal flex items-start gap-2">
                        <LucideIcon name="ShieldAlert" size={16} className="shrink-0 mt-0.5" />
                        <div>{errorMessage}</div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isGenerating}
                      className={`w-full py-3 px-4 rounded-xl font-display font-bold text-sm tracking-wide transition-all shadow-lg flex items-center justify-center gap-2 ${
                        isGenerating
                          ? "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"
                          : "bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold hover:shadow-sky-500/10"
                      }`}
                    >
                      {isGenerating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-slate-500 border-t-slate-300 rounded-full animate-spin"></div>
                          Streaming Output...
                        </>
                      ) : (
                        <>
                          <LucideIcon name="Sparkles" size={16} />
                          Generate Result
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Hand-Tuned System Prompt Insights */}
                <div className="bg-slate-900/20 border border-slate-800/50 rounded-2xl p-5 space-y-3">
                  <h4 className="text-xs font-mono font-bold text-sky-400 uppercase tracking-widest flex items-center gap-2">
                    <LucideIcon name="Info" size={13} />
                    Prompt Tuning Insights
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-light">
                    {activeTool.tuningExplanation}
                  </p>
                </div>

                {/* SEO Simulation Preview Panel */}
                <div className="bg-slate-900/10 border border-slate-800/40 rounded-2xl p-5 space-y-3">
                  <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    🔎 Google SEO Preview
                  </h4>
                  <div className="bg-white rounded-xl p-3.5 border border-slate-200 text-left font-sans space-y-1 shadow-inner">
                    <div className="text-[11px] text-slate-500 font-mono">https://micro-ai.org/tools/{activeTool.id}</div>
                    <div className="text-sm font-semibold text-[#1a0dab] hover:underline cursor-pointer leading-tight">
                      {activeTool.seoTitle}
                    </div>
                    <div className="text-xs text-[#4d5156] leading-relaxed line-clamp-2">
                      {activeTool.seoDescription}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Dynamic Output Panel */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-6 shadow-xl min-h-[460px] flex flex-col justify-between">
                  <div className="space-y-4">
                    {/* Header Controls */}
                    <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
                      <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold flex items-center gap-2">
                        {isGenerating ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping"></span>
                            AI Generation in Progress...
                          </>
                        ) : (
                          "AI Generated Output"
                        )}
                      </span>

                      {streamingResult && (
                        <button
                          onClick={copyToClipboard}
                          className="flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 font-semibold px-2 py-1 rounded hover:bg-slate-800 transition-colors"
                        >
                          {copied ? (
                            <>
                              <LucideIcon name="Check" size={14} className="text-emerald-400" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <LucideIcon name="Copy" size={14} />
                              Copy Output
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Result Board */}
                    <div className="pt-2 min-h-[300px]">
                      {streamingResult ? (
                        <div
                          className="markdown-body text-slate-300"
                          dangerouslySetInnerHTML={{ __html: parseMarkdownToHtml(streamingResult) }}
                        ></div>
                      ) : isGenerating ? (
                        <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
                          <div className="w-8 h-8 border-3 border-sky-500/20 border-t-sky-400 rounded-full animate-spin"></div>
                          <span className="text-sm font-mono tracking-tight text-slate-400 animate-pulse">
                            Handshaking with Gemini AI server...
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-20 text-slate-600 text-center space-y-3 font-light">
                          <LucideIcon name="Sparkles" size={40} className="text-slate-800" />
                          <div>
                            <p className="text-sm text-slate-500 font-medium">Workspace is idle.</p>
                            <p className="text-xs text-slate-600 mt-1 max-w-xs">
                              Populate the variables on the left pane and click "Generate Result" to stream.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Disclaimer/Status */}
                  <div className="pt-4 border-t border-slate-800/50 mt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 font-mono gap-2 text-center sm:text-left">
                    <span>Model: gemini-3.5-flash (Injected Secret)</span>
                    <span>Response Latency: ~0.15s first-token</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Shared Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/20 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 justify-center sm:justify-start">
              <img src={logoImg} alt="Onejob Logo" className="w-5 h-5 rounded-md object-cover" referrerPolicy="no-referrer" />
              <span className="font-display font-bold text-sm text-white">Onejob Utilities</span>
            </div>
            <p className="text-xs text-slate-500 font-light">
              Built using full-stack Express + React + Google GenAI SDK. Zero cookies.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="text-slate-500">© 2026 Onejob. All rights reversed.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
