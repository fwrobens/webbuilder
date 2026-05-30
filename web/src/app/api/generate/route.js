// Generates / modifies a React + Vite app's file structure based on a user prompt.
// Returns structured JSON: { files: [{ path, content }], summary, thoughts }

const SYSTEM_PROMPT = `You are an expert React + Vite app generator. Your job is to produce a complete, self-contained, runnable React application based on the user's request.

STRICT REQUIREMENTS:
- Output a React 18 + Vite project (JavaScript, NOT TypeScript).
- Always include EXACTLY these base files (regenerate them every time, even when modifying existing apps):
  1. package.json (with "name", "private": true, "version": "0.0.0", "type": "module", scripts: { dev: "vite", build: "vite build", preview: "vite preview" }, dependencies: react ^18.3.1, react-dom ^18.3.1, devDependencies: @vitejs/plugin-react ^4.3.1, vite ^5.4.0)
  2. vite.config.js — minimal config importing @vitejs/plugin-react
  3. index.html — root html with <div id="root"></div> and <script type="module" src="/src/main.jsx"></script>
  4. src/main.jsx — ReactDOM.createRoot mounting <App />
  5. src/App.jsx — the main component, fully implementing the user's request
  6. src/index.css — styling (plain CSS, NO tailwind, NO external CSS frameworks)
- Use ONLY the dependencies listed above. Do NOT add any other npm packages.
- Do NOT use TypeScript. Do NOT use tailwind. Do NOT use any UI libraries.
- Make the app visually polished with inline styles or src/index.css.
- All files must have FULL contents — never use "// ..." placeholders or omit code.
- File paths must be relative (no leading slash). Examples: "package.json", "src/App.jsx".
- Keep total output reasonable: aim for under ~6 files unless the user explicitly needs more.

When modifying an existing app, you receive the current files. Return the COMPLETE updated file set (all 6 base files), incorporating the requested changes.

Respond ONLY with the JSON matching the provided schema. The "thoughts" field should be a short (1-2 sentence) description of what you're building. The "summary" field is a 1-sentence user-facing summary.`;

const FILE_SCHEMA = {
  name: "generated_app",
  schema: {
    type: "object",
    properties: {
      thoughts: { type: "string" },
      summary: { type: "string" },
      files: {
        type: "array",
        items: {
          type: "object",
          properties: {
            path: { type: "string" },
            content: { type: "string" },
          },
          required: ["path", "content"],
          additionalProperties: false,
        },
      },
    },
    required: ["thoughts", "summary", "files"],
    additionalProperties: false,
  },
  strict: true,
};

export async function POST(request) {
  try {
    const { prompt, existingFiles, history } = await request.json();

    if (!prompt) {
      return Response.json({ error: "prompt is required" }, { status: 400 });
    }

    const messages = [{ role: "system", content: SYSTEM_PROMPT }];

    if (Array.isArray(history)) {
      for (const m of history) {
        if (m.role && m.content) {
          messages.push({ role: m.role, content: m.content });
        }
      }
    }

    let userContent = prompt;
    if (Array.isArray(existingFiles) && existingFiles.length > 0) {
      const filesContext = existingFiles
        .map((f) => `--- FILE: ${f.path} ---\n${f.content}`)
        .join("\n\n");
      userContent = `Current project files:\n\n${filesContext}\n\nUser request: ${prompt}`;
    }

    messages.push({ role: "user", content: userContent });

    const aiResponse = await fetch(
      "https://api.create.xyz/integrations/chat-gpt/conversationgpt4",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages,
          json_schema: FILE_SCHEMA,
        }),
      },
    );

    if (!aiResponse.ok) {
      // Fallback to relative path
      const fallback = await fetch("/integrations/chat-gpt/conversationgpt4", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, json_schema: FILE_SCHEMA }),
      });
      if (!fallback.ok) {
        throw new Error(`AI service responded with ${aiResponse.status}`);
      }
      const data = await fallback.json();
      const parsed = JSON.parse(data.choices[0].message.content);
      return Response.json(parsed);
    }

    const data = await aiResponse.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("No content returned from AI");
    }
    const parsed = JSON.parse(content);

    return Response.json(parsed);
  } catch (error) {
    console.error("Generate error:", error);
    return Response.json(
      { error: error.message || "Failed to generate app" },
      { status: 500 },
    );
  }
}
