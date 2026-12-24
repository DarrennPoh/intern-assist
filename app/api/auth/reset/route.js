import { createHash } from "node:crypto";
import bcrypt from "bcrypt";
import { db } from "../../../../lib/db";

export async function POST(request) {
  const body = await request.json();
  const token = String(body.token ?? "");
  const password = String(body.password ?? "");
  if (password.length < 8 || password.length > 72) {
    return Response.json({ error: "Use 8 to 72 characters." }, { status: 400 });
  }

  // Matches only an unexpired token, and clears it so it works once
  const { count } = await db.user.updateMany({
    where: {
      resetTokenHash: createHash("sha256").update(token).digest("hex"),
      resetExpires: { gt: new Date() },
    },
    data: {
      passwordHash: await bcrypt.hash(password, 12),
      resetTokenHash: null,
      resetExpires: null,
    },
  });

  if (!count) return Response.json({ error: "This link is invalid or has expired." }, { status: 400 });
  return Response.json({ message: "Password changed. You can log in now." });
}