import { useEffect, useState } from 'react'
import '../style/main.scss'
import { useInterview } from '../hooks/useInterview'
import { useParams, useNavigate } from 'react-router'
import LoadingScreen from '../../../components/LoadingScreen'
import { ResumeEditorModal } from '../components/ResumeEditorModal'

const NAV_ITEMS = [
    { id: 'technical', label: 'Technical Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>) },
    { id: 'behavioral', label: 'Behavioral Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>) },
    { id: 'roadmap', label: 'Road Map', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>) }
]

const QuestionCard = ({ item, index }) => {
    const [open, setopen] = useState(false)
    return (
        <div className="q-card">
            <div className="q-card-header" onClick={() => setopen(o => !o)}>
                <span className="q-card-index">Q{index + 1}</span>
                <p className="q-card-question">{item.question}</p>
                <span className={`q-card-chevron ${open ? 'q-card-chevron-open' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                </span>
            </div>

            {open && (
                <div className="q-card-body">
                    <div className="q-card-section">
                        <span className="q-card-tag q-card-tag-intention">Intention</span>
                        <p>{item.intention}</p>
                    </div>
                    <div className="q-card-section">
                        <span className="q-card-tag q-card-tag-answer">Model Answer</span>
                        <p>{item.answer}</p>
                    </div>
                </div>
            )}
        </div>
    )
}

const RoadMapday = ({ day }) => {
    return (
        <div className="roadmap-day">
            <div className="roadmap-day-header">
                <span className="roadmap-day-badge">day {day.day}</span>
                <h3 className="roadmap-day-focus">{day.focus}</h3>
            </div>

            <ul className="roadmap-day-tasks">
                {day.tasks.map((task, i) => (
                    <li key={i}>
                        <span className="roadmap-day-bullet" />
                        {task}
                    </li>
                ))}
            </ul>
        </div>
    )
}


const Interview = () => {
    const [activeNav, setactiveNav] = useState('technical')
    const { report, getReportById, loading, getResumePdf, addMoreQuestions, extendRoadmap } = useInterview()
    const { interviewId } = useParams()
    const [downloadOpen, setDownloadOpen] = useState(false)
    const [editorOpen, setEditorOpen] = useState(false)
    const [previewError, setPreviewError] = useState('')
    const [actionLoading, setActionLoading] = useState(null)
    const [actionError, setActionError] = useState(null)
    const navigate = useNavigate()

    const handleAddMoreQuestions = async (type) => {
        setActionLoading(type)
        setActionError(null)
        try {
            await addMoreQuestions({ type, count: 5 })
        } catch (err) {
            setActionError(err.response?.data?.message || err.message || "Failed to generate additional questions")
        } finally {
            setActionLoading(null)
        }
    }

    const handleExtendRoadmap = async (days) => {
        setActionLoading(`roadmap-${days}`)
        setActionError(null)
        try {
            await extendRoadmap({ additionalDays: days })
        } catch (err) {
            setActionError(err.response?.data?.message || err.message || "Failed to extend roadmap")
        } finally {
            setActionLoading(null)
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        }
    }, [interviewId])

    if (loading || !report) {
        return <LoadingScreen text="Loading your interview plan..." />
    }

    const scoreColor =
        report.matchScore >= 80 ? 'score-high' :
            report.matchScore >= 60 ? 'score-mid' : 'score-low'

    return (
        <div className='interview-page'>
            <div className='interview-layout'>

                {/*left nav */}
                <nav className='interview-nav'>
                    <div className='nav-content'>
                        <button className='back-home-btn' onClick={() => navigate('/')}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "0.2rem" }}><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                            Back to Home
                        </button>
                        <p className='interview-nav-label'>sections</p>
                        {NAV_ITEMS.map(item => (
                            <button
                                key={item.id}
                                className={`interview-nav-item ${activeNav === item.id ? 'interview-nav-item-active' : ''}`}
                                onClick={() => {
                                    setactiveNav(item.id)
                                }}
                            >
                                <span className='interview-nav-icon'>{item.icon}</span>
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <div className='download-dropdown-container'>
                        <p className='download-hint-text'>Tailored ATS Resume</p>
                        <button
                            onClick={() => {
                                setPreviewError('')
                                setEditorOpen(true)
                            }}
                            className='button primary-button resume-preview-btn'
                            style={{ marginBottom: '0.5rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.65rem 0.5rem' }}
                        >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 20h9"/>
                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                            </svg>
                            Preview &amp; Edit
                        </button>
                        {previewError && (
                            <p className='resume-preview-error'>{previewError}</p>
                        )}
                        <div className='download-btn-group'>
                            <button
                                onClick={() => {
                                    getResumePdf(interviewId)
                                }}
                                className='button secondary-button download-btn'
                                title="Quick compile without editing"
                            >
                                <svg height={"0.8rem"} style={{ marginRight: "0.4rem" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M10.6144 17.7956 11.492 15.7854C12.2731 13.9966 13.6789 12.5726 15.4325 11.7942L17.8482 10.7219C18.6162 10.381 18.6162 9.26368 17.8482 8.92277L15.5079 7.88394C13.7092 7.08552 12.2782 5.60881 11.5105 3.75894L10.6215 1.61673C10.2916.821765 9.19319.821767 8.8633 1.61673L7.97427 3.75892C7.20657 5.60881 5.77553 7.08552 3.97685 7.88394L1.63658 8.92277C.868537 9.26368.868536 10.381 1.63658 10.7219L4.0523 11.7942C5.80589 12.5726 7.21171 13.9966 7.99275 15.7854L8.8704 17.7956C9.20776 18.5682 10.277 18.5682 10.6144 17.7956ZM19.4014 22.6899 19.6482 22.1242C20.0882 21.1156 20.8807 20.3125 21.8695 19.8732L22.6299 19.5353C23.0412 19.3526 23.0412 18.7549 22.6299 18.5722L21.9121 18.2532C20.8978 17.8026 20.0911 16.9698 19.6586 15.9269L19.4052 15.3156C19.2285 14.8896 18.6395 14.8896 18.4628 15.3156L18.2094 15.9269C17.777 16.9698 16.9703 17.8026 15.956 18.2532L15.2381 18.5722C14.8269 18.7549 14.8269 19.3526 15.2381 19.5353L15.9985 19.8732C16.9874 20.3125 17.7798 21.1156 18.2198 22.1242L18.4667 22.6899C18.6473 23.104 19.2207 23.104 19.4014 22.6899Z"></path></svg>
                                Direct PDF
                            </button>
                            <button
                                onClick={() => {
                                    setDownloadOpen(prev => !prev)
                                }}
                                className={`download-arrow-btn ${downloadOpen ? 'download-arrow-btn-open' : ''}`}
                                aria-label="Toggle download options"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                            </button>
                        </div>
                        {downloadOpen && (
                            <button
                                onClick={() => {
                                    navigate('/downloads')
                                }}
                                className='download-option-btn'
                            >
                                See all downloads
                            </button>
                        )}
                    </div>
                </nav>

                <div className='interview-divider'></div>

                {/*Center Content */}
                <main className="interview-content">
                    {activeNav === 'technical' && (
                        <section>
                            <div className="content-header">
                                <h2>Technical Questions</h2>
                                <span className='content-header-count'>{report.technicalQuestions.length} questions</span>
                            </div>
                            <div className="q-list">
                                {report.technicalQuestions.map((que, idx) => (
                                    <QuestionCard key={idx} item={que} index={idx} />
                                ))}
                            </div>
                            <div className="section-actions-footer">
                                <button
                                    className="action-pill-btn"
                                    disabled={actionLoading !== null}
                                    onClick={() => handleAddMoreQuestions('technical')}
                                >
                                    {actionLoading === 'technical' ? (
                                        <>
                                            <span className="btn-spinner" /> Generating 5 More Questions...
                                        </>
                                    ) : (
                                        <>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                                            + Generate 5 More Technical Questions
                                        </>
                                    )}
                                </button>
                                {actionError && activeNav === 'technical' && (
                                    <p className="action-error-msg">{actionError}</p>
                                )}
                            </div>
                        </section>
                    )}

                    {activeNav === 'behavioral' && (
                        <section>
                            <div className="content-header">
                                <h2>Behavioral Questions</h2>
                                <span className="content-header-count">{report.behavioralQuestions.length} questions</span>
                            </div>
                            <div className="q-list">
                                {report.behavioralQuestions.map((que, idx) => (
                                    <QuestionCard key={idx} item={que} index={idx} />
                                ))}
                            </div>
                            <div className="section-actions-footer">
                                <button
                                    className="action-pill-btn"
                                    disabled={actionLoading !== null}
                                    onClick={() => handleAddMoreQuestions('behavioral')}
                                >
                                    {actionLoading === 'behavioral' ? (
                                        <>
                                            <span className="btn-spinner" /> Generating 5 More Questions...
                                        </>
                                    ) : (
                                        <>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                                            + Generate 5 More Behavioral Questions
                                        </>
                                    )}
                                </button>
                                {actionError && activeNav === 'behavioral' && (
                                    <p className="action-error-msg">{actionError}</p>
                                )}
                            </div>
                        </section>
                    )}

                    {activeNav === 'roadmap' && (
                        <section>
                            <div className="content-header">
                                <h2>Preparation RoadMap</h2>
                                <span className="content-header-count">
                                    {report.preparationPlan.length}-day plan
                                </span>
                            </div>
                            <div className="roadmap-list">
                                {report.preparationPlan.map((day) => (
                                    <RoadMapday key={day.day} day={day} />
                                ))}
                            </div>
                            <div className="roadmap-actions-footer">
                                <div className="extend-roadmap-banner">
                                    <div className="extend-banner-text">
                                        <h4>Extend Your Preparation Timeline</h4>
                                        <p>Add progressive, targeted study days to keep practicing continuously.</p>
                                    </div>
                                    <div className="extend-banner-buttons">
                                        <button
                                            className="action-pill-btn"
                                            disabled={actionLoading !== null}
                                            onClick={() => handleExtendRoadmap(7)}
                                        >
                                            {actionLoading === 'roadmap-7' ? (
                                                <><span className="btn-spinner" /> Adding +7 Days...</>
                                            ) : (
                                                '+ Extend +7 Days'
                                            )}
                                        </button>
                                        <button
                                            className="action-pill-btn action-pill-alt"
                                            disabled={actionLoading !== null}
                                            onClick={() => handleExtendRoadmap(14)}
                                        >
                                            {actionLoading === 'roadmap-14' ? (
                                                <><span className="btn-spinner" /> Adding +14 Days...</>
                                            ) : (
                                                '+ Extend +14 Days'
                                            )}
                                        </button>
                                    </div>
                                </div>
                                {actionError && activeNav === 'roadmap' && (
                                    <p className="action-error-msg">{actionError}</p>
                                )}
                            </div>
                        </section>
                    )}
                </main>

                <div className="interview-divider"></div>

                {/*Right sidebar */}
                <aside className='interview-sidebar'>

                    <div className="match-score">
                        <p className="match-score-label">ATS Match Score</p>
                        <div className={`match-score-ring ${scoreColor}`}>
                            <span className="match-score-value">{report.matchScore}</span>
                            <span className="match-score-pct">%</span>
                        </div>
                        <p className="match-score-sub">
                            {report.matchScore >= 80
                                ? 'Strong match for this role'
                                : report.matchScore >= 60
                                    ? 'Moderate match — targeted prep needed'
                                    : 'Low match — significant gaps found'}
                        </p>
                        {report.atsBreakdown?.summaryFeedback && (
                            <p className="ats-summary-feedback">{report.atsBreakdown.summaryFeedback}</p>
                        )}
                    </div>

                    {report.atsBreakdown && (
                        <>
                            <div className="sidebar-divider"></div>
                            <div className="ats-metrics">
                                <p className="sidebar-section-label">Alignment Breakdown</p>
                                
                                <div className="ats-metric-item">
                                    <div className="ats-metric-header">
                                        <span>Hard Skills</span>
                                        <span className="ats-metric-val">{report.atsBreakdown.hardSkillsScore}%</span>
                                    </div>
                                    <div className="ats-metric-track">
                                        <div 
                                            className="ats-metric-fill ats-fill-skills" 
                                            style={{ width: `${report.atsBreakdown.hardSkillsScore}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="ats-metric-item">
                                    <div className="ats-metric-header">
                                        <span>Experience</span>
                                        <span className="ats-metric-val">{report.atsBreakdown.experienceScore}%</span>
                                    </div>
                                    <div className="ats-metric-track">
                                        <div 
                                            className="ats-metric-fill ats-fill-exp" 
                                            style={{ width: `${report.atsBreakdown.experienceScore}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="ats-metric-item">
                                    <div className="ats-metric-header">
                                        <span>Education</span>
                                        <span className="ats-metric-val">{report.atsBreakdown.educationScore}%</span>
                                    </div>
                                    <div className="ats-metric-track">
                                        <div 
                                            className="ats-metric-fill ats-fill-edu" 
                                            style={{ width: `${report.atsBreakdown.educationScore}%` }}
                                        />
                                    </div>
                                </div>
                            </div>

                            {report.atsBreakdown.matchedKeywords?.length > 0 && (
                                <>
                                    <div className="sidebar-divider"></div>
                                    <div className="keywords-section">
                                        <p className="sidebar-section-label">Matched Keywords ({report.atsBreakdown.matchedKeywords.length})</p>
                                        <div className="keywords-list">
                                            {report.atsBreakdown.matchedKeywords.map((kw, i) => (
                                                <span key={i} className="kw-tag kw-tag-matched">
                                                    ✓ {kw}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {report.atsBreakdown.missingKeywords?.length > 0 && (
                                <>
                                    <div className="sidebar-divider"></div>
                                    <div className="keywords-section">
                                        <p className="sidebar-section-label">Missing Critical Keywords ({report.atsBreakdown.missingKeywords.length})</p>
                                        <div className="keywords-list">
                                            {report.atsBreakdown.missingKeywords.map((kw, i) => (
                                                <span key={i} className="kw-tag kw-tag-missing">
                                                    + {kw}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </>
                    )}

                    <div className="sidebar-divider"></div>

                    <div className="skill-gaps">
                        <p className="sidebar-section-label">Skill Gaps ({report.skillGaps.length})</p>
                        <div className="skill-gaps-list">
                            {report.skillGaps.map((gap, i) => (
                                <span key={i} className={`skill-tag skill-tag-${gap.severity}`}>
                                    {gap.skill}
                                </span>
                            ))}
                        </div>
                    </div>
                </aside>
            </div>

            {editorOpen && (
                <ResumeEditorModal 
                    interviewId={interviewId} 
                    onClose={() => setEditorOpen(false)}
                    onLoadError={() => setPreviewError("Couldn't generate the resume draft, try again")}
                />
            )}
        </div>
    )
}

export default Interview