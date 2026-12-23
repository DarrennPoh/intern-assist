import { db } from "../../../../lib/db";
import { getUserId } from "../../../../lib/auth";

export async function DELETE(request, { params }) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Log in first." }, { status: 401 });
  const { id } = await params;
  const { count } = await db.job.deleteMany({ where: { id, userId } });
  if (!count) return Response.json({ error: "Job not found." }, { status: 404 });
  return Response.json({ ok: true });
}

export async function PATCH(request, { params }) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Log in first." }, { status: 401 });
  const { id } = await params;
  const title = String((await request.json()).title ?? "").trim().slice(0, 100);
  if (!title) return Response.json({ error: "Enter a title." }, { status: 400 });
  const { count } = await db.job.updateMany({ where: { id, userId }, data: { title } });
  if (!count) return Response.json({ error: "Job not found." }, { status: 404 });
  return Response.json({ title });
}