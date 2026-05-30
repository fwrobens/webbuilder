import sql from "@/app/api/utils/sql";

// Bulk replace files for a project
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const { files } = await request.json();
    if (!Array.isArray(files)) {
      return Response.json(
        { error: "files must be an array" },
        { status: 400 },
      );
    }

    // Delete existing files and insert new set
    await sql`DELETE FROM project_files WHERE project_id = ${id}`;

    if (files.length > 0) {
      // Insert one by one to keep it simple and avoid huge param arrays
      for (const f of files) {
        if (!f.path || typeof f.content !== "string") continue;
        await sql`
          INSERT INTO project_files (project_id, path, content)
          VALUES (${id}, ${f.path}, ${f.content})
        `;
      }
    }

    await sql`UPDATE projects SET updated_at = NOW() WHERE id = ${id}`;

    return Response.json({ success: true, count: files.length });
  } catch (error) {
    console.error("Save files error:", error);
    return Response.json({ error: "Failed to save files" }, { status: 500 });
  }
}
