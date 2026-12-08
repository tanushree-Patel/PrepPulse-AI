const mongoose=require('mongoose')

/**
 * - job description:String
 * - resume text:String
 * - Self description:String
 * 
 * -matchScore:Number
 * 
 * -Technical questions :
 *          [{
 *              question:"",
 *              intention:"",
 *              answer:"",
 *             }]
 * -Behavioral questions :
 *              [{
 *              question:"",
 *              intention:"",
 *              answer:"",
 *                  }]
 * -Skill gaps :[{
 *          skill:"",
 *          severity:{
 *         type:String,
 *          enum:["Low","medium","high"] 
 *  } 
 * }]
 * -preparation plan :[{
 *              day:Number,
 *              focus:String,// which topic you need to focus today 
 *              tasks:[String]  //task kya hai uss din ka
 * }]
 */

const technicalQuestionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [ true, "Technical question is required" ]
    },
    intention: {
        type: String,
        required: [ true, "Intention is required" ]
    },
    answer: {
        type: String,
        required: [ true, "Answer is required" ]
    }
}, {
    _id: false
})

const behavioralQuestionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: [ true, "Technical question is required" ]
    },
    intention: {
        type: String,
        required: [ true, "Intention is required" ]
    },
    answer: {
        type: String,
        required: [ true, "Answer is required" ]
    }
}, {
    _id: false
})

const skillGapSchema = new mongoose.Schema({
    skill: {
        type: String,
        required: [ true, "Skill is required" ]
    },
    severity: {
        type: String,
        enum: [ "low", "medium", "high" ],
        required: [ true, "Severity is required" ]
    }
}, {
    _id: false
})

const preparationPlanSchema = new mongoose.Schema({
    day: {
        type: Number,
        required: [ true, "Day is required" ]
    },
    focus: {
        type: String,
        required: [ true, "Focus is required" ]
    },
    tasks: [ {
        type: String,
        required: [ true, "Task is required" ]
    } ]
})

const atsBreakdownSchema = new mongoose.Schema({
    overallScore: { type: Number, default: 0 },
    hardSkillsScore: { type: Number, default: 0 },
    experienceScore: { type: Number, default: 0 },
    educationScore: { type: Number, default: 0 },
    matchedKeywords: [ { type: String } ],
    missingKeywords: [ { type: String } ],
    summaryFeedback: { type: String }
}, {
    _id: false
})

const interviewReportSchema = new mongoose.Schema({
    title: {
        type: String,
        default: "Untitled Position"
    },
    jobDescription: {
        type: String,
        required: [ true, "Job description is required" ]
    },
    resume: {
        type: String,
    },
    selfDescription: {
        type: String,
    },
    matchScore: {
        type: Number,
        min: 0,
        max: 100,
    },
    atsBreakdown: {
        type: atsBreakdownSchema,
        default: () => ({})
    },
    technicalQuestions: [ technicalQuestionSchema ],
    behavioralQuestions: [ behavioralQuestionSchema ],
    skillGaps: [ skillGapSchema ],
    preparationPlan: [ preparationPlanSchema ],
    generatedResumeHtml: {
        type: String,
        default: null
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users"
    }
}, {
    timestamps: true
})


const interviewReportModel = mongoose.model("InterviewReport", interviewReportSchema);

module.exports = interviewReportModel;  