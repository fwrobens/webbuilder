import { useEffect, useState } from "react";
import { Zap, ArrowLeft, Plus, Loader2, FolderOpen } from "lucide-react";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/projects");
        if (!res.ok) throw new Error(`Failed (${res.status})`);
        const data = await res.json();
        if (!cancelled) setProjects(data.projects || []);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const gradients = [
    "from-blue-500 to-purple-600",
    "from-pink-500 to-orange-500",
    "from-green-500 to-teal-500",
    "from-yellow-500 to-red-500",
    "from-indigo-500 to-blue-500",
    "from-purple-500 to-pink-500",
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-inter">
      <nav className="flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="w-7 h-7 rounded-md hover:bg-white/5 inline-flex items-center justify-center text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
          </a>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Zap size={14} className="text-white" strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-base tracking-tight">
              My Projects
            </span>
          </div>
        </div>
        <a
          href="/"
          className="bg-blue-600 hover:bg-blue-500 text-white rounded-full px-3 py-1.5 text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <Plus size={14} />
          New project
        </a>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-gray-500" size={24} />
          </div>
        )}
        {error && (
          <div className="text-center py-20 text-sm text-red-400">{error}</div>
        )}
        {!loading && !error && projects.length === 0 && (
          <div className="text-center py-20">
            <FolderOpen size={32} className="mx-auto mb-3 text-gray-600" />
            <p className="text-sm text-gray-400 mb-4">No projects yet.</p>
            <a
              href="/"
              className="bg-blue-600 hover:bg-blue-500 text-white rounded-lg px-4 py-2 text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus size={14} />
              Build your first app
            </a>
          </div>
        )}

        {!loading && !error && projects.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p, i) => {
              const grad = gradients[i % gradients.length];
              const date = new Date(p.updated_at).toLocaleDateString(
                undefined,
                {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                },
              );
              return (
                <a
                  key={p.id}
                  href={`/builder/${p.id}`}
                  className="group bg-white/[0.02] border border-white/10 rounded-xl overflow-hidden hover:border-white/20 transition-colors block"
                >
                  <div
                    className={`h-32 bg-gradient-to-br ${grad} relative overflow-hidden`}
                  >
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22><path d=%22M0 0h40v40H0z%22 fill=%22none%22/><path d=%22M0 39.5h40M39.5 0v40%22 stroke=%22rgba(255,255,255,0.08)%22/></svg>')] opacity-50" />
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-sm text-white truncate mb-1">
                      {p.name}
                    </h3>
                    <p className="text-xs text-gray-500 line-clamp-2 mb-3 min-h-[2rem]">
                      {p.prompt}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-600 font-medium uppercase tracking-wider">
                        {date}
                      </span>
                      <span className="bg-white/5 border border-white/10 rounded-full px-2 py-0.5 text-[10px] text-gray-400">
                        #{p.id}
                      </span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
