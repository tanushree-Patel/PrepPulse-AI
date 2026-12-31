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
- **Deploy:** Vercel serves the React SPA and proxies `/api/*` to the backend; the backend runs as a Docker web service on Render; data in MongoDB Atlas; cache in Upstash Redis.

## Repo layout

- `backend/` Express API: routes, controllers, models, AI service, Redis client
- `frontend/` React app: pages, components, API client

## Run locally

You can also run Redis and the backend together with Docker Compose: `docker-compose up`. It starts Redis and the backend with `REDIS_URI=redis://redis:6379`.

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
# Leave unset locally; set in production so auth cookies use secure and sameSite=none
NODE_ENV=production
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

- Production goes through the Vercel rewrite in `frontend/vercel.json`: `/api/*` is proxied to `https://preppulse-api-us-2.onrender.com/api/*`, and everything else falls back to `index.html`. `VITE_API_URL` is only used locally.
- The backend runs on Render as a Docker web service (`backend/Dockerfile`, `node:22-bookworm-slim`). The image does not install Chrome. PDF downloads come from the browser's print dialog, not from the server.
- MongoDB Atlas for the database, Upstash for Redis.
- Auto deploy on push has not been reliable on this repo, so deploys go through Manual Deploy, Deploy latest commit.

## API

**Auth** (`/api/auth`)

- `POST /register`, `POST /login`, `POST /verify-email`, `POST /resend-otp`
- `GET /logout`, `GET /logout-all`, `GET /get-me`, `GET /refresh-token`
- `GET /google`, `GET /google/callback`

**Interview** (`/api/interview`)

- `POST /` creates a report (resume upload or self description, plus job description)
- `GET /` lists past reports
- `GET /report/:interviewId` returns one report
- `DELETE /report/:interviewReportId` deletes a report
- `GET /resume/html/:interviewReportId` returns the tailored resume HTML
- `PUT /resume/html/:interviewReportId` saves your edits
- `POST /resume/pdf/:interviewReportId` compiles the PDF
- `POST /report/:interviewId/add-questions` and `POST /report/:interviewId/extend-roadmap` add more content

## Known limits

- The Render free instance sleeps when idle, so the first request after idle is slow on the free tier.
- The Render instance has 512 MB of RAM. A heavy report can push it over and the service restarts.
- The access cookie expires after 15 minutes and the frontend does not renew it, so a long session ends with "Token not provided" until you sign in again.
- OTP emails often land in spam.
- The Google OAuth app is still in Testing mode, so Google sign-in works only for added test users, and the Gmail refresh token expires every 7 days.
- Generate 5 More can fail with a Gemini 503 when the model is busy. There is no retry yet.
