import { extractText, getDocumentProxy } from "unpdf";

// Turns an uploaded PDF into plain text, or throws a readable error
export async function readResume(file) {
  if (!file || typeof file === "string" || file.type !== "application/pdf") {
    throw new Error("Choose a PDF file.");
  }
  if (file.size > 2 * 1024 * 1024) throw new Error("The PDF must be under 2 MB.");

  const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
  const { text } = await extractText(pdf, { mergePages: true });
  if (!text.trim()) throw new Error("No text found. Is this a scanned PDF?");
  return text;
}