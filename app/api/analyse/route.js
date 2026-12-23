import { analyse } from "../../../lib/analyse";

export async function POST(request) {
  try {
    const { jobPost } = await request.json();

    if (typeof jobPost !== "string" || !jobPost.trim()) {
      return Response.json({ error: "Paste a job post first." }, { status: 400 });
    }

    return Response.json(await analyse(jobPost));
  } catch (error) {
    console.error(error);
    const message =
      error.status === 503
        ? "The model is busy. Wait a minute and try again."
        : "The analysis failed. Check the terminal for the error.";
    return Response.json({ error: message }, { status: 500 });
  }
}