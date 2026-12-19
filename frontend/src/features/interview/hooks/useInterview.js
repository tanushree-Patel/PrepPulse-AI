import { useContext } from "react";
import { useParams } from "react-router";
import { getAllInterviewReports, generateInterviewreport, getInterviewReportById, getResumeHtmlApi, addMoreQuestionsApi, extendRoadmapApi, deleteInterviewReportApi } from "../services/interview.api";
import { InterviewContext } from "../interview.context";
import { fitResumeToA4 } from "../utils/fitResumeToA4";

export const useInterview = () => {
    const context = useContext(InterviewContext)
    const { interviewId } = useParams()
    const { loading, setloading, report, setreport, reports, setreports } = context

    const getReports = async () => {
        setloading(true)
        let response = null
        try {
            response = await getAllInterviewReports()
            setreports(response.interviewReports)
        }
        catch (err) {
            console.log(err)
        } finally {
            setloading(false)
        }

        return response.interviewReports
    }

    const generateReport = async ({ jobDescription, selfDescription, resumeFile, title, roadmapDays, questionCount }) => {
        setloading(true)
        let response = null
        try {
            response = await generateInterviewreport({ jobDescription, selfDescription, resumeFile, title, roadmapDays, questionCount })
            setreport(response.interviewReport)
        }
        catch (err) {
            console.log(err)

        } finally {
            setloading(false)
        }
        return response.interviewReport
    }

    const addMoreQuestions = async ({ type = 'technical', count = 5 }) => {
        const targetId = interviewId || report?._id
        if (!targetId) return null
        try {
            const response = await addMoreQuestionsApi({ interviewReportId: targetId, type, count })
            if (response.interviewReport) {
                setreport(response.interviewReport)
            }
            return response
        } catch (err) {
            console.error("Failed to add more questions:", err)
            throw err
        }
    }

    const extendRoadmap = async ({ additionalDays = 7 }) => {
        const targetId = interviewId || report?._id
        if (!targetId) return null
        try {
            const response = await extendRoadmapApi({ interviewReportId: targetId, additionalDays })
            if (response.interviewReport) {
                setreport(response.interviewReport)
            }
            return response
        } catch (err) {
            console.error("Failed to extend roadmap:", err)
            throw err
        }
    }

    const getReportById = async (interviewId) => {
        setloading(true)
        let response = null
        try {
            response = await getInterviewReportById(interviewId)
            setreport(response.interviewReport)
        } catch (err) {
            console.log(err)
        } finally {
            setloading(false)
        }
        return response.interviewReport
    }

    const printResumeHtml = async (html) => {
        const fittedHtml = await fitResumeToA4(html)
        const printStyle = '<style>@page { size: A4; margin: 0; }</style>'
        const printableHtml = fittedHtml.includes('</head>')
            ? fittedHtml.replace('</head>', `${printStyle}</head>`)
            : `${printStyle}${fittedHtml}`

        const existingFrame = document.getElementById('resume-print-iframe')
        if (existingFrame) existingFrame.remove()

        const iframe = document.createElement('iframe')
        iframe.id = 'resume-print-iframe'
        iframe.style.position = 'fixed'
        iframe.style.right = '0'
        iframe.style.bottom = '0'
        iframe.style.width = '0'
        iframe.style.height = '0'
        iframe.style.border = '0'
        iframe.style.visibility = 'hidden'
        document.body.appendChild(iframe)

        const doc = iframe.contentWindow.document
        doc.open()
        doc.write(printableHtml)
        doc.close()

        iframe.contentWindow.focus()
        iframe.contentWindow.print()
    }

    const fetchAndPrintResumePdf = async (interviewReportId) => {
        let html = report?._id === interviewReportId ? report?.generatedResumeHtml : null
        if (!html) {
            const response = await getResumeHtmlApi(interviewReportId)
            html = response?.html
        }
        if (!html) {
            throw new Error("Resume HTML not found")
        }
        await printResumeHtml(html)
    }

    const getResumePdf = async (interviewReportId) => {
        try {
            await fetchAndPrintResumePdf(interviewReportId)
        } catch (err) {
            console.error("Error generating resume PDF:", err)
        }
    }

    const viewResumePdf = async (interviewReportId) => {
        try {
            await fetchAndPrintResumePdf(interviewReportId)
        } catch (err) {
            console.error("Error viewing resume PDF:", err)
            throw err
        }
    }

    const deleteReport = async (interviewReportId) => {
        try {
            const response = await deleteInterviewReportApi(interviewReportId)
            setreports((prev) => prev.filter((item) => item._id !== interviewReportId))
            return response
        } catch (err) {
            console.error("Failed to delete interview report:", err)
            throw err
        }
    }

    return { loading, report, reports, getReports, generateReport, getReportById, getResumePdf, viewResumePdf, addMoreQuestions, extendRoadmap, deleteReport }
}