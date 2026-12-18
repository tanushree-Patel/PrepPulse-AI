import { useEffect, useRef, useState } from 'react'
import '../style/home.scss'
import { useInterview } from '../hooks/useInterview'
import { useNavigate, Link } from 'react-router'

const Home = () => {

  const { loading, generateReport, reports, getReports, deleteReport } = useInterview()
  const [title, settitle] = useState("")
  const [jobDescription, setjobDescription] = useState("")
  const [selfDescription, setselfDescription] = useState("")
  const [roadmapDays, setRoadmapDays] = useState(7)
  const [questionCount, setQuestionCount] = useState(5)
  const [customDays, setCustomDays] = useState("")
  const [showCustomOptions, setShowCustomOptions] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [resumeFile, setResumeFile] = useState(null)
  const resumeInputRef = useRef()

  const navigate = useNavigate()

  useEffect(() => {
    getReports()
  }, [])

  const handleDeleteClick = (e, report) => {
    e.stopPropagation()
    setPendingDelete(report)
  }

  const handleConfirmDelete = async () => {
    if (!pendingDelete || isDeleting) return
    setIsDeleting(true)
    try {
      await deleteReport(pendingDelete._id)
      setPendingDelete(null)
    } catch (err) {
      console.error('Failed to delete report:', err)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleCancelDelete = () => {
    if (isDeleting) return
    setPendingDelete(null)
  }

  const handleResumeChange = (e) => {
    const file = e.target.files?.[0] || null
    setResumeFile(file)
  }

  const handleRemoveResume = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setResumeFile(null)
    if (resumeInputRef.current) {
      resumeInputRef.current.value = ''
    }
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const handleGenerateReport = async () => {
    if (!title.trim()) {
      alert("Please enter a Job Title / Plan Name.")
      return
    }
    if (!jobDescription.trim()) {
      alert("Please enter a Target Job Description.")
      return
    }
    const selectedResume = resumeFile || resumeInputRef.current?.files?.[0] || null
    if (!selectedResume && !selfDescription.trim()) {
      alert("Please upload a resume or provide a self-description.")
      return
    }
    const finalDays = customDays && !isNaN(customDays) ? parseInt(customDays, 10) : roadmapDays
    const data = await generateReport({ 
      jobDescription, 
      selfDescription, 
      resumeFile: selectedResume, 
      title,
      roadmapDays: finalDays || 7,
      questionCount: questionCount || 5
    })
    navigate(`/interview/${data._id}`)
  }

  return (
    <div className='home-page'>
      <header className='page-header'>
        <h1>Create Your Custom <span className='highlight'>Interview Plan</span></h1>
        <p>Let our AI analyze the job requirements and your unique profile to build a winning strategy.</p>
      </header>

      <div className='interview-card'>
        <div className='title-input-section'>
          <label htmlFor="jobTitle" className="section-label">
            Job Title / Plan Name
            <span className='badge badge-required'>Required</span>
          </label>
          <input
            type="text"
            id="jobTitle"
            value={title}
            onChange={(e) => settitle(e.target.value)}
            placeholder="e.g. Frontend Engineer at Google, Senior Java Developer..."
            className="title-input-field"
          />
        </div>
        <div className='interview-card-body'>

          { /*Job description */}
          <div className="panel panel-left">
            <div className="panel-header">
              <span className='panel-icon'>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>
              </span>
              <h2>Target job Description</h2>
              <span className='badge badge-required'>Required</span>
            </div>

            <textarea className='panel-textarea'
              value={jobDescription}
              onChange={(e) => {
                setjobDescription(e.target.value)
              }}
              placeholder={`Paste the full job description here... \ne.g 'Senior Frontend Engineer at Google requires proficiency in React, TypeScript and large-scale system design...'`}
              maxLength={5000}

            />
            <div className="char-counter">{jobDescription.length} / 5000 chars</div>
          </div>

          <div className="panel-divider" />

          {/*Right Side */}
          <div className="panel panel-right">
            <div className="panel-header">
              <span className='panel-icon'>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
              </span>
              <h2>Your Profile</h2>
            </div>

            {/*Upload Resume */}
            <div className="upload-section">
              <label className="section-label">
                Upload Resume
                <span className='badge badge-best'>Best Results</span>
              </label>
              <label htmlFor="resume" className={`dropzone ${resumeFile ? 'dropzone-selected' : ''}`}>
                <span className='dropzone-icon'>
                  <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></svg>
                </span>
                {resumeFile ? (
                  <>
                    <p className='dropzone-title'>{resumeFile.name}</p>
                    <p className='dropzone-subtitle'>{formatFileSize(resumeFile.size)} &bull; Click to change</p>
                    <button
                      type="button"
                      className="dropzone-remove-btn"
                      onClick={handleRemoveResume}
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <>
                    <p className='dropdzone-title'>Click to upload or drag &amp; drop </p>
                    <p className='dropzone-subtitle'>PDF (Max 5MB)</p>
                  </>
                )}
                <input ref={resumeInputRef} hidden type="file" id='resume' name='resume' accept='.pdf' onChange={handleResumeChange} />
              </label>
            </div>

            {/*OR divider */}
            <div className="or-divider"><span>OR</span></div>

            {/*Quick Self-description */}
            <div className="self-description">
              <label htmlFor="selfDescription" className='section-label'>Quick Self-Description</label>
              <textarea
                onChange={(e) => {
                  setselfDescription(e.target.value)
                }}
                name="selfDescription" id="selfDescription"
                className='panel-textarea panel-textarea-short'
                placeholder="Briefly describe your experience \, key skills, and years of experience if you don't have a resume handy..."
              />
            </div>

            {/*Info Box */}
            <div className="info-box">
              <span className="info-box-short">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" stroke="#1a1f27" strokeWidth="2" /><line x1="12" y1="16" x2="12.01" y2="16" stroke="#1a1f27" strokeWidth="2" /></svg>
              </span>
              <p>Either a <strong>Resume </strong>or a <strong>Self Description</strong> is required to generate a personalized plan.</p>
            </div>
          </div>
        </div>

        {/* Optional Customization Section */}
        <div className="custom-options-section">
          <button
            type="button"
            className="custom-options-toggle"
            onClick={() => setShowCustomOptions(prev => !prev)}
            aria-expanded={showCustomOptions}
          >
            <div className="custom-toggle-left">
              <span className="toggle-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              </span>
              <span className="toggle-label">Customize Plan Depth &amp; Duration</span>
              <span className="toggle-badge-optional">Optional</span>
            </div>
            <div className="custom-toggle-right">
              <span className="current-config-summary">
                {customDays ? `${customDays} Days` : `${roadmapDays} Days`} &bull; {questionCount} Qs
              </span>
              <span className={`toggle-chevron ${showCustomOptions ? 'open' : ''}`}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </div>
          </button>

          {showCustomOptions && (
            <div className="custom-options-drawer">
              {/* Duration picker */}
              <div className="custom-option-block">
                <div className="custom-option-header">
                  <span className="custom-option-title">Roadmap Preparation Timeline</span>
                  <span className="custom-option-subtitle">How many days do you have before the interview?</span>
                </div>
                <div className="chips-grid">
                  {[
                    { days: 7, label: '7 Days', tag: 'Crash Course' },
                    { days: 14, label: '14 Days', tag: 'Balanced' },
                    { days: 30, label: '30 Days', tag: 'In-Depth' },
                    { days: 60, label: '60 Days', tag: 'Mastery' },
                  ].map(opt => {
                    const isSelected = !customDays && roadmapDays === opt.days
                    return (
                      <button
                        type="button"
                        key={opt.days}
                        className={`chip-btn ${isSelected ? 'chip-btn-active' : ''}`}
                        onClick={() => {
                          setRoadmapDays(opt.days)
                          setCustomDays('')
                        }}
                      >
                        <span className="chip-btn-text">{opt.label}</span>
                        <span className="chip-btn-tag">{opt.tag}</span>
                      </button>
                    )
                  })}
                  <div className={`chip-custom-input ${customDays ? 'active' : ''}`}>
                    <input
                      type="number"
                      min="1"
                      max="90"
                      placeholder="Custom days (1-90)"
                      value={customDays}
                      onChange={(e) => {
                        const val = e.target.value
                        setCustomDays(val)
                        if (val && !isNaN(val)) {
                          setRoadmapDays(parseInt(val, 10))
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Question Count picker */}
              <div className="custom-option-block">
                <div className="custom-option-header">
                  <span className="custom-option-title">Questions per Category</span>
                  <span className="custom-option-subtitle">Number of technical &amp; behavioral questions to generate</span>
                </div>
                <div className="chips-grid">
                  {[
                    { count: 5, label: '5 Questions', tag: 'Quick Prep (Default)' },
                    { count: 10, label: '10 Questions', tag: 'Comprehensive' },
                    { count: 15, label: '15 Questions', tag: 'Extensive Drill' },
                  ].map(opt => {
                    const isSelected = questionCount === opt.count
                    return (
                      <button
                        type="button"
                        key={opt.count}
                        className={`chip-btn ${isSelected ? 'chip-btn-active' : ''}`}
                        onClick={() => setQuestionCount(opt.count)}
                      >
                        <span className="chip-btn-text">{opt.label}</span>
                        <span className="chip-btn-tag">{opt.tag}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/*Card Footer */}
        <div className="interview-card-footer">
          <span className="footer-info">
            AI-Powered Strategy Generation &bull; Approx 30s
          </span>
          <button
            onClick={handleGenerateReport}
            className="generate-btn">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" /></svg>
            Generate Interview Report

          </button>
        </div>
      </div>

      {/*Recent Reports Llist */}
      {loading ? (
        <section className="recent-reports">
          <h2>My Recent Interview Plan</h2>
          <div className="reports-loading">
            <div className="loading-spinner" aria-hidden="true" />
            <p className="loading-text">Loading your interview plan...</p>
          </div>
        </section>
      ) : (
        reports.length > 0 && (
          <section className="recent-reports">
            <h2>My Recent Interview Plan</h2>
            <ul className="reports-list">
              {reports.map(report => {
                const displayScore = report.atsBreakdown?.overallScore ?? report.matchScore
                return (
                  <li key={report._id} className="report-item"
                    onClick={() => navigate(`/interview/${report._id}`)}
                  >
                    <h3>{report.title || 'Untitled Position'}</h3>
                    <p className="report-meta">Generated on {new Date(report.createdAt).toLocaleDateString()}</p>
                    <div className="report-item-footer">
                      <p className={`match-score ${displayScore >= 80 ? 'score-high' : displayScore >= 60 ? 'score-mid' : 'score-low'}`}>
                        Match Score: {displayScore}%
                      </p>
                      <button
                        type="button"
                        className="delete-report-btn"
                        onClick={(e) => handleDeleteClick(e, report)}
                        aria-label={`Delete ${report.title || 'Untitled Position'}`}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      )}


      {pendingDelete && (
        <div
          className="delete-modal-overlay"
          onClick={handleCancelDelete}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="delete-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 id="delete-modal-title">Delete &ldquo;{pendingDelete.title || 'Untitled Position'}&rdquo;?</h3>
            <p>This action cannot be undone.</p>
            <div className="delete-modal-actions">
              <button
                type="button"
                className="cancel-modal-btn"
                onClick={handleCancelDelete}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="confirm-delete-btn"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="page-footer">

        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms of Service</Link>
        <Link to="/help">Help Center</Link>
      </footer>

    </div>
  )
}

export default Home
