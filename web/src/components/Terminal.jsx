import { useEffect, useRef } from "react";
import { Terminal as TerminalIcon, ChevronUp, ChevronDown } from "lucide-react";

export default function Terminal({ logs, open, onToggle }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="border-t border-white/10 bg-[#0a0a0a]">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-2 text-xs text-gray-400 hover:text-white transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <TerminalIcon size={12} />
          <span className="font-medium">Terminal</span>
          <span className="text-gray-600">·</span>
          <span className="text-gray-500">{logs.length} lines</span>
        </span>
        {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>
      {open && (
        <div
          ref={scrollRef}
          className="max-h-48 overflow-auto px-4 pb-3 font-mono text-[11px] text-gray-400 leading-relaxed"
        >
          {logs.length === 0 ? (
            <span className="text-gray-600">Waiting for output...</span>
          ) : (
            logs.map((line, i) => (
              <div key={i} className="whitespace-pre-wrap break-all">
                {line}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
