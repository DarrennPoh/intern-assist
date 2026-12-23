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
    `Return an object with these keys: role (string), company (string), mustHave (array of strings), niceToHave (array of strings), eligibility (array of strings: who can apply, such as course, year of study or graduation status), startDate (string or null). Split combined requirements so each item names one skill, for example "JavaScript and HTML" becomes "JavaScript" and "HTML". Keep alternatives such as "Python or Java" as one item. Use only what the post says.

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
    `Check EVERY item in mustHave and niceToHave against the resume. Return an object with these keys, all arrays of strings: ${matchKeys.join(", ")}. Each item must appear in exactly one list, worded as in the requirements.A skill counts if it appears anywhere in the resume, including the skills list or a project. Only count a skill as matched if the resume shows it.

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
    contents: `Write an internship application email for this role, under 150 words. Mention 2 or 3 matched skills, each backed by a project or experience in the resume. Do not claim any skill listed as missing. Do not invent experience, numbers or company facts.

Job:
${JSON.stringify(job)}

Match:
${JSON.stringify(match)}

Resume:
${resume}`,
  });
  return draft.text;
}