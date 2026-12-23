import bcrypt from "bcrypt";
import { db } from "../../../../lib/db";
import { startSession } from "../../../../lib/auth";

export async function POST(request) {
  const body = await request.json();
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");

  const user = await db.user.findUnique({ where: { username } });
  // Compare the typed password with the stored hash
  const ok = user && (await bcrypt.compare(password, user.passwordHash));

  if (!ok) {
    return Response.json({ error: "Wrong username or password." }, { status: 401 });
  }

  await startSession(user.id);
  return Response.json({ username: user.username });
}