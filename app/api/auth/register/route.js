import bcrypt from "bcrypt";
import { db } from "../../../../lib/db";
import { startSession } from "../../../../lib/auth";

export async function POST(request) {
  const body = await request.json();
  const email = String(body.email ?? "").trim().toLowerCase();
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");

  if (!email.includes("@") || username.length < 3 || password.length < 8 || password.length > 72) {
    return Response.json(
      { error: "Enter a valid email, a username (3+ characters) and a password (8 to 72)." },
      { status: 400 }
    );
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await db.user.create({ data: { email, username, passwordHash } });
    await startSession(user.id);
    return Response.json({ username: user.username }, { status: 201 });
  } catch (error) {
    if (error.code === "P2002") {
      return Response.json({ error: "That email or username is taken." }, { status: 409 });
    }
    console.error(error);
    return Response.json({ error: "Sign up failed. Try again." }, { status: 500 });
  }
}