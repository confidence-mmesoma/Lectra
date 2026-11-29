# Lectra — setup

You already have Neon set up and `.env` filled in. After replacing the project files with this version, the database layout changed (no admin, lecturers own courses), so reset it once:

1. Delete the folder `prisma\migrations` if it exists.
2. Run:
```
npm install
npx prisma migrate reset --force
npx prisma migrate dev --name init
npm run dev
```
`migrate reset` wipes the Neon database, which is fine because it only held test data.
Use the direct (non-pooler) Neon address in both `DATABASE_URL` and `DIRECT_URL` while testing locally.

Open http://localhost:3000.

## Using it
- **Lecturer:** Create account > Courses > add a course > share its 6-character join code > Start a lecture. A QR code appears and refreshes every 30 s.
- **Student:** Create account (with matric number) > enter the join code on the dashboard > when attendance is open, tap Take attendance and scan.
- Optional demo accounts (password from `DEMO_PASSWORD`): `npm run seed` creates lecturer@lectra.test, student1..3@lectra.test and course join code DEMO42.
- Set `LECTURER_SIGNUP_CODE` in `.env` if you want lecturers to need a code to register.

## Phone testing
Camera and location only work on https. Deploy to Vercel: push to GitHub, import the repo, add `DATABASE_URL` and `DIRECT_URL` (for Vercel use Neon's pooled string for DATABASE_URL), deploy. The build applies migrations automatically, so commit the `prisma/migrations` folder.

## Not built yet
Password reset by email, email verification, charts, PDF export, disputes. Browser GPS can be spoofed; the QR plus location check makes remote sign-in harder but not impossible.
