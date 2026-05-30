import sql from "@/app/api/utils/sql";

export async function GET(request, { params }) {
  try {
    const { id } = params;
    const [project] = await sql`
      SELECT id, name, prompt, created_at, updated_at
      FROM projects
      WHERE id = ${id}
    `;
    if (!project) {
      return Response.json({ error: "Project not found" }, { status: 404 });
    }
    const files = await sql`
      SELECT id, path, content, updated_at
      FROM project_files
      WHERE project_id = ${id}
      ORDER BY path ASC
    `;
    const messages = await sql`
      SELECT id, role, content, created_at
      FROM project_messages
      WHERE project_id = ${id}
      ORDER BY created_at ASC
    `;
    return Response.json({ project, files, messages });
  } catch (error) {
    console.error("Get project error:", error);
    return Response.json({ error: "Failed to load project" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = params;
    await sql`DELETE FROM projects WHERE id = ${id}`;
    return Response.json({ success: true });
  } catch (error) {
    console.error("Delete project error:", error);
    return Response.json(
      { error: "Failed to delete project" },
      { status: 500 },
    );
  }
}
