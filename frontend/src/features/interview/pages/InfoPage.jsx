import { useNavigate } from 'react-router'
import '../style/infoPage.scss'

const PAGE_CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How PrepPulse AI handles your information.',
    items: [
      {
        heading: 'What We Collect',
        body: 'We collect your name, email address, uploaded resume text, target job description, and self description when you create an account or generate an interview plan.'
      },
      {
        heading: 'AI Processing',
        body: 'Your resume text, job description, and self description are sent to Google Gemini solely to generate your interview preparation report and tailored resume.'
      },
      {
        heading: 'Storage & Deletion',
        body: 'Your account details and generated reports are stored in MongoDB. When you delete a report from your dashboard, that report and its associated data are removed from the database.'
      }
    ]
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'Guidelines for using PrepPulse AI.',
    items: [
      {
        heading: 'Personal Preparation Only',
        body: 'PrepPulse AI is provided for your personal interview preparation and career planning.'
      },
      {
        heading: 'Review AI Output',
        body: 'AI-generated questions, scores, and resume content can be inaccurate or incomplete. Always review and verify all output before using it.'
      },
      {
        heading: 'Responsible Uploads',
        body: "Do not upload other people's resumes, personal details, or confidential data without their explicit permission."
      },
      {
        heading: 'As-Is Service',
        body: 'This service is provided as-is without warranties of any kind, and availability or results are not guaranteed.'
      }
    ]
  },
  help: {
    title: 'Help Center',
    subtitle: 'Quick answers to common questions.',
    items: [
      {
        heading: 'How do I generate a report?',
        body: 'On the Home page, enter a job title, paste the target job description, upload your PDF resume or write a short self description, and click "Generate My Interview Strategy".'
      },
      {
        heading: 'What does the ATS score mean?',
        body: 'The ATS Match Score estimates how closely your resume and profile align with the target job description so you can spot skill gaps before interviewing.'
      },
      {
        heading: 'How do I edit or download the tailored resume?',
        body: 'Open a report and click "Preview & Edit" to customize your resume HTML, or use "View PDF" / "Generate & Download" to save it as a PDF through your browser print dialog.'
      },
      {
        heading: 'How do I delete a report?',
        body: 'Under "My Recent Interview Plan" on the Home page, click the red "Delete" button on any report card and confirm in the dialog.'
      }
    ]
  }
}

const InfoPage = ({ page }) => {
  const navigate = useNavigate()
  const content = PAGE_CONTENT[page] || PAGE_CONTENT.help

  return (
    <div className='info-page'>
      <header className='info-header'>
        <button type='button' className='info-back-btn' onClick={() => navigate(-1)}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
          Back
        </button>
        <h1>{content.title}</h1>
        <p>{content.subtitle}</p>
      </header>

      <main className='info-card'>
        {content.items.map((item) => (
          <section key={item.heading} className='info-item'>
            <h2>{item.heading}</h2>
            <p>{item.body}</p>
          </section>
        ))}
      </main>
    </div>
  )
}

export default InfoPage
