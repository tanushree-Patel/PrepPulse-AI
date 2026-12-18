const crypto = require('crypto')
const pdfParse = require('pdf-parse')
const { generateInterviewReport, generateMoreQuestions, extendRoadmapPlan, generateResumePdf, generateResumeHtml, compileHtmlToPdf } = require('../services/ai.service')
const interviewReportModel = require('../models/interviewReport.model')
const { redisClient } = require('../config/redis')

/**
 * @description Controller to generate interview report based on user self description,resume and job description
 */
async function generateInterviewReportController(req, res) {
    try {
        const resumeContent = req.file ? await (new pdfParse.PDFParse({ data: req.file.buffer })).getText() : { text: "" }
        const { selfDescription, jobDescription, title, roadmapDays, questionCount } = req.body

        const parsedDays = roadmapDays ? Math.min(Math.max(parseInt(roadmapDays, 10) || 7, 1), 90) : 7
        const parsedQuestions = questionCount ? Math.min(Math.max(parseInt(questionCount, 10) || 5, 1), 30) : 5

        const normalizedResume = (resumeContent.text || "").trim()
        const normalizedJD = (jobDescription || "").trim()
        const normalizedSelf = (selfDescription || "").trim()

        // Generate deterministic SHA-256 hash of input parameters including days and questions
        const inputHash = crypto.createHash('sha256')
            .update(`${normalizedResume}:::${normalizedJD}:::${normalizedSelf}:::days:${parsedDays}:::q:${parsedQuestions}`)
            .digest('hex')
        const cacheKey = `cache:report:${inputHash}`

        let interviewReportByAi = null
        let fromCache = false

        // Check Redis cache first
        if (redisClient.isOpen) {
            try {
                const cachedReport = await redisClient.get(cacheKey)
                if (cachedReport) {
                    interviewReportByAi = JSON.parse(cachedReport)
                    fromCache = true;
                    console.log(`[Redis] Cache HIT for input hash: ${inputHash.substring(0, 8)}...`);
                }
            } catch (cacheErr) {
                console.error("[Redis] Cache read error:", cacheErr.message)
            }
        }

        // Cache miss: generate using AI and store in Redis
        if (!interviewReportByAi) {
            console.log(`[Redis] Cache MISS for input hash: ${inputHash.substring(0, 8)}... Generating via Gemini (${parsedDays} days, ${parsedQuestions} questions).`);
            interviewReportByAi = await generateInterviewReport({
                resume: resumeContent.text,
                selfDescription,
                jobDescription,
                roadmapDays: parsedDays,
                questionCount: parsedQuestions
            })

            const unifiedScore = interviewReportByAi.atsBreakdown?.overallScore ?? interviewReportByAi.matchScore
            if (interviewReportByAi.atsBreakdown) {
                interviewReportByAi.atsBreakdown.overallScore = unifiedScore
            }
            interviewReportByAi.matchScore = unifiedScore

            if (redisClient.isOpen) {
                try {
                    // Cache for 7 days (604800 seconds)
                    await redisClient.set(cacheKey, JSON.stringify(interviewReportByAi), { EX: 7 * 24 * 3600 })
                } catch (cacheErr) {
                    console.error("[Redis] Cache write error:", cacheErr.message)
                }
            }
        }

        const unifiedScore = interviewReportByAi.atsBreakdown?.overallScore ?? interviewReportByAi.matchScore
        if (interviewReportByAi.atsBreakdown) {
            interviewReportByAi.atsBreakdown.overallScore = unifiedScore
        }

        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            title: title || undefined,
            resume: resumeContent.text,
            selfDescription,
            jobDescription,

            matchScore: unifiedScore,
            atsBreakdown: interviewReportByAi.atsBreakdown,
            technicalQuestions: interviewReportByAi.technicalQuestions,
            behavioralQuestions: interviewReportByAi.behavioralQuestions,
            skillGaps: interviewReportByAi.skillGaps,
            preparationPlan: interviewReportByAi.preparationPlan

        })

        res.status(201).json({
            message: "Interview Report generated successfully",
            interviewReport,
            cached: fromCache
        })
    } catch (err) {
        console.error(err);

        res.status(500).json({
            message: err.message,
        });
    }

}

/**
 * @description Controller to get interview report by interviewId
 */
async function getInterviewReportByIdController(req, res) {
    const { interviewId } = req.params
    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found"
        })
    }
    res.status(200).json({
        message: "Interview  report fetched successfully",
        interviewReport
    })
}

/**
 * @description Controller to get all interview reports of logged in user
 */
async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel
        .find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .select('-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan')

    res.status(200).json({
        message: "Interview reports fetched successfully",
        interviewReports
    })
}

/**
 * @description Controller to generate resume PDF based on user self Description ,resume and job description
 */
async function generateResumePdfController(req, res) {
    try {
        const { interviewReportId } = req.params

        const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })

        if (!interviewReport) {
            return res.status(404).json({
                message: 'Interview report not found'
            })
        }

        // 🌟 Reuse saved draft (or user's edited version) if it already exists!
        let htmlToCompile = interviewReport.generatedResumeHtml

        // Only call Gemini if it has NEVER been generated before
        if (!htmlToCompile) {
            const { resume, jobDescription, selfDescription } = interviewReport
            htmlToCompile = await generateResumeHtml({ resume, jobDescription, selfDescription })
            interviewReport.generatedResumeHtml = htmlToCompile
            await interviewReport.save()
        }

        const pdfBuffer = await compileHtmlToPdf(htmlToCompile)

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
        })
        res.send(pdfBuffer)
    } catch (err) {
        console.error("Error in generateResumePdfController:", err)
        res.status(500).json({ message: err.message || "Failed to generate resume PDF" })
    }
}

