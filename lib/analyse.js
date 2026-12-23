import { GoogleGenAI } from "@google/genai";
import { readFile } from "node:fs/promises";
import path from "node:path";

const model = process.env.GEMINI_MODEL;

export async function analyse(jobPost) {
  const ai = new GoogleGenAI({});
  const resume = await readFile(path.join(process.cwd(), "resume.txt"), "utf8");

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
    `Return an object with these keys: role (string), company (string), mustHave (array of strings), niceToHave (array of strings), eligibility (array of strings: who can apply, such as course, year of study or graduation status), startDate (string or null). Use only what the post says.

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
    `Check EVERY item in mustHave and niceToHave against the resume. Return an object with these keys, all arrays of strings: ${matchKeys.join(", ")}. Each item must appear in exactly one list, worded as in the requirements. Only count a skill as matched if the resume shows it.

Requirements:
${JSON.stringify(job)}

Resume:
${resume}`,
    matchKeys
  );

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

  return { job, match, email: draft.text };
}