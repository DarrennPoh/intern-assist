import { db } from "../../../../lib/db";
import { getUserId } from "../../../../lib/auth";
import { readResume } from "../../../../lib/read-resume";

// Rename (name) or replace (file)
export async function PATCH(request, { params }) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Log in first." }, { status: 401 });
  const { id } = await params;

  try {
    const form = await request.formData();
    const data = {};
    const name = String(form.get("name") ?? "").trim();
    if (name) data.name = name;
    if (form.get("file")) data.content = await readResume(form.get("file"));

    // userId in the filter stops users editing each other's resumes
    const { count } = await db.resume.updateMany({ where: { id, userId }, data });
    if (!count) return Response.json({ error: "Resume not found." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request, { params }) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Log in first." }, { status: 401 });
  const { id } = await params;

  const { count } = await db.resume.deleteMany({ where: { id, userId } });
  if (!count) return Response.json({ error: "Resume not found." }, { status: 404 });
  return Response.json({ ok: true });
}