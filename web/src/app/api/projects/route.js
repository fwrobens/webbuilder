import sql from "@/app/api/utils/sql";

export async function GET() {
  try {
    const projects = await sql`
      SELECT id, name, prompt, created_at, updated_at
      FROM projects
      ORDER BY updated_at DESC
    `;
    return Response.json({ projects });
  } catch (error) {
    console.error("List projects error:", error);
    return Response.json({ error: "Failed to list projects" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { name, prompt } = await request.json();
    if (!prompt) {
      return Response.json({ error: "prompt is required" }, { status: 400 });
    }
    const projectName = name || prompt.slice(0, 60);
    const [project] = await sql`
      INSERT INTO projects (name, prompt)
      VALUES (${projectName}, ${prompt})
      RETURNING id, name, prompt, created_at, updated_at
    `;
    return Response.json({ project });
  } catch (error) {
    console.error("Create project error:", error);
    return Response.json(
      { error: "Failed to create project" },
      { status: 500 },
    );
  }
}