/**
 * @description Controller to get or generate the ATS HTML for preview and editing
 */
async function getResumeHtmlController(req, res) {
    try {
        const { interviewReportId } = req.params
        const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })

        if (!interviewReport) {
            return res.status(404).json({ message: 'Interview report not found' })
        }

        if (interviewReport.generatedResumeHtml) {
            return res.status(200).json({
                message: 'Resume HTML retrieved from cache',
                html: interviewReport.generatedResumeHtml
            })
        }

        const { resume, jobDescription, selfDescription } = interviewReport
        const html = await generateResumeHtml({ resume, jobDescription, selfDescription })

        interviewReport.generatedResumeHtml = html
        await interviewReport.save()

        res.status(200).json({
            message: 'Resume HTML generated successfully',
            html
        })
    } catch (err) {
        console.error("Error generating resume HTML:", err)
        res.status(500).json({ message: err.message || "Failed to generate resume HTML" })
    }
}

/**
 * @description Controller to save user's custom edits to the resume HTML
 */
async function saveResumeHtmlController(req, res) {
    try {
        const { interviewReportId } = req.params
        const { html } = req.body

        if (!html) {
            return res.status(400).json({ message: "HTML content is required" })
        }

        const interviewReport = await interviewReportModel.findOneAndUpdate(
            { _id: interviewReportId, user: req.user.id },
            { generatedResumeHtml: html },
            { new: true }
        )

        if (!interviewReport) {
            return res.status(404).json({ message: "Interview report not found" })
        }

        res.status(200).json({
            message: "Resume HTML saved successfully",
            html: interviewReport.generatedResumeHtml
        })
    } catch (err) {
        console.error("Error saving resume HTML:", err)
        res.status(500).json({ message: err.message || "Failed to save resume HTML" })
    }
}

/**
 * @description Controller to compile any custom user-edited HTML into PDF buffer using Puppeteer
 */
async function compileCustomPdfController(req, res) {
    try {
        const { html } = req.body

        if (!html) {
            return res.status(400).json({ message: "HTML content is required to compile PDF" })
        }

        const pdfBuffer = await compileHtmlToPdf(html)

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename=custom_tailored_resume.pdf`
        })
        res.send(pdfBuffer)
    } catch (err) {
        console.error("Error compiling custom PDF:", err)
        res.status(500).json({ message: err.message || "Failed to compile custom PDF" })
    }
}

/**
 * @description Controller to generate and append additional technical or behavioral questions to an existing report
 */
async function addMoreQuestionsController(req, res) {
    try {
        const { interviewId } = req.params
        const { type = 'technical', count = 5 } = req.body

        const report = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })
        if (!report) {
            return res.status(404).json({ message: "Interview report not found" })
        }

        const existingQuestions = type === 'behavioral' ? report.behavioralQuestions : report.technicalQuestions
        const parsedCount = Math.min(Math.max(parseInt(count, 10) || 5, 1), 15)

        const newQuestions = await generateMoreQuestions({
            type,
            existingQuestions,
            jobDescription: report.jobDescription,
            resume: report.resume,
            selfDescription: report.selfDescription,
            count: parsedCount
        })

        if (type === 'behavioral') {
            report.behavioralQuestions.push(...newQuestions)
        } else {
            report.technicalQuestions.push(...newQuestions)
        }

        await report.save()

        res.status(200).json({
            message: `Added ${newQuestions.length} new ${type} questions successfully`,
            newQuestions,
            interviewReport: report
        })
    } catch (err) {
        console.error("Error in addMoreQuestionsController:", err)
        res.status(500).json({ message: err.message || "Failed to generate additional questions" })
    }
}

/**
 * @description Controller to extend roadmap by additional days
 */
async function extendRoadmapController(req, res) {
    try {
        const { interviewId } = req.params
        const { additionalDays = 7 } = req.body

        const report = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })
        if (!report) {
            return res.status(404).json({ message: "Interview report not found" })
        }

        const currentDaysCount = report.preparationPlan.length
        const daysToAdd = Math.min(Math.max(parseInt(additionalDays, 10) || 7, 1), 30)

        const newDays = await extendRoadmapPlan({
            currentDaysCount,
            additionalDays: daysToAdd,
            existingPlan: report.preparationPlan,
            jobDescription: report.jobDescription,
            resume: report.resume,
            selfDescription: report.selfDescription
        })

        report.preparationPlan.push(...newDays)
        await report.save()

        res.status(200).json({
            message: `Roadmap extended by ${newDays.length} days successfully`,
            newDays,
            interviewReport: report
        })
    } catch (err) {
        console.error("Error in extendRoadmapController:", err)
        res.status(500).json({ message: err.message || "Failed to extend roadmap" })
    }
}

/**
 * @description Controller to delete an interview report belonging to the logged-in user
 */
async function deleteInterviewReportController(req, res) {
    try {
        const { interviewReportId } = req.params
        const deletedReport = await interviewReportModel.findOneAndDelete({
            _id: interviewReportId,
            user: req.user.id
        })

        if (!deletedReport) {
            return res.status(404).json({
                message: "Interview report not found"
            })
        }

        res.status(200).json({
            message: "Interview report deleted successfully"
        })
    } catch (err) {
        console.error("Error in deleteInterviewReportController:", err)
        res.status(500).json({ message: err.message || "Failed to delete interview report" })
    }
}

module.exports = {
    generateInterviewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    generateResumePdfController,
    getResumeHtmlController,
    saveResumeHtmlController,
    compileCustomPdfController,
    addMoreQuestionsController,
    extendRoadmapController,
    deleteInterviewReportController
}