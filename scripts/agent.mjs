import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});

// A description of the tool. The model only sees this, not your code.
const readPageTool = {
  name: "readPage",
  description: "Reads a web page and returns its text and the links on the same site.",
  parametersJsonSchema: {
    type: "object",
    properties: { url: { type: "string" } },
    required: ["url"],
  },
};

async function readPage({ url }) {
  try {
    if (!url.startsWith("https://")) return "Error: only https links are allowed.";

    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return `Error: the page returned ${res.status}.`;

    const html = await res.text();

    const links = [...html.matchAll(/<a\s[^>]*href="([^"#]+)"/gi)]
      .map((match) => new URL(match[1], url)) // makes /about/apps/ a full URL
      .filter((link) => link.origin === new URL(url).origin) // same site only
      .map((link) => link.href);
    const unique = [...new Set(links)].slice(0, 40);

    const text = html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ") // remove code and styles
      .replace(/<[^>]+>/g, " ") // remove tags
      .replace(/\s+/g, " "); // tidy spaces

    return `${text.slice(0, 8000)}\n\nLinks on this page:\n${unique.join("\n")}`;
  } catch (error) {
    return `Error: ${error.message}`;
  }
}

const question =
  "Start at https://www.python.org/about/. Find out what Python is used for, reading other pages on the site if you need to. Use only what you read.";

const contents = [{ role: "user", parts: [{ text: question }] }];
const maxSteps = 5;

for (let step = 1; step <= maxSteps; step++) {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents,
    config: {
      tools: [{ functionDeclarations: [readPageTool] }],
      // On the last step, block tool calls so it has to answer
      toolConfig: { functionCallingConfig: { mode: step === maxSteps ? "NONE" : "AUTO" } },
    },
  });

  // No tool request means this is the final answer
  if (!response.functionCalls) {
    console.log(response.text);
    break;
  }

  // Remember what the model asked for
  contents.push(response.candidates[0].content);

  // Run each tool and collect the results
  const parts = await Promise.all(
    response.functionCalls.map(async (call) => {
      console.log(`Step ${step}: ${call.name}`, call.args);
      const result = await readPage(call.args);
      return { functionResponse: { id: call.id, name: call.name, response: { result } } };
    })
  );

  contents.push({ role: "user", parts });
}