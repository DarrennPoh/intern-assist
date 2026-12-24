import { db } from "../../../../../lib/db";
import { getUserId } from "../../../../../lib/auth";
import { draftEmail } from "../../../../../lib/analyse";
import { useQuota } from "../../../../../lib/limit";

export async function POST(request, { params }) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Log in first." }, { status: 401 });
  const { id } = await params;

  const job = await db.job.findFirst({ where: { id, userId } });
  if (!job?.analysis) return Response.json({ error: "Job not found." }, { status: 404 });

  const { resumeId, resumeName } = job.analysis;
  const resume = await db.resume.findFirst({
    where: resumeId ? { userId, id: resumeId } : { userId, name: resumeName },
  });
  if (!resume) return Response.json({ error: "That resume was deleted. Add the job again." }, { status: 400 });

  if (!(await useQuota(userId))) {
    return Response.json({ error: "Daily limit reached. Try again tomorrow." }, { status: 429 });
  }

  try {
    const email = await draftEmail(job.analysis, resume.content);
    const updated = await db.job.update({
      where: { id },
      data: { analysis: { ...job.analysis, email } },
    });
    return Response.json(updated);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Couldn't write the email. Try again in a minute." }, { status: 500 });
  }
}