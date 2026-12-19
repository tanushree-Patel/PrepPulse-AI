import { useState, useEffect, useRef } from 'react';
import { getResumeHtmlApi, saveResumeHtmlApi, compileCustomPdfApi } from '../services/interview.api';
import { fitResumeToA4 } from '../utils/fitResumeToA4';

// Auto-formats and indents minified HTML for clean readability in the editor
const formatHtml = (html) => {
    if (!html) return '';
    let formatted = '';
    let indent = 0;
    const tab = '  '; // 2 spaces indentation

    // Separate tags onto newlines while preserving inner text
    const clean = html
        .replace(/>\s*</g, '>\n<')
        .replace(/<style[\s\S]*?<\/style>/gi, (match) => `\n${match}\n`);

    const lines = clean.split('\n');

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();
        if (!line) continue;

        // Decrease indent for closing tags
        if (line.match(/^<\/\w/) || line.match(/^<\/html>/) || line.match(/^<\/body>/) || line.match(/^<\/section>/) || line.match(/^<\/ul>/)) {
            indent = Math.max(0, indent - 1);
        }

        formatted += tab.repeat(indent) + line + '\n';

        // Increase indent for opening tags (excluding void/self-closing elements)
        const isOpeningTag = line.match(/^<(\w+)(?![^>]*\/>)[^>]*>/) && 
                            !line.match(/^<!/) && 
                            !line.match(/<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)/i);
        const hasClosingTagOnSameLine = line.match(/<\/\w+>$/);

        if (isOpeningTag && !hasClosingTagOnSameLine) {
            indent++;
        }
    }

    return formatted.trim();
};

