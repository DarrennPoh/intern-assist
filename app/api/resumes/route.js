import { db } from "../../../lib/db";
import { getUserId } from "../../../lib/auth";
import { readResume } from "../../../lib/read-resume";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Log in first." }, { status: 401 });

  const resumes = await db.resume.findMany({
    where: { userId },
    select: { id: true, name: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
  return Response.json(resumes);
}

export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Log in first." }, { status: 401 });

  try {
    const file = (await request.formData()).get("file");
    const content = await readResume(file);
    await db.resume.create({ data: { name: file.name, content, userId } });
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error.message }, { status: 400 });
  }
}