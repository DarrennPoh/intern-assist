import { randomBytes, createHash } from "node:crypto";
import { db } from "../../../../lib/db";
import { sendMail } from "../../../../lib/mail";

const MINUTES = 30;

export async function POST(request) {
  const email = String((await request.json()).email ?? "").trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email } });

  // At most one email a minute for each account
  const recent = user?.resetExpires > new Date(Date.now() + (MINUTES - 1) * 60000);

  if (user && !recent) {
    const token = randomBytes(32).toString("hex");
    await db.user.update({
      where: { id: user.id },
      data: {
        resetTokenHash: createHash("sha256").update(token).digest("hex"),
        resetExpires: new Date(Date.now() + MINUTES * 60000),
      },
    });
    try {
      await sendMail(
        email,
        "Reset your Intern Maxxing password",
        `Your username is ${user.username}.\n\nReset your password within ${MINUTES} minutes:\n${process.env.APP_URL}/reset-password?token=${token}\n\nIf you didn't ask for this, ignore this email.`
      );
    } catch (error) {
      console.error(error);
    }
  }

  // Same reply either way, so nobody can check which emails have accounts
  return Response.json({ message: "If that email has an account, we've sent a link." });
}