const { GoogleGenAI } = require('@google/genai')
const { z } = require("zod")
const puppeteer = require('puppeteer')

const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
})


const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),
    atsBreakdown: z.object({
        overallScore: z.number().describe("Overall ATS compatibility percentage (0-100)"),
        hardSkillsScore: z.number().describe("Score evaluating technical & hard skills alignment (0-100)"),
        experienceScore: z.number().describe("Score evaluating experience relevance and depth (0-100)"),
        educationScore: z.number().describe("Score evaluating education and credentials alignment (0-100)"),
        matchedKeywords: z.array(z.string()).describe("List of exact or closely matched skills and keywords found in both resume and job description"),
        missingKeywords: z.array(z.string()).describe("List of critical skills or keywords present in job description but missing from candidate's profile"),
        summaryFeedback: z.string().describe("Concise 1-2 sentence executive assessment of ATS readiness")
    }).describe("Structured, multi-factor ATS compatibility breakdown"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum(["low", "medium", "high"]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),

})

async function generateInterviewReport({ resume, selfDescription, jobDescription, roadmapDays = 7, questionCount = 5 }) {
    const targetDays = parseInt(roadmapDays, 10) || 7
    const targetQuestions = parseInt(questionCount, 10) || 5

    const prompt = `Generate a comprehensive, high-quality interview preparation report for a candidate with the following details:
Resume: ${resume || "Not provided"}
Self Description: ${selfDescription || "Not provided"}
Job Description: ${jobDescription}

Specific Generation Requirements:
1. Preparation Plan: Generate a structured, realistic day-wise preparation plan for EXACTLY ${targetDays} days (starting from day 1 up to day ${targetDays}).
   - Each day must have a sequential 'day' number (1 through ${targetDays}), a specific 'focus' topic, and 2-4 actionable 'tasks'.
   - The curriculum should progressively build foundational skills, core interview concepts, advanced topics, hands-on practice, and mock interviews up to day ${targetDays}.
2. Technical Questions: Provide EXACTLY ${targetQuestions} high-yield technical interview questions tailored to this role and the candidate's background, with interviewer intention and an in-depth model answer.
3. Behavioral Questions: Provide EXACTLY ${targetQuestions} situational/behavioral interview questions (STAR method based), with interviewer intention and an exemplary model answer.
4. Skill Gaps: Identify key missing skills or gaps with their severity ("low", "medium", "high").
5. ATS Breakdown & Match Score: Objectively evaluate profile alignment (0-100).`

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: interviewReportSchema.toJSONSchema()
        }
    })
    console.log(response.text);
    const result = interviewReportSchema.parse(JSON.parse(response.text));

    return result;
}

const moreQuestionsSchema = z.object({
    questions: z.array(z.object({
        question: z.string().describe("The interview question"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question with key points and model response")
    })).describe("List of generated interview questions")
})

async function generateMoreQuestions({ type = 'technical', existingQuestions = [], jobDescription, resume, selfDescription, count = 5 }) {
    const targetCount = parseInt(count, 10) || 5
    const existingList = existingQuestions.map(q => q.question).slice(-25).join("\n- ")

    const prompt = `You are a senior technical interviewer. Generate ${targetCount} NEW, UNIQUE, and HIGH-YIELD ${type === 'behavioral' ? 'behavioral (STAR method)' : 'technical/system design'} interview questions for this job and candidate profile.

Job Description:
${jobDescription}

Candidate Profile:
Resume: ${resume || "N/A"}
Self Description: ${selfDescription || "N/A"}

Existing questions already asked (DO NOT REPEAT OR CLOSELY DUPLICATE ANY OF THESE):
- ${existingList || "None"}

Provide exactly ${targetCount} new, highly relevant, and deep questions along with the interviewer's intention and a comprehensive model answer.`

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: moreQuestionsSchema.toJSONSchema()
        }
    })

    const result = moreQuestionsSchema.parse(JSON.parse(response.text))
    return result.questions
}

