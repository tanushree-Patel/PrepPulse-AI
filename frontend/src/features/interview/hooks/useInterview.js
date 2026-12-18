import { useContext } from "react";
import { useParams } from "react-router";
import { getAllInterviewReports, generateInterviewreport, getInterviewReportById, generateResumePdf, addMoreQuestionsApi, extendRoadmapApi, deleteInterviewReportApi } from "../services/interview.api";
import { InterviewContext } from "../interview.context";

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

    const getResumePdf = async (interviewReportId) => {
        setloading(true)
        try {
            const response = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([response], { type: 'application/pdf' }))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link)
            link.click()
        } catch (err) {
            console.error("Error generating resume PDF:", err)
        } finally {
            setloading(false)
        }
    }

    const viewResumePdf = async (interviewReportId) => {
        setloading(true)
        try {
            const response = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([response], { type: 'application/pdf' }))
            window.open(url, '_blank')
        } catch (err) {
            console.error("Error viewing resume PDF:", err)
        } finally {
            setloading(false)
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