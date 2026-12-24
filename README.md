# Intern Assist

A web app that compares your resume with job posts, shows what you meet and what you’re missing, and drafts an application email.

## Features

- Accounts with username and password (bcrypt hashing, JWT in an httpOnly cookie)
- Upload, rename, replace and delete multiple PDF resumes
- Add a job by pasting its description or a link
- Must-have and nice-to-have requirements marked as met or gap
- Company research agent that chooses which pages of a website to read
- Draft application email, generated on request
- Track which jobs you’ve applied to
- Daily limit of 20 AI actions per user

## Tech stack

Next.js, React, Tailwind CSS, PostgreSQL (Supabase), Prisma 6 and the Google Gemini API.

## How it works

1. The model extracts requirements from the job post as JSON.
2. A second call matches them against the chosen resume.
3. The research agent runs a loop: the model asks to read a page, the server fetches it, and the result goes back to the model, for up to 5 steps.
4. The email is written from the job, the matches, the resume and any research.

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
- Not yet ready for public deployment.

## Planned

- Password reset and username recovery by email
- Sending application emails from the app