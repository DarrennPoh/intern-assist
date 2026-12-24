export async function sendMail(to, subject, text) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: "Intern Maxxing <onboarding@resend.dev>", to, subject, text }),
  });
  if (!res.ok) throw new Error(`Email failed: ${await res.text()}`);
}