export const ResumeEditorModal = ({ interviewId, onClose, onLoadError }) => {
    const [html, setHtml] = useState('');
    const [fittedHtml, setFittedHtml] = useState('');
    const [initialLoading, setInitialLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [compiling, setCompiling] = useState(false);
    const [saveStatus, setSaveStatus] = useState('');
    const [viewMode, setViewMode] = useState('split'); // 'split' or 'preview'
    const skipNextDebounceRef = useRef(false);
    const previewIframeRef = useRef(null);
    const lastPreviewWidthRef = useRef(0);

    useEffect(() => {
        let isMounted = true;
        const loadResumeHtml = async () => {
            try {
                setInitialLoading(true);
                const data = await getResumeHtmlApi(interviewId);
                const formatted = formatHtml(data.html || '');
                const fitted = await fitResumeToA4(formatted);
                if (isMounted) {
                    skipNextDebounceRef.current = true;
                    setHtml(formatted);
                    setFittedHtml(fitted);
                }
            } catch (err) {
                console.error("Failed to load resume HTML:", err);
                if (isMounted) {
                    if (onLoadError) onLoadError();
                    onClose();
                }
            } finally {
                if (isMounted) setInitialLoading(false);
            }
        };

        if (interviewId) {
            loadResumeHtml();
        }

        return () => { isMounted = false; };
    }, [interviewId]);

    useEffect(() => {
        if (initialLoading || !html) return;
        if (skipNextDebounceRef.current) {
            skipNextDebounceRef.current = false;
            return;
        }
        let cancelled = false;
        const timer = setTimeout(async () => {
            const widthPx = previewIframeRef.current?.clientWidth || 0;
            const fitted = await fitResumeToA4(html, { widthPx });
            if (!cancelled) {
                setFittedHtml(fitted);
            }
        }, 300);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [html, initialLoading]);

    useEffect(() => {
        const iframeEl = previewIframeRef.current;
        if (!iframeEl || initialLoading || !html || typeof ResizeObserver === 'undefined') return;

        let cancelled = false;
        const observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            const nextWidth = Math.round(entry?.contentRect?.width || iframeEl.clientWidth || 0);
            if (!nextWidth || nextWidth === lastPreviewWidthRef.current) return;
            lastPreviewWidthRef.current = nextWidth;
            fitResumeToA4(html, { widthPx: nextWidth }).then((fitted) => {
                if (!cancelled) {
                    setFittedHtml(fitted);
                }
            });
        });

        observer.observe(iframeEl);
        return () => {
            cancelled = true;
            observer.disconnect();
        };
    }, [html, initialLoading]);

    const handleSave = async () => {
        try {
            setSaving(true);
            setSaveStatus('');
            await saveResumeHtmlApi(interviewId, html);
            setSaveStatus('Draft saved!');
            setTimeout(() => setSaveStatus(''), 3000);
        } catch (err) {
            console.error("Save failed:", err);
            alert("Failed to save changes.");
        } finally {
            setSaving(false);
        }
    };

    const handleDownloadPdf = async () => {
        try {
            setCompiling(true);
            const blob = await compileCustomPdfApi(html);
            const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `tailored_resume_${interviewId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Compilation failed:", err);
            alert("Failed to compile PDF. Please check your HTML syntax.");
        } finally {
            setCompiling(false);
        }
    };

    return (
        <div className="resume-editor-backdrop" onClick={onClose}>
            <div className="resume-editor-modal" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="resume-editor-header">
                    <div className="editor-title-group">
                        <h3>ATS Resume Live Editor & Preview</h3>
                        <span className="editor-subtitle">Human-in-the-Loop review: Tweak metrics & text before compiling to PDF</span>
                    </div>

                    <div className="editor-actions">
                        <div className="view-toggle-group">
                            <button 
                                className={`view-btn ${viewMode === 'split' ? 'view-btn-active' : ''}`}
                                onClick={() => setViewMode('split')}
                            >
                                Split View
                            </button>
                            <button 
                                className={`view-btn ${viewMode === 'preview' ? 'view-btn-active' : ''}`}
                                onClick={() => setViewMode('preview')}
                            >
                                Preview Only
                            </button>
                        </div>

                        {saveStatus && <span className="save-status-badge">{saveStatus}</span>}

                        <button 
                            className="editor-btn save-btn"
                            onClick={handleSave}
                            disabled={saving || initialLoading}
                        >
                            {saving ? "Saving..." : "Save Draft"}
                        </button>

                        <button 
                            className="editor-btn compile-btn"
                            onClick={handleDownloadPdf}
                            disabled={compiling || initialLoading}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '6px' }}>
                                <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
                            </svg>
                            {compiling ? "Compiling PDF..." : "Compile & Download PDF"}
                        </button>

                        <button className="editor-close-btn" onClick={onClose} aria-label="Close modal">
                            ✕
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                {initialLoading ? (
                    <div className="editor-loading-screen">
                        <div className="editor-spinner" />
                        <p>AI is tailoring your single-page ATS resume draft...</p>
                        <span>Analyzing job requirements against your profile</span>
                    </div>
                ) : (
                    <div className={`resume-editor-body ${viewMode === 'preview' ? 'preview-only-mode' : ''}`}>
                        {viewMode === 'split' && (
                            <div className="editor-code-pane">
                                <div className="editor-pane-header">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <span>HTML / Content Editor</span>
                                        <button 
                                            type="button"
                                            onClick={() => setHtml(formatHtml(html))}
                                            style={{
                                                background: 'rgba(255, 255, 255, 0.08)',
                                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                                color: '#c28488',
                                                borderRadius: '4px',
                                                padding: '2px 8px',
                                                fontSize: '0.72rem',
                                                cursor: 'pointer',
                                                fontWeight: 600
                                            }}
                                            title="Indent and format HTML lines"
                                        >
                                            ✨ Format Code
                                        </button>
                                    </div>
                                    <span className="editor-hint">Edit bullet points, dates, or metrics</span>
                                </div>
                                <textarea
                                    className="resume-html-textarea"
                                    value={html}
                                    onChange={(e) => setHtml(e.target.value)}
                                    placeholder="Resume HTML content..."
                                    spellCheck={false}
                                />
                            </div>
                        )}

                        <div className="editor-preview-pane">
                            <div className="editor-pane-header">
                                <span>Live A4 Preview (Single Page)</span>
                                <span className="editor-zoom-hint">Puppeteer will render this exact layout</span>
                            </div>
                            <div className="iframe-wrapper">
                                <iframe
                                    ref={previewIframeRef}
                                    srcDoc={fittedHtml || html}
                                    title="ATS Resume Preview"
                                    className="resume-preview-iframe"
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
