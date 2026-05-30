import { useState, useCallback } from "react";
import {
  ArrowUp,
  Sparkles,
  FolderOpen,
  Loader2,
  Github,
  Zap,
} from "lucide-react";

const EXAMPLES = [
  "A pomodoro timer with task list",
  "A markdown note-taking app",
  "A simple kanban board",
  "A weather dashboard with charts",
  "A flashcard study app",
  "A recipe finder with filters",
];

export default function LandingPage() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = useCallback(
    async (e) => {
      if (e) e.preventDefault();
      const trimmed = prompt.trim();
      if (!trimmed || loading) return;

      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: trimmed, name: trimmed.slice(0, 60) }),
        });
        if (!res.ok) {
          throw new Error(`Failed to create project (${res.status})`);
        }
        const { project } = await res.json();
        window.location.href = `/builder/${project.id}?initial=${encodeURIComponent(trimmed)}`;
      } catch (err) {
        console.error(err);
        setError(err.message || "Something went wrong");
        setLoading(false);
      }
    },
    [prompt, loading],
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-inter relative overflow-hidden">
      {/* Gradient orbs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-purple-600/10 blur-[120px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Zap size={18} className="text-white" strokeWidth={2.5} />
          </div>
          <span className="font-semibold text-base tracking-tight">Forge</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/projects"
            className="px-3 py-1.5 text-sm font-medium text-gray-400 hover:text-white transition-colors inline-flex items-center gap-1.5 rounded-full border border-white/10 hover:border-white/20"
          >
            <FolderOpen size={14} />
            My Projects
          </a>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 text-sm font-medium text-gray-400 hover:text-white transition-colors inline-flex items-center gap-1.5 rounded-full border border-white/10 hover:border-white/20"
          >
            <Github size={14} />
            GitHub
          </a>
        </div>
      </nav>

      {/* Hero */}
      <div className="relative z-10 max-w-3xl mx-auto px-6 pt-24 pb-32">
        <div className="flex justify-center mb-6">
          <span className="bg-blue-500/10 text-blue-400 rounded-full px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 border border-blue-500/20">
            <Sparkles size={12} />
            Powered by AI · Live preview in your browser
          </span>
        </div>

        <h1 className="text-center text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight mb-4 leading-tight">
          What do you want to build?
        </h1>
        <p className="text-center text-gray-400 text-base mb-10 max-w-xl mx-auto">
          Describe an app and watch it come alive. Forge generates the code,
          installs dependencies, and runs a live preview right in your browser.
        </p>

        <form onSubmit={handleSubmit} className="relative">
          <div className="relative bg-[#141414] border border-white/10 rounded-2xl p-4 focus-within:border-white/20 transition-colors">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  handleSubmit(e);
                }
              }}
              placeholder="Build a beautiful landing page for a coffee shop..."
              rows={3}
              className="w-full bg-transparent text-white placeholder:text-gray-600 outline-none resize-none text-base"
              disabled={loading}
            />
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-gray-600">
                ⌘ + Enter to generate
              </span>
              <button
                type="submit"
                disabled={!prompt.trim() || loading}
                className="w-9 h-9 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-white/5 disabled:text-gray-600 text-white inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0a]"
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <ArrowUp size={16} />
                )}
              </button>
            </div>
          </div>
          {error && (
            <p className="text-red-400 text-sm mt-3 text-center">{error}</p>
          )}
        </form>

        {/* Example chips */}
        <div className="mt-10">
          <p className="text-center text-xs text-gray-500 mb-4 font-medium uppercase tracking-wider">
            Or try an example
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setPrompt(ex)}
                className="bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 rounded-full px-3 py-1.5 text-xs text-gray-300 transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 pb-24 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: "AI generation",
            desc: "Describe your idea in plain English and get a working React app in seconds.",
          },
          {
            title: "Live preview",
            desc: "Apps boot inside your browser using WebContainers. No servers, no setup.",
          },
          {
            title: "Iterate naturally",
            desc: "Chat with the AI to refine the code. Changes hot-reload instantly.",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="bg-white/[0.02] border border-white/10 rounded-xl p-6 hover:border-white/20 transition-colors"
          >
            <h3 className="font-semibold text-base text-white mb-1">
              {f.title}
            </h3>
            <p className="text-sm text-gray-400">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
