import sql from "@/app/api/utils/sql";

export async function POST(request, { params }) {
  try {
    const { id } = params;
    const { role, content } = await request.json();
    if (!role || !content) {
      return Response.json(
        { error: "role and content required" },
        { status: 400 },
      );
    }
    const [message] = await sql`
      INSERT INTO project_messages (project_id, role, content)
      VALUES (${id}, ${role}, ${content})
      RETURNING id, role, content, created_at
    `;
    return Response.json({ message });
  } catch (error) {
    console.error("Create message error:", error);
    return Response.json({ error: "Failed to save message" }, { status: 500 });
  }
}
