import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
    withCredentials: true
})

/**
 * @description Service to generate interview report based on user self description,resume,job and job description
 */
export const generateInterviewreport = async ({ jobDescription, selfDescription, resumeFile, title, roadmapDays, questionCount }) => {
    const formData = new FormData()
    formData.append('title', title)
    formData.append('jobDescription', jobDescription)
    formData.append('selfDescription', selfDescription)
    if (resumeFile) {
        formData.append('resume', resumeFile)
    }
    if (roadmapDays) {
        formData.append('roadmapDays', roadmapDays)
    }
    if (questionCount) {
        formData.append('questionCount', questionCount)
    }

    const response = await api.post('/api/interview', formData, {
        headers: {
            "Content-Type": 'multipart/form-data'
        }
    })
    return response.data
}

/**
 * @description Service to get interview report by interviewId
 */
export const getInterviewReportById = async (interviewId) => {
    const response = await api.get(`/api/interview/report/${interviewId}`)

    return response.data
}


/**
 * @description Service to get all interview reports of logged in user
 */
export const getAllInterviewReports = async () => {
    const response = await api.get('/api/interview/')

    return response.data
}


/**
 * @description Service to generate resume pdf based on user self descritpion,resume content and job description
 */
export const generateResumePdf = async ({ interviewReportId }) => {
    const response = await api.post(`/api/interview/resume/pdf/${interviewReportId}`, null, {
        responseType: 'blob'
    })

    return response.data
}

/**
 * @description Fetch or generate HTML for live resume preview & editing
 */
export const getResumeHtmlApi = async (interviewReportId) => {
    const response = await api.get(`/api/interview/resume/html/${interviewReportId}`)
    return response.data
}

/**
 * @description Save user edits to the resume HTML
 */
export const saveResumeHtmlApi = async (interviewReportId, html) => {
    const response = await api.put(`/api/interview/resume/html/${interviewReportId}`, { html })
    return response.data
}

/**
 * @description Compile custom/edited HTML to PDF via Puppeteer
 */
export const compileCustomPdfApi = async (html) => {
    const response = await api.post('/api/interview/resume/compile-pdf', { html }, {
        responseType: 'blob'
    })
    return response.data
}

/**
 * @description Add more technical or behavioral questions to an existing report
 */
export const addMoreQuestionsApi = async ({ interviewReportId, type = 'technical', count = 5 }) => {
    const response = await api.post(`/api/interview/report/${interviewReportId}/add-questions`, { type, count })
    return response.data
}

/**
 * @description Extend preparation roadmap by additional days
 */
export const extendRoadmapApi = async ({ interviewReportId, additionalDays = 7 }) => {
    const response = await api.post(`/api/interview/report/${interviewReportId}/extend-roadmap`, { additionalDays })
    return response.data
}

/**
 * @description Delete an interview report by interviewReportId
 */
export const deleteInterviewReportApi = async (interviewReportId) => {
    const response = await api.delete(`/api/interview/report/${interviewReportId}`)
    return response.data
}
