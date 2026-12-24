# Intern-Maxxing

An AI internship application assistant. It compares your resume with job posts, shows what you meet and what you’re missing, and helps you apply.

## Features

- Sign up and log in (bcrypt password hashing, JWT in an httpOnly cookie)
- Password reset and username reminder by email
- Upload, rename, replace and delete multiple PDF resumes
- Add a job by pasting its description or a link
- Must-have and nice-to-have requirements marked as met or gap
- Company research agent that chooses which pages of a website to read
- Draft application emails, then copy them or open them in your email app
- Chat assistant to explain requirements, answer research questions and rewrite emails
- Track jobs as applied, accepted or rejected
- Daily limit on AI actions per user

## Tech stack

Next.js, React, Tailwind CSS, PostgreSQL (Supabase), Prisma 6, the Google Gemini API and Resend.

## How it works

1. The model extracts requirements from the job post as JSON.
2. A second call matches them against the chosen resume.
3. The research agent runs a loop: the model asks to read a page, the server fetches it, and the result goes back to the model, for up to 5 steps.
4. The email is written from the job, the matches, the resume and any research.
5. The chat assistant gets the selected job, its analysis, research, email and resume as context.

## Running locally

```bash
git clone https://github.com/DarrennPoh/intern-assist.git
cd intern-assist
npm install
```

Create a `.env` file:

```
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
DATABASE_URL=
JWT_SECRET=
RESEND_API_KEY=
APP_URL=http://localhost:3000
```

Then set up the database and start the app:

```bash
npx prisma migrate dev
npm run dev
```

Open http://localhost:3000/login to create an account.

## Limitations

- AI results can be wrong. Check requirements and emails before relying on them.
- Some job links and company websites can’t be read.
- Resume text is stored in the database and sent to Google’s Gemini API.
- Without a verified domain, Resend only emails the Resend account owner.
- Not yet ready for public deployment.

## Planned

- Sending application emails directly from the app
- Test cases to measure the accuracy of the AI’s results