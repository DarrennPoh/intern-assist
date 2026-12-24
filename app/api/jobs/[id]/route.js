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
  const body = await request.json();

  const data = {};
  if (typeof body.title === "string" && body.title.trim()) data.title = body.title.trim().slice(0, 100);
  if (typeof body.applied === "boolean") data.applied = body.applied;
  if (["accepted", "rejected", null].includes(body.outcome)) data.outcome = body.outcome;
  if (body.applied === false) data.outcome = null;
  if (!Object.keys(data).length) return Response.json({ error: "Nothing to update." }, { status: 400 });

  const { count } = await db.job.updateMany({ where: { id, userId }, data });
  if (!count) return Response.json({ error: "Job not found." }, { status: 404 });
  return Response.json(data);
}