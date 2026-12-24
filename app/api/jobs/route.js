import { db } from "../../../lib/db";
import { getUserId } from "../../../lib/auth";
import { analyse, readJobPage } from "../../../lib/analyse";
import { useQuota } from "../../../lib/limit";

const fail = (error, status) => Response.json({ error }, { status });

export async function GET() {
  const userId = await getUserId();
  if (!userId) return fail("Log in first.", 401);
  const jobs = await db.job.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
  return Response.json(jobs);
}

export async function POST(request) {
  const userId = await getUserId();
  if (!userId) return fail("Log in first.", 401);

  const body = await request.json();
  const title = String(body.title ?? "").trim();
  let description = String(body.description ?? "").trim();
  const link = String(body.link ?? "").trim();
  if (!description && !link) return fail("Add a link or paste the description.", 400);
  if (description.length > 15000) return fail("The description is too long.", 400);
  if (link && !/^https?:\/\//i.test(link)) return fail("The link must start with http:// or https://", 400);

  const resume = await db.resume.findFirst({ where: { id: String(body.resumeId ?? ""), userId } });
  if (!resume) return fail("Choose a resume.", 400);

  if (!(await useQuota(userId))) return fail("Daily limit reached. Try again tomorrow.", 429);

  try {
    if (!description) description = await readJobPage(link);
    if (!description) return fail("Couldn't read that link. Paste the description instead.", 400);

    const result = await analyse(description, resume.content);
    const job = await db.job.create({
      data: {
        userId,
        description,
        link: link || null,
        title: title || result.job.role || null,
        company: result.job.company || null,
        analysis: { ...result, resumeName: resume.name, resumeId: resume.id },
      },
    });
    return Response.json(job, { status: 201 });
  } catch (error) {
    console.error(error);
    return fail(error.status === 503 ? "The model is busy. Try again in a minute." : "The analysis failed. Check the terminal.", 500);
  }
}