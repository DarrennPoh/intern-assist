import { GoogleGenAI } from "@google/genai";

const model = process.env.GEMINI_MODEL;

// Retries busy errors, then tries a backup model
async function generate(ai, params) {
  const models = [model, model, "gemini-3.1-flash-lite"];

  for (let i = 0; i < models.length; i++) {
    try {
      return await ai.models.generateContent({ ...params, model: models[i] });
    } catch (error) {
      if (error.status !== 503 || i === models.length - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

export async function analyse(jobPost, resume) {
  const ai = new GoogleGenAI({});

  async function askJSON(prompt, listKeys) {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    const data = JSON.parse(response.text);
    for (const key of listKeys) {
      if (!Array.isArray(data[key])) {
        throw new Error(`${key} is missing or not a list`);
      }
    }
    return data;
  }

  const job = await askJSON(
    `Return an object with these keys: role (string), company (string), mustHave (array of strings), niceToHave (array of strings), eligibility (array of strings: who can apply, such as course, year of study or graduation status), startDate (string or null).

Rules:
- Write each requirement as a complete phrase that makes sense on its own, such as "Has built and deployed a web application". Never a lone word like "deployed".
- Keep qualifiers about what the person must have done (built, deployed, led).
- Split lists of technologies into separate items, but keep alternatives like "Python or Java" together.
- Include every requirement in the post, and add none.

Job post:
${jobPost}`,
    ["mustHave", "niceToHave", "eligibility"]
  );

  const matchKeys = [
    "mustHaveMatched",
    "mustHaveMissing",
    "niceToHaveMatched",
    "niceToHaveMissing",
  ];

  const match = await askJSON(
    `Check EVERY item in mustHave and niceToHave against the resume. Return an object with these keys, all arrays of strings: ${matchKeys.join(", ")}. Each item must appear in exactly one list, worded as in the requirements.

Judge by meaning, not exact words. For example, a project described as live, hosted or running on a cloud platform shows deployment. Projects count as much as work experience. If the resume shows no evidence, mark it missing.

Requirements:
${JSON.stringify(job)}

Resume:
${resume}`,
    matchKeys
  );

  return { job, match };
}

// Tries to read a job post from a link. Returns null if it can't.
export async function readJobPage(link) {
  const ai = new GoogleGenAI({});
  const response = await ai.models.generateContent({
    model,
    contents: `Copy out the job title, company, responsibilities and requirements from ${link}. If the page is not a job post, reply only NOT_A_JOB.`,
    config: { tools: [{ urlContext: {} }] },
  });
  const pages = response.candidates?.[0]?.urlContextMetadata?.urlMetadata ?? [];
  const loaded = pages.some((p) => p.urlRetrievalStatus === "URL_RETRIEVAL_STATUS_SUCCESS");
  if (!loaded || !response.text || response.text.includes("NOT_A_JOB")) return null;
  return response.text;
}

export async function draftEmail({ job, match }, resume) {
  const ai = new GoogleGenAI({});
  const draft = await ai.models.generateContent({
    model,
    contents: `Write an internship application email, 150 to 200 words, in first person, as the student in the resume would write it.

Structure:
1. Introduction: name, what they study or are about to study, their current stage, and the role they're applying for.
2. Skills: the two or three from the resume that matter most for this job, such as a language, backend work or Next.js, each tied to where they used it.
3. Experience: if the resume has relevant work experience, describe it briefly. If not, describe one or two projects: what they built, the tools used and what they learnt.
4. Close: a simple request to chat, then their name.

Rules:
- Use only facts from the resume. For "what they learnt", mention only what the resume shows they did. Don't invent lessons, feelings or results.
- Use short sentences and everyday English. Contractions are fine.
- No phrases like "I am writing to express", "passionate", "leverage", "align" or "I hope this email finds you well".
- Don't claim anything marked missing.
- Do not write a greeting. Start with the introduction.
- End with "Best regards," and on the next line the applicant's first name and surname from the resume, such as "Darren Poh".
- Describe at most two projects, choosing the ones most relevant to this job. One or two sentences each.
- Never mention lacking work experience. Go straight to the projects.
- Write "I'm starting a BSc in ... at ... in ...", not "I am incoming to".

Job:
${JSON.stringify(job)}

Match:
${JSON.stringify(match)}

Resume:
${resume}`,
  });
  const greeting = job.company ? `Hi ${job.company} Hiring Team,` : "Hi Hiring Team,";
  return `${greeting}\n\n${draft.text.trim()}`;
}