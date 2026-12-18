const express=require('express')
const authMiddleware=require('../middlewares/auth.middleware')
const interviewController=require('../controllers/interview.controller')
const upload=require('../middlewares/file.middleware')
const { aiLimiter } = require('../middlewares/rateLimiter.middleware')

const interviewRouter=express.Router()

/**
 * @route POST /api/interview/
 * @description generate new interview report on the basis of user self
 description ,resume pdf and job description 
 * @access Private
 */
interviewRouter.post('/',authMiddleware.authUser,aiLimiter,upload.single('resume'),interviewController.generateInterviewReportController)

/**
 * @route GET/api/interview/report/:interviewId
 * @description get interview report by interviewId
 * @access Private
 */
interviewRouter.get('/report/:interviewId',authMiddleware.authUser,interviewController.getInterviewReportByIdController)

/**
 * @route DELETE /api/interview/report/:interviewReportId
 * @description delete interview report by interviewReportId
 * @access Private
 */
interviewRouter.delete('/report/:interviewReportId', authMiddleware.authUser, interviewController.deleteInterviewReportController)

/**
 * @route GET /api/interview/
 * @description get all interview rports of logged in user
 * @access Private
 */
interviewRouter.get('/',authMiddleware.authUser,interviewController.getAllInterviewReportsController)

/**
 * @route POST /api/interview/resume/pdf/:interviewReportId
 * @description  generate resume pdf on the basis of user self description, resume content and job Description
 * @access Private
 */
interviewRouter.post('/resume/pdf/:interviewReportId',authMiddleware.authUser,interviewController.generateResumePdfController)

/**
 * @route GET /api/interview/resume/html/:interviewReportId
 * @description Get or generate HTML of resume for live preview and editing
 * @access Private
 */
interviewRouter.get('/resume/html/:interviewReportId', authMiddleware.authUser, interviewController.getResumeHtmlController)

/**
 * @route PUT /api/interview/resume/html/:interviewReportId
 * @description Save user's edits to resume HTML
 * @access Private
 */
interviewRouter.put('/resume/html/:interviewReportId', authMiddleware.authUser, interviewController.saveResumeHtmlController)

/**
 * @route POST /api/interview/resume/compile-pdf
 * @description Compile custom/edited HTML to PDF with Puppeteer
 * @access Private
 */
interviewRouter.post('/resume/compile-pdf', authMiddleware.authUser, interviewController.compileCustomPdfController)

/**
 * @route POST /api/interview/report/:interviewId/add-questions
 * @description Generate and append additional technical or behavioral questions
 * @access Private
 */
interviewRouter.post('/report/:interviewId/add-questions', authMiddleware.authUser, aiLimiter, interviewController.addMoreQuestionsController)

/**
 * @route POST /api/interview/report/:interviewId/extend-roadmap
 * @description Extend preparation roadmap by additional days
 * @access Private
 */
interviewRouter.post('/report/:interviewId/extend-roadmap', authMiddleware.authUser, aiLimiter, interviewController.extendRoadmapController)

module.exports=interviewRouter