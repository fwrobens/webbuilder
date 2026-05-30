import { useEffect, useRef, useState, useCallback } from "react";

// Singleton WebContainer instance (only one allowed per page lifetime)
let containerPromise = null;
let WebContainerClass = null;

async function loadWebContainerClass() {
  if (WebContainerClass) return WebContainerClass;
  try {
    // Load from esm.sh since @webcontainer/api isn't in the allow-list
    const mod = await import(
      /* @vite-ignore */ "https://esm.sh/@webcontainer/api@1.5.1"
    );
    WebContainerClass = mod.WebContainer;
    return WebContainerClass;
  } catch (err) {
    console.error("Failed to load @webcontainer/api:", err);
    throw err;
  }
}

async function getContainer() {
  if (containerPromise) return containerPromise;
  containerPromise = (async () => {
    const WC = await loadWebContainerClass();
    return await WC.boot();
  })();
  return containerPromise;
}

// Convert flat file array [{ path, content }] into a WebContainer FileSystemTree
function buildTree(files) {
  const tree = {};
  for (const file of files) {
    const parts = file.path.split("/").filter(Boolean);
    let cursor = tree;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!cursor[part]) {
        cursor[part] = { directory: {} };
      }
      cursor = cursor[part].directory;
    }
    const fileName = parts[parts.length - 1];
    cursor[fileName] = {
      file: { contents: file.content },
    };
  }
  return tree;
}

export default function useWebContainer() {
  const [status, setStatus] = useState("idle"); // idle | booting | mounting | installing | running | ready | error
  const [previewUrl, setPreviewUrl] = useState(null);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState(null);
  const containerRef = useRef(null);
  const devProcessRef = useRef(null);

  const appendLog = useCallback((line) => {
    setLogs((prev) => [...prev.slice(-500), line]);
  }, []);

  const isolationOk =
    typeof window !== "undefined" && window.crossOriginIsolated === true;

  const runProject = useCallback(
    async (files) => {
      setError(null);
      setPreviewUrl(null);
      setLogs([]);

      if (!isolationOk) {
        const msg =
          "WebContainer requires cross-origin isolation (COOP/COEP headers). Your current preview environment doesn't have them enabled. Publish the app to test the live preview.";
        setError(msg);
        setStatus("error");
        return;
      }

      try {
        setStatus("booting");
        const container = await getContainer();
        containerRef.current = container;

        setStatus("mounting");
        appendLog("$ Mounting files...");
        await container.mount(buildTree(files));

        // Kill any prior dev server
        if (devProcessRef.current) {
          try {
            devProcessRef.current.kill();
          } catch {}
          devProcessRef.current = null;
        }

        setStatus("installing");
        appendLog("$ npm install");
        const install = await container.spawn("npm", ["install"]);
        install.output.pipeTo(
          new WritableStream({
            write(chunk) {
              appendLog(chunk);
            },
          }),
        );
        const installExit = await install.exit;
        if (installExit !== 0) {
          throw new Error(`npm install failed (exit ${installExit})`);
        }

        setStatus("running");
        appendLog("$ npm run dev");
        const dev = await container.spawn("npm", ["run", "dev"]);
        devProcessRef.current = dev;
        dev.output.pipeTo(
          new WritableStream({
            write(chunk) {
              appendLog(chunk);
            },
          }),
        );

        container.on("server-ready", (port, url) => {
          appendLog(`Server ready at ${url}`);
          setPreviewUrl(url);
          setStatus("ready");
        });
      } catch (err) {
        console.error(err);
        setError(err.message || String(err));
        setStatus("error");
        appendLog(`ERROR: ${err.message || err}`);
      }
    },
    [appendLog, isolationOk],
  );

  // Hot-update files without re-installing
  const updateFiles = useCallback(async (files) => {
    if (!containerRef.current) return;
    try {
      for (const file of files) {
        const dir = file.path.split("/").slice(0, -1).join("/");
        if (dir) {
          try {
            await containerRef.current.fs.mkdir(dir, { recursive: true });
          } catch {}
        }
        await containerRef.current.fs.writeFile(file.path, file.content);
      }
    } catch (err) {
      console.error("Failed to update files:", err);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (devProcessRef.current) {
        try {
          devProcessRef.current.kill();
        } catch {}
      }
    };
  }, []);

  return {
    status,
    previewUrl,
    logs,
    error,
    runProject,
    updateFiles,
    isolationOk,
  };
}