const extendRoadmapSchema = z.object({
    additionalDays: z.array(z.object({
        day: z.number().describe("The continuing day number"),
        focus: z.string().describe("Main focus topic for this day"),
        tasks: z.array(z.string()).describe("Actionable preparation tasks for this day")
    })).describe("The continuation of the preparation plan")
})

async function extendRoadmapPlan({ currentDaysCount = 0, additionalDays = 7, existingPlan = [], jobDescription, resume, selfDescription }) {
    const startDay = (parseInt(currentDaysCount, 10) || existingPlan.length) + 1
    const daysToAdd = parseInt(additionalDays, 10) || 7
    const endDay = startDay + daysToAdd - 1

    const previousFocusSummary = existingPlan.map(d => `Day ${d.day}: ${d.focus}`).slice(-15).join("\n")

    const prompt = `You are an expert career mentor and technical interviewer.
The candidate already has a preparation schedule covering up to Day ${startDay - 1}.
Previous days covered:
${previousFocusSummary || "Initial preparatory curriculum"}

Job Description:
${jobDescription}

Candidate Profile:
${resume || selfDescription || "General Candidate"}

Requirements:
Extend the preparation plan by EXACTLY ${daysToAdd} days (from Day ${startDay} through Day ${endDay}).
- Do NOT repeat the exact topics of previous days.
- Advance into deeper problem-solving, advanced architecture/scenarios, timed mock interviews, behavioral synthesis, and final pre-interview review.
- Every day must have its sequential 'day' number (from ${startDay} to ${endDay}), a clear 'focus', and 2-4 concrete, actionable 'tasks'.`

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: extendRoadmapSchema.toJSONSchema()
        }
    })

    const result = extendRoadmapSchema.parse(JSON.parse(response.text))
    return result.additionalDays
}

async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    try {
        const page = await browser.newPage()
        await page.setContent(htmlContent, { waitUntil: "networkidle0" })

        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true
        })
        return pdfBuffer
    } finally {
        await browser.close()
    }
}

