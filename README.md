# PrepPulse AI

An AI job-preparation platform. Upload a resume and paste a job description, and it returns an ATS score, skill gaps, mock interview questions and a day-wise prep roadmap, plus a tailored one-page resume you can edit and download as a PDF.

**Live:** https://prep-pulse-ai-eta.vercel.app

## Features

- Signup with email OTP verification, plus Google sign-in. Sessions use JWTs in HTTP-only cookies.
- **Interview report:** ATS match score with a breakdown, matched and missing keywords, technical and behavioural questions with the interviewer's intent and model answers, and a day-wise roadmap.
- **Generate 5 More** adds questions to any tab, and the roadmap can be extended.
- **Tailored resume:** Gemini rewrites your resume against the job description, you edit it in a live A4 preview, and Puppeteer compiles that exact layout to PDF.
- **Caching:** identical inputs return the same report instead of a new AI answer, and repeat requests are much faster.

## How the caching works

Gemini does not return identical output for identical input, so the same resume and job description could score differently on every run. To fix that, the report route hashes the inputs with SHA-256 (resume, job description, self description, days, question count) and uses that as a Redis key:

`cache:report:<sha256>`, TTL 7 days.

On a hit the stored report is returned and no AI call is made. On a miss the report is generated and stored. Measured on the deployed app, four identical repeats averaged 2.9 s against 10.5 s for a fresh generation, about 73% faster.

The tailored resume HTML is stored on the report document in MongoDB instead of Redis, because it is a per-report artefact the user can edit and it should survive a cache eviction.

## Tech stack

- **Frontend:** React, React Router, Vite, Sass
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose (Atlas in production)
- **Cache and rate limiting:** Redis (Upstash in production)
- **AI:** Google Gemini (`gemini-2.5-flash`)
- **PDF:** Puppeteer, rendering the same HTML shown in the preview

## Repo layout

- `backend/` Express API: routes, controllers, models, AI service, Redis client
- `frontend/` React app: pages, components, API client

## Run locally

**Backend**

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=3000
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_jwt_secret
REDIS_URI=your_redis_uri

GOOGLE_GENAI_API_KEY=your_gemini_api_key

GOOGLE_USER=your_email@gmail.com
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REFRESH_TOKEN=your_refresh_token

GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
FRONTEND_URL=http://localhost:5173
```

```bash
npm run dev
```

**Frontend**

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

```bash
npm run dev
```

Open http://localhost:5173.

## Deployment

- Frontend on Vercel, with `VITE_API_URL` pointing at the backend.
- Backend on Render, as a free web service. The build installs Puppeteer's Chrome so PDF generation works.
- MongoDB Atlas for the database, Upstash for Redis.
- Auto deploy on push has not been reliable on this repo, so deploys go through Manual Deploy, Deploy latest commit.

## API

**Auth** (`/api/auth`)

- `POST /register`, `POST /login`, `POST /verify-email`, `POST /resend-otp`
- `GET /logout`, `GET /get-me`, `GET /google`

**Interview** (`/api/interview`)

- `POST /` creates a report (resume upload or self description, plus job description)
- `GET /` lists past reports
- `GET /report/:interviewId` returns one report
- `GET /resume/html/:interviewReportId` returns the tailored resume HTML
- `PUT /resume/html/:interviewReportId` saves your edits
- `POST /resume/pdf/:interviewReportId` compiles the PDF
- `POST /add-questions` and `POST /extend-roadmap` add more content

## Known limits

- The Render free instance sleeps when idle, so the first request after a pause takes about 50 seconds.
- OTP emails often land in spam.
- The Google OAuth app is still in Testing mode, so Google sign-in works only for added test users, and the Gmail refresh token expires every 7 days.
- Generate 5 More can fail with a Gemini 503 when the model is busy. There is no retry yet.
