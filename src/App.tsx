import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ClassifyingLoader } from './components/ClassifyingLoader';
import { EntranceSplash } from './components/EntranceSplash';
import type { PredictionLog, PredictionResult } from './types';

const LearnMorePage = lazy(() =>
  import('./components/LearnMorePage').then((module) => ({ default: module.LearnMorePage }))
);

type AnalysisTab = 'distribution' | 'telemetry' | 'logs';
type ActivePage = 'classifier' | 'learn-more';

export function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsSectionRef = useRef<HTMLDivElement | null>(null);
  const progressRafRef = useRef<number | null>(null);
  const requestSeqRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [classificationProgress, setClassificationProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [activeTab, setActiveTab] = useState<AnalysisTab>('distribution');
  const [logs, setLogs] = useState<PredictionLog[]>([]);
  const [isSavingFeedback, setIsSavingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<ActivePage>(() =>
    typeof window !== 'undefined' && window.location.hash === '#learn-more'
      ? 'learn-more'
      : 'classifier'
  );

  useEffect(() => {
    void fetchLogs();
    return () => {
      if (progressRafRef.current !== null) {
        window.cancelAnimationFrame(progressRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    function handleHashChange() {
      setActivePage(window.location.hash === '#learn-more' ? 'learn-more' : 'classifier');
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function navigateTo(page: ActivePage) {
    setActivePage(page);
    const nextHash = page === 'learn-more' ? '#learn-more' : '';
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash || window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function fetchLogs() {
    try {
      const response = await fetch('/api/logs');
      if (!response.ok) return;
      const data = (await response.json()) as { logs: PredictionLog[] };
      setLogs(data.logs);
    } catch {
      // Keep current logs view unchanged if background fetch fails
    }
  }

  function handleSelectedFile(file: File | undefined) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setErrorMessage('Please upload a PNG or JPG image.');
      return;
    }

    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setErrorMessage('Could not read the selected image file.');
        return;
      }
      setPreviewUrl(dataUrl);
      void runPrediction(file.name, dataUrl);
    };
    reader.onerror = () => {
      setErrorMessage('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  }

  function clearProgressAnimation() {
    if (progressRafRef.current !== null) {
      window.cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = null;
    }
  }

  async function runPrediction(filename: string, imageDataUrl: string) {
    const seq = ++requestSeqRef.current;
    clearProgressAnimation();
    setIsAnalyzing(true);
    setClassificationProgress(4);
    setResult(null);
    setErrorMessage(null);
    setFeedbackError(null);

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 860px)').matches
    ) {
      window.requestAnimationFrame(() => {
        resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minDisplayMs = prefersReducedMotion ? 0 : 1450;
    const startedAt = performance.now();
    let lastShownPct = 4;

    const tick = (now: number) => {
      if (seq !== requestSeqRef.current) return;
      const elapsed = now - startedAt;
      const eased = 1 - Math.exp(-elapsed / 560);
      const nextPct = Math.min(92, Math.max(4, Math.round(eased * 96)));
      if (nextPct > lastShownPct) {
        lastShownPct = nextPct;
        setClassificationProgress(nextPct);
      }
      progressRafRef.current = window.requestAnimationFrame(tick);
    };
    progressRafRef.current = window.requestAnimationFrame(tick);

    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, imageDataUrl }),
      });
      const data = (await response.json()) as PredictionResult & { error?: string };
      if (seq !== requestSeqRef.current) return;

      if (!response.ok) {
        clearProgressAnimation();
        setErrorMessage(data.error || 'Classification request failed.');
        setResult(null);
        setIsAnalyzing(false);
        return;
      }

      const remainingMs = Math.max(0, minDisplayMs - (performance.now() - startedAt));
      if (remainingMs > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, remainingMs));
      }
      if (seq !== requestSeqRef.current) return;

      clearProgressAnimation();
      setClassificationProgress(100);
      setLogs((prev) => [data.log, ...prev.filter((row) => row.id !== data.log.id)].slice(0, 10));

      if (!prefersReducedMotion) {
        await new Promise((resolve) => window.setTimeout(resolve, 140));
      }
      if (seq !== requestSeqRef.current) return;

      setResult(data);
      setActiveTab('distribution');
    } catch {
      if (seq !== requestSeqRef.current) return;
      clearProgressAnimation();
      setErrorMessage('Unable to reach the classification server.');
      setResult(null);
    } finally {
      if (seq === requestSeqRef.current) {
        clearProgressAnimation();
        setIsAnalyzing(false);
      }
    }
  }

  async function submitFeedback(feedback: 'correct' | 'incorrect') {
    if (!result || isSavingFeedback) return;
    const logId = result.log.id;
    setIsSavingFeedback(true);
    setFeedbackError(null);
    try {
      const response = await fetch(`/api/logs/${logId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback }),
      });
      const data = (await response.json()) as {
        log?: PredictionLog;
        logs?: PredictionLog[];
        error?: string;
      };
      if (!response.ok || !data.log) {
        setFeedbackError(data.error || 'Could not record feedback.');
        return;
      }
      const updatedLog = data.log;
      setResult((prev) => (prev && prev.log.id === updatedLog.id ? { ...prev, log: updatedLog } : prev));
      if (data.logs) {
        setLogs(data.logs);
      } else {
        setLogs((prev) => prev.map((row) => (row.id === updatedLog.id ? updatedLog : row)));
      }
    } catch {
      setFeedbackError('Unable to reach the server to record feedback.');
    } finally {
      setIsSavingFeedback(false);
    }
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    handleSelectedFile(event.dataTransfer.files?.[0]);
  }

  function onDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  }

  function onDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function onFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    handleSelectedFile(event.target.files?.[0]);
    event.target.value = '';
  }

  const maxScore = result
    ? Math.max(100, ...result.top5.map((item) => Math.ceil(item.percentage / 10) * 10))
    : 100;

  return (
    <>
      <EntranceSplash />
      {activePage === 'learn-more' ? (
        <Suspense fallback={<main className="app-shell" aria-busy="true" />}>
          <LearnMorePage onBack={() => navigateTo('classifier')} />
        </Suspense>
      ) : (
      <main className="app-shell">
      <header className="title-banner">
        <h1>⚔️ Maratha Warfield Weapon Classifier</h1>
        <p>Digital Heritage Preservation &amp; Artifact Intelligence System</p>
        <button
          type="button"
          className="banner-paper-link"
          onClick={() => navigateTo('learn-more')}
          aria-label="Learn more about this project and dataset"
        >
          Learn More →
        </button>
      </header>

      <section className="dashboard-grid">
        <div>
          <h2 className="section-heading">📸 Artifact Scanner</h2>
          <label className="uploader-label" htmlFor="artifact-file-input">
            Upload an artifact image for identification
          </label>

          <div
            className={`upload-dropzone${isDragging ? ' dragging' : ''}`}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <div className="upload-dropzone-text">
              <strong>Tap to upload or drag image here</strong>
              <span>PNG, JPG, WEBP • Max 10MB per file</span>
            </div>
            <button
              type="button"
              className="browse-btn"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              Browse files
            </button>
            <input
              id="artifact-file-input"
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              className="sr-only-input"
              onChange={onFileInputChange}
            />
          </div>

          {errorMessage && (
            <div className="alert-error" role="alert">
              {errorMessage}
            </div>
          )}

          {previewUrl && (
            <div className="preview-block">
              <div className="preview-frame">
                <img src={previewUrl} alt="Uploaded Artifact" />
              </div>
              <p className="preview-caption">Uploaded Artifact</p>
              <aside className="upload-disclaimer" role="note">
                <strong>Note:</strong> Classification results may occasionally be inaccurate.
                Predictions are generated using the currently available dataset, which will continue
                to expand in future releases. Statistics and feedback for each uploaded image are
                recorded to help improve future versions of this system.
              </aside>
            </div>
          )}
        </div>

        <div ref={resultsSectionRef} className="results-section-target">
          {isAnalyzing ? (
            <ClassifyingLoader progress={classificationProgress} />
          ) : result ? (
            <>
              <div className="results-header-row">
                <h2 className="section-heading results-heading">🎯 Analysis Results</h2>
                <div className="feedback-controls" role="group" aria-label="Verify prediction accuracy">
                  <span className="feedback-label">Result accurate?</span>
                  <button
                    type="button"
                    className={`feedback-btn feedback-btn-correct${result.log.feedback === 'correct' ? ' selected' : ''}`}
                    aria-pressed={result.log.feedback === 'correct'}
                    disabled={isSavingFeedback}
                    onClick={() => void submitFeedback('correct')}
                  >
                    ✓ Correct
                  </button>
                  <button
                    type="button"
                    className={`feedback-btn feedback-btn-incorrect${result.log.feedback === 'incorrect' ? ' selected' : ''}`}
                    aria-pressed={result.log.feedback === 'incorrect'}
                    disabled={isSavingFeedback}
                    onClick={() => void submitFeedback('incorrect')}
                  >
                    ✕ Incorrect
                  </button>
                </div>
              </div>

              {feedbackError && (
                <div className="feedback-error" role="alert">
                  {feedbackError}
                </div>
              )}

              {result.isNonWeapon ? (
                <>
                  <div className="alert-error" role="alert">
                    🚨 Alert: Non-weapon detected. Please frame a recognized Maratha warfield
                    artifact.
                  </div>
                  <div className="metric-block" style={{ marginTop: 16 }}>
                    <div className="metric-label">Identification Status</div>
                    <div className="metric-value">NON WEAPON</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="metric-block">
                    <div className="metric-label">Weapon Class Identified</div>
                    <div className="metric-value">{result.displayName}</div>
                    <div className="metric-delta">
                      ↑ {(result.confidence * 100).toFixed(1)}% Confidence Match
                    </div>
                  </div>

                  <div className="weapon-card">
                    <h3>Historical Significance</h3>
                    <p>{result.description ?? 'Description unavailable.'}</p>
                  </div>
                </>
              )}

              <div className="tabs-container">
                <div className="tabs-bar" role="tablist" aria-label="Analysis Views">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'distribution'}
                    className={`tab-btn${activeTab === 'distribution' ? ' active' : ''}`}
                    onClick={() => setActiveTab('distribution')}
                  >
                    📊 Confidence Distribution
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'telemetry'}
                    className={`tab-btn${activeTab === 'telemetry' ? ' active' : ''}`}
                    onClick={() => setActiveTab('telemetry')}
                  >
                    ⚙️ Hardware Telemetry
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'logs'}
                    className={`tab-btn${activeTab === 'logs' ? ' active' : ''}`}
                    onClick={() => setActiveTab('logs')}
                  >
                    🗄️ Admin Logs
                  </button>
                </div>

                {activeTab === 'distribution' && (
                  <div className="tab-panel" role="tabpanel">
                    <div className="bar-chart" aria-label="Top 5 weapon confidence scores">
                      {result.top5.map((candidate) => {
                        const widthPct = Math.max(0, Math.min(100, (candidate.percentage / maxScore) * 100));
                        const labelInside = widthPct >= 26;
                        return (
                          <div className="bar-row" key={candidate.classKey}>
                            <div className="bar-label" title={candidate.name}>
                              {candidate.name}
                            </div>
                            <div className="bar-track">
                              <div className="bar-fill" style={{ width: `${widthPct}%` }}>
                                {labelInside && (
                                  <span className="bar-value-inside">
                                    {candidate.percentage.toFixed(1)}
                                  </span>
                                )}
                              </div>
                              {!labelInside && (
                                <span className="bar-value-outside">
                                  {candidate.percentage.toFixed(1)}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="chart-axis-row" aria-hidden="true">
                      <div />
                      <div className="chart-axis-ticks">
                        <span>0</span>
                        <span>25</span>
                        <span>50</span>
                        <span>75</span>
                        <span>{maxScore}</span>
                      </div>
                    </div>
                    <div className="chart-axis-title">Score (%)</div>
                  </div>
                )}

                {activeTab === 'telemetry' && (
                  <div className="tab-panel" role="tabpanel">
                    <ul className="telemetry-list">
                      <li>
                        <strong>Pre-processing Time:</strong>{' '}
                        <code>{result.speed.preprocess.toFixed(1)} ms</code>
                      </li>
                      <li>
                        <strong>Inference Speed:</strong>{' '}
                        <code>{result.speed.inference.toFixed(1)} ms</code>
                      </li>
                      <li>
                        <strong>Post-processing Time:</strong>{' '}
                        <code>{result.speed.postprocess.toFixed(1)} ms</code>
                      </li>
                    </ul>
                  </div>
                )}

                {activeTab === 'logs' && (
                  <div className="tab-panel" role="tabpanel">
                    <h3 className="logs-heading">Production Telemetry Database</h3>
                    {logs.length > 0 && (
                      <p className="table-scroll-hint">Swipe horizontally to view all columns →</p>
                    )}
                    <div className="table-scroll">
                      {logs.length === 0 ? (
                        <div className="logs-empty">No predictions logged yet in this session.</div>
                      ) : (
                        <table className="logs-table">
                          <thead>
                            <tr>
                              <th>id</th>
                              <th>timestamp</th>
                              <th>filename</th>
                              <th>predicted_class</th>
                              <th>confidence</th>
                              <th>inference_time_ms</th>
                              <th>feedback</th>
                            </tr>
                          </thead>
                          <tbody>
                            {logs.map((row) => (
                              <tr key={row.id}>
                                <td>{row.id}</td>
                                <td>{row.timestamp}</td>
                                <td>{row.filename}</td>
                                <td>{row.predicted_class}</td>
                                <td>{row.confidence.toFixed(4)}</td>
                                <td>{row.inference_time_ms.toFixed(1)}</td>
                                <td>
                                  {row.feedback === 'correct' ? (
                                    <span className="log-feedback-correct">Correct</span>
                                  ) : row.feedback === 'incorrect' ? (
                                    <span className="log-feedback-incorrect">Incorrect</span>
                                  ) : (
                                    <span className="log-feedback-pending">—</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="empty-analysis-hint" aria-hidden="true" />
          )}
        </div>
      </section>
      </main>
      )}
    </>
  );
}
export default App;
