import { useMemo, useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  File as FileIcon,
  Folder,
} from "lucide-react";

function buildTreeFromFiles(files) {
  const root = { name: "", path: "", children: {}, isFile: false };
  for (const f of files) {
    const parts = f.path.split("/").filter(Boolean);
    let cursor = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLeaf = i === parts.length - 1;
      if (!cursor.children[part]) {
        cursor.children[part] = {
          name: part,
          path: parts.slice(0, i + 1).join("/"),
          children: {},
          isFile: isLeaf,
        };
      }
      cursor = cursor.children[part];
    }
  }
  return root;
}

function TreeNode({ node, depth, activePath, onSelect }) {
  const [open, setOpen] = useState(true);
  const entries = Object.values(node.children).sort((a, b) => {
    if (a.isFile !== b.isFile) return a.isFile ? 1 : -1;
    return a.name.localeCompare(b.name);
  });

  if (entries.length === 0) return null;

  return (
    <div>
      {entries.map((child) => {
        const isActive = activePath === child.path;
        if (child.isFile) {
          return (
            <button
              key={child.path}
              onClick={() => onSelect(child.path)}
              className={`w-full flex items-center gap-1.5 px-2 py-1 text-xs text-left rounded transition-colors ${
                isActive
                  ? "bg-blue-500/15 text-blue-300"
                  : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
              }`}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
            >
              <FileIcon size={12} className="shrink-0 opacity-70" />
              <span className="truncate">{child.name}</span>
            </button>
          );
        }
        return (
          <FolderNode
            key={child.path}
            node={child}
            depth={depth}
            activePath={activePath}
            onSelect={onSelect}
          />
        );
      })}
    </div>
  );
}

function FolderNode({ node, depth, activePath, onSelect }) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-1.5 px-2 py-1 text-xs text-gray-300 hover:bg-white/5 rounded transition-colors"
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
      >
        {open ? (
          <ChevronDown size={12} className="shrink-0 opacity-70" />
        ) : (
          <ChevronRight size={12} className="shrink-0 opacity-70" />
        )}
        <Folder size={12} className="shrink-0 opacity-70" />
        <span className="truncate font-medium">{node.name}</span>
      </button>
      {open && (
        <TreeNode
          node={node}
          depth={depth + 1}
          activePath={activePath}
          onSelect={onSelect}
        />
      )}
    </div>
  );
}

export default function FileTree({ files, activePath, onSelect }) {
  const tree = useMemo(() => buildTreeFromFiles(files || []), [files]);
  if (!files || files.length === 0) {
    return <div className="text-xs text-gray-500 px-3 py-4">No files yet.</div>;
  }
  return (
    <div className="py-2">
      <TreeNode
        node={tree}
        depth={0}
        activePath={activePath}
        onSelect={onSelect}
      />
    </div>
  );
}