async function generateResumeHtml({ resume, selfDescription, jobDescription }) {
    const resumePdfSchema = z.object({
        html: z.string().describe("The HTML content of the resume which can be converted to PDF using any library like puppeteer")
    })

    const prompt = `
Generate a professional ATS-friendly resume for the following candidate.

Candidate Resume:
${resume}

Self Description:
${selfDescription}

Target Job Description:
${jobDescription}

Return ONLY a valid JSON object in the following format:
{
  "html": "<complete HTML document>"
}

Requirements:

- The value of "html" must be a complete HTML document that can be directly converted to PDF using Puppeteer.
- The HTML document MUST be cleanly formatted and indented with newlines between tags (<html>, <head>, <body>, <section>, <ul>, <li>, etc.) rather than a minified single line, so that it is easily readable and editable.
- The final PDF MUST fit on EXACTLY ONE A4 page.
- Never generate content that would overflow onto a second page.
- Dynamic Content Density:
  - Lay out the resume first using the candidate's own bullets, projects and wording at their natural length. Every fact must come from the candidate's resume or self description - never invent bullets, skills or achievements.
  - If that content already fills 85% or more of the single A4 page, do not expand anything: only adjust spacing slightly if it overflows, and step the font size down to 11px and then 10.5px, never below.
  - Only if the content ends above 85% of the page height, expand each bullet's wording to 18-25 words using the stack, the outcome and the mechanism the resume already implies, then increase h2 margin to 18px, li margin to 4px and line-height to 1.5 progressively until the page is 88-92% full.
  - The page must always fit exactly one A4 sheet and must never overflow. The last section must not end before three-quarters of the page.
  - Never pad with empty space, never add filler sections such as objectives, hobbies or references, and never drop an entire section - if something must go, remove the least relevant bullet inside a section.
- Prioritize the most relevant skills, experience, education, and projects for the target job description.
- Limit professional summary to 2-3 sentences.
- Include at most:
  - 5 skills categories
  - 3 work experiences (or 3 projects if work experience is limited)
  - Education: Include all levels of education present in the candidate's profile (including College/University, Class XII / 12th grade / Intermediate, and Class X / 10th grade if present), especially since they are a student/fresh graduate.
  - Certifications/Achievements if relevant
- Preserve every section present in the Candidate Resume (including sections not listed above, such as Open Source Contributions). Never drop an entire section to fit the page.
- Layout & Section Rules:
  - Skills: Always list each skills category vertically (each category on its own line/row, e.g. "**Languages**: JavaScript, C++") rather than in horizontal columns or a single row. This ensures readability and a clean structure.
  - Bullets: Use standard vertical bullet lists (<ul> and <li>) for experiences, projects, and achievements. Keep as many bullets per project or experience as the candidate's own resume has, up to 5, and never drop a bullet that already exists in their resume. Do not invent new bullets that are not in it.
  - No Resume Fallback: If the candidate gave no resume, work from the Self Description: write 4-5 bullets per project where the description supports them, and never invent facts that are not in it.
- Do NOT include unnecessary explanations, objectives, hobbies, references, or filler content.
- The design should be clean, modern, and professional with minimal colors.
- Use readable fonts and compact spacing.
- The resume must look natural and human-written, not AI-generated.
- Optimize the resume for ATS parsing by using semantic HTML and clear section headings.
- The HTML should use CSS that is compact enough to ensure the resume remains on one A4 page.

- The generated HTML MUST include the following CSS inside the <head> section:

<style>
@page {
    size: A4;
    margin: 12mm 15mm;
}

html, body {
    width: 100%;
    margin: 0;
    padding: 0;
    font-family: Arial, sans-serif;
    font-size: 11.5px;
    line-height: 1.55;
    color: #333;
}

* {
    box-sizing: border-box;
}

body {
    padding: 0;
}

h1 {
    font-size: 20px;
    font-weight: 700;
    margin: 0 0 4px;
    color: #111;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

h2 {
    font-size: 12.5px;
    font-weight: 700;
    margin: 20px 0 8px;
    border-bottom: 1.5px solid #222;
    padding-bottom: 3px;
    color: #111;
    text-transform: uppercase;
    letter-spacing: 0.8px;
}

p {
    margin: 4px 0 5px;
}

ul {
    margin: 5px 0;
    padding-left: 18px;
}

li {
    margin: 5px 0;
}

section {
    margin-bottom: 14px;
}

a {
    color: #0056b3;
    text-decoration: none;
}

a:hover {
    text-decoration: underline;
}
</style>

- The resume MUST fit on exactly ONE A4 page. If the content would overflow one page, step down the base font size to 11px and then 10.5px, never below.
- Do not target a fixed word count. Fill 90-95% of the single A4 page and stay on exactly one page. For most candidates this lands between 550 and 750 words, but the page fill decides, not the word count.
- If all information cannot fit, remove the least relevant bullet points inside a section instead of dropping whole sections or reducing the font size below 10.5px.
- The finished content must extend to at least 90% of the A4 page height. If it does not, increase section margin-bottom and li margin by 2px and check the layout again, repeating until 90-95% is filled. Never return a page that is more than 15% empty at the bottom.

- Return ONLY the JSON object. Do not include markdown or any additional text.

`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: resumePdfSchema.toJSONSchema(),
        }
    })
    const jsonContent = resumePdfSchema.parse(JSON.parse(response.text))
    return jsonContent.html
}

async function compileHtmlToPdf(htmlContent) {
    return await generatePdfFromHtml(htmlContent)
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
    const html = await generateResumeHtml({ resume, selfDescription, jobDescription })
    return await compileHtmlToPdf(html)
}

module.exports = {
    generateInterviewReport,
    generateMoreQuestions,
    extendRoadmapPlan,
    generateResumePdf,
    generateResumeHtml,
    compileHtmlToPdf
}