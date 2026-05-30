export default function CodeViewer({ path, content }) {
  if (!path) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-gray-500">
        Select a file to view its code
      </div>
    );
  }
  const lines = (content || "").split("\n");
  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-white/10 px-4 py-2 text-xs text-gray-400 font-mono">
        {path}
      </div>
      <div className="flex-1 overflow-auto bg-[#0d0d0d]">
        <pre className="text-xs font-mono leading-5 p-0 m-0">
          {lines.map((line, i) => (
            <div key={i} className="flex">
              <span className="select-none text-gray-600 text-right pr-3 pl-3 w-12 shrink-0 border-r border-white/5">
                {i + 1}
              </span>
              <code className="text-gray-200 pl-4 pr-4 whitespace-pre">
                {line || " "}
              </code>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}
