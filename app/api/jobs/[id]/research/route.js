import { db } from "../../../../../lib/db";
import { getUserId } from "../../../../../lib/auth";
import { researchCompany } from "../../../../../lib/research";
import { useQuota } from "../../../../../lib/limit";

export async function POST(request, { params }) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "Log in first." }, { status: 401 });
  const { id } = await params;

  const job = await db.job.findFirst({ where: { id, userId } });
  if (!job) return Response.json({ error: "Job not found." }, { status: 404 });

  if (!(await useQuota(userId))) {
    return Response.json({ error: "Daily limit reached. Try again tomorrow." }, { status: 429 });
  }

  try {
    const { website } = await request.json();
    const research = await researchCompany(String(website));
    await db.job.update({ where: { id }, data: { analysis: { ...job.analysis, research } } });
    return Response.json(research);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Research failed. Check the website address and try again." }, { status: 500 });
  }
}