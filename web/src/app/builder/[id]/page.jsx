import { useState, useEffect, useCallback, useRef } from "react";
import {
  ArrowUp,
  Code2,
  Eye,
  RefreshCw,
  Loader2,
  Zap,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  User,
} from "lucide-react";
import FileTree from "../../../components/FileTree";
import CodeViewer from "../../../components/CodeViewer";
import Terminal from "../../../components/Terminal";
import useWebContainer from "../../../utils/useWebContainer";

export default function BuilderPage({ params }) {
  const projectId = params.id;
  const [project, setProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [activeTab, setActiveTab] = useState("preview"); // preview | code
  const [chatInput, setChatInput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const initialPromptHandled = useRef(false);

  const {
    status,
    previewUrl,
    logs,
    error: wcError,
    runProject,
    isolationOk,
  } = useWebContainer();

  // Load project on mount
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/projects/${projectId}`);
        if (!res.ok) throw new Error(`Failed to load (${res.status})`);
        const data = await res.json();
        if (cancelled) return;
        setProject(data.project);
        setFiles(data.files || []);
        setMessages(data.messages || []);
        if (data.files && data.files.length > 0) {
          setActiveFile(
            data.files.find((f) => f.path === "src/App.jsx")?.path ||
              data.files[0].path,
          );
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setLoadError(err.message || "Failed to load project");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const persistMessage = useCallback(
    async (role, content) => {
      try {
        await fetch(`/api/projects/${projectId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role, content }),
        });
      } catch (err) {
        console.error("persist message", err);
      }
    },
    [projectId],
  );

  const persistFiles = useCallback(
    async (newFiles) => {
      try {
        await fetch(`/api/projects/${projectId}/files`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ files: newFiles }),
        });
      } catch (err) {
        console.error("persist files", err);
      }
    },
    [projectId],
  );

  const generate = useCallback(
    async (userPrompt) => {
      setGenerating(true);
      const userMsg = { role: "user", content: userPrompt };
      setMessages((prev) => [...prev, userMsg]);
      persistMessage("user", userPrompt);

      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: userPrompt,
            existingFiles: files,
            history: messages,
          }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Generation failed (${res.status})`);
        }
        const data = await res.json();
        const newFiles = data.files || [];
        setFiles(newFiles);
        const assistantContent = `${data.thoughts || ""}\n\n${data.summary || "Done."}`;
        const assistantMsg = {
          role: "assistant",
          content: assistantContent,
          files: newFiles,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        persistMessage("assistant", assistantContent);
        persistFiles(newFiles);

        if (newFiles.length > 0) {
          setActiveFile(
            newFiles.find((f) => f.path === "src/App.jsx")?.path ||
              newFiles[0].path,
          );
        }

        // Boot/restart preview
        runProject(newFiles);
      } catch (err) {
        console.error(err);
        const errMsg = `Error: ${err.message || "Generation failed"}`;
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: errMsg, error: true },
        ]);
        persistMessage("assistant", errMsg);
      } finally {
        setGenerating(false);
      }
    },
    [files, messages, persistMessage, persistFiles, runProject],
  );

  // Handle initial prompt from URL
  useEffect(() => {
    if (initialPromptHandled.current) return;
    if (!project) return;
    const search = typeof window !== "undefined" ? window.location.search : "";
    const params = new URLSearchParams(search);
    const initial = params.get("initial");
    if (initial && messages.length === 0) {
      initialPromptHandled.current = true;
      generate(initial);
      // Clean URL
      try {
        window.history.replaceState({}, "", `/builder/${projectId}`);
      } catch {}
    } else if (files.length > 0 && !previewUrl && status === "idle") {
      // Existing project: just boot the preview
      initialPromptHandled.current = true;
      runProject(files);
    }
  }, [
    project,
    messages,
    files,
    generate,
    projectId,
    previewUrl,
    status,
    runProject,
  ]);

  const handleChatSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const trimmed = chatInput.trim();
      if (!trimmed || generating) return;
      setChatInput("");
      generate(trimmed);
    },
    [chatInput, generating, generate],
  );

  const handleRefreshPreview = useCallback(() => {
    if (files.length > 0) {
      runProject(files);
    }
  }, [files, runProject]);

  const activeFileContent =
    files.find((f) => f.path === activeFile)?.content || "";

  const statusLabel = {
    idle: "Idle",
    booting: "Booting container",
    mounting: "Mounting files",
    installing: "Installing dependencies",
    running: "Starting dev server",
    ready: "Live",
    error: "Error",
  }[status];

  const statusColor = {
    idle: "bg-gray-500",
    booting: "bg-blue-500",
    mounting: "bg-blue-500",
    installing: "bg-yellow-500",
    running: "bg-yellow-500",
    ready: "bg-green-500",
    error: "bg-red-500",
  }[status];

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center font-inter">
        <div className="text-center">
          <AlertCircle className="mx-auto mb-3 text-red-400" size={32} />
          <p className="text-sm text-gray-400 mb-4">{loadError}</p>
          <a href="/" className="text-blue-400 text-sm">
            ← Back home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#0a0a0a] text-white font-inter flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 h-12 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="w-7 h-7 rounded-md hover:bg-white/5 inline-flex items-center justify-center text-gray-400 hover:text-white transition-colors"
            title="Back"
          >
            <ArrowLeft size={14} />
          </a>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Zap size={12} className="text-white" strokeWidth={2.5} />
            </div>
            <span className="text-sm font-semibold tracking-tight truncate max-w-[300px]">
              {project?.name || "Untitled"}
            </span>
          </div>
          <span className="bg-white/5 border border-white/10 rounded-full px-2.5 py-0.5 text-[11px] font-medium inline-flex items-center gap-1.5 text-gray-300">
            <span className={`w-1.5 h-1.5 rounded-full ${statusColor}`} />
            {statusLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5 bg-white/5 border border-white/10 rounded-lg p-0.5">
            <button
              onClick={() => setActiveTab("code")}
              className={`px-2.5 py-1 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors ${
                activeTab === "code"
                  ? "bg-white/10 text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Code2 size={12} />
              Code
            </button>
            <button
              onClick={() => setActiveTab("preview")}
              className={`px-2.5 py-1 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors ${
                activeTab === "preview"
                  ? "bg-white/10 text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Eye size={12} />
              Preview
            </button>
          </div>
          <button
            onClick={handleRefreshPreview}
            disabled={files.length === 0 || generating}
            className="w-7 h-7 rounded-md hover:bg-white/5 inline-flex items-center justify-center text-gray-400 hover:text-white disabled:opacity-40 transition-colors"
            title="Restart preview"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </header>

      {/* Main */}
      <div className="flex-1 flex min-h-0">
        {/* Chat panel */}
        <aside className="w-[360px] shrink-0 border-r border-white/10 flex flex-col bg-[#0d0d0d]">
          <div className="flex-1 overflow-auto px-4 py-4 space-y-4">
            {messages.length === 0 && !generating && (
              <div className="text-xs text-gray-500 text-center pt-8">
                <Sparkles size={20} className="mx-auto mb-2 opacity-50" />
                Describe what you want to build or change.
              </div>
            )}
            {messages.map((m, i) => (
              <MessageBubble key={i} message={m} />
            ))}
            {generating && (
              <div className="flex items-start gap-2.5">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shrink-0">
                  <Sparkles size={11} className="text-white" />
                </div>
                <div className="flex-1 pt-0.5">
                  <div className="text-xs text-gray-400 inline-flex items-center gap-2">
                    <Loader2 size={12} className="animate-spin" />
                    Thinking and writing files...
                  </div>
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="border-t border-white/10 p-3"
          >
            <div className="bg-[#141414] border border-white/10 rounded-xl p-2.5 focus-within:border-white/20 transition-colors">
              <textarea
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleChatSubmit(e);
                  }
                }}
                placeholder="Ask for a change..."
                rows={2}
                disabled={generating}
                className="w-full bg-transparent text-sm text-white placeholder:text-gray-600 outline-none resize-none"
              />
              <div className="flex items-center justify-between pt-1.5">
                <span className="text-[10px] text-gray-600">↵ to send</span>
                <button
                  type="submit"
                  disabled={!chatInput.trim() || generating}
                  className="w-7 h-7 rounded-md bg-blue-600 hover:bg-blue-500 disabled:bg-white/5 disabled:text-gray-600 text-white inline-flex items-center justify-center transition-colors"
                >
                  {generating ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <ArrowUp size={12} />
                  )}
                </button>
              </div>
            </div>
          </form>
        </aside>

        {/* Right side */}
        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 min-h-0 flex">
            {activeTab === "code" ? (
              <>
                <div className="w-60 shrink-0 border-r border-white/10 bg-[#0d0d0d] overflow-auto">
                  <div className="px-3 py-2 text-[11px] font-medium text-gray-500 uppercase tracking-wider border-b border-white/10">
                    Files
                  </div>
                  <FileTree
                    files={files}
                    activePath={activeFile}
                    onSelect={setActiveFile}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <CodeViewer path={activeFile} content={activeFileContent} />
                </div>
              </>
            ) : (
              <PreviewPane
                previewUrl={previewUrl}
                status={status}
                error={wcError}
                isolationOk={isolationOk}
                hasFiles={files.length > 0}
                onRetry={handleRefreshPreview}
              />
            )}
          </div>
          <Terminal
            logs={logs}
            open={terminalOpen}
            onToggle={() => setTerminalOpen((o) => !o)}
          />
        </main>
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  if (message.role === "user") {
    return (
      <div className="flex items-start gap-2.5">
        <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center shrink-0">
          <User size={11} className="text-gray-300" />
        </div>
        <div className="flex-1 pt-0.5">
          <p className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">
            {message.content}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shrink-0">
        <Sparkles size={11} className="text-white" />
      </div>
      <div className="flex-1 pt-0.5 min-w-0">
        <p
          className={`text-sm whitespace-pre-wrap leading-relaxed ${
            message.error ? "text-red-400" : "text-gray-200"
          }`}
        >
          {message.content}
        </p>
        {message.files && message.files.length > 0 && (
          <div className="mt-2 space-y-1">
            {message.files.map((f) => (
              <div
                key={f.path}
                className="bg-white/5 border border-white/10 rounded-md px-2 py-1 text-[11px] font-mono text-gray-400 inline-flex items-center gap-1.5"
              >
                <CheckCircle2 size={10} className="text-green-400" />
                {f.path}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewPane({
  previewUrl,
  status,
  error,
  isolationOk,
  hasFiles,
  onRetry,
}) {
  if (!hasFiles) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
        Generate an app to see a preview.
      </div>
    );
  }
  if (!isolationOk) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-md text-center">
          <AlertCircle className="mx-auto mb-3 text-yellow-400" size={28} />
          <h3 className="text-base font-semibold text-white mb-2">
            Preview unavailable in this environment
          </h3>
          <p className="text-sm text-gray-400 mb-4 leading-relaxed">
            WebContainers require cross-origin isolation (COOP/COEP headers).
            Your current environment doesn't have them enabled. Publish the app
            to a hosting environment with those headers to run the live preview.
          </p>
          <p className="text-xs text-gray-500">
            The generated code is fully functional — switch to the{" "}
            <strong>Code</strong> tab to inspect or download it.
          </p>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-md text-center">
          <AlertCircle className="mx-auto mb-3 text-red-400" size={28} />
          <p className="text-sm text-gray-400 mb-4">{error}</p>
          <button
            onClick={onRetry}
            className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
  if (!previewUrl) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <Loader2
            size={24}
            className="mx-auto mb-3 text-gray-500 animate-spin"
          />
          <p className="text-sm text-gray-400">
            {status === "installing"
              ? "Installing dependencies..."
              : status === "running"
                ? "Starting dev server..."
                : status === "mounting"
                  ? "Mounting files..."
                  : status === "booting"
                    ? "Booting WebContainer..."
                    : "Preparing preview..."}
          </p>
        </div>
      </div>
    );
  }
  return (
    <iframe
      src={previewUrl}
      title="Preview"
      className="flex-1 w-full h-full bg-white"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
    />
  );
}
