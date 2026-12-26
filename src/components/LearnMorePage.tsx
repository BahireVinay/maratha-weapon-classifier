import { useEffect, useState } from 'react';

const PAPER_PDF_URL = '/assets/aistudio/1735-ICT4SD_2026_1dd0c1c4.pdf';
const MENDELEY_DATASET_URL = 'https://data.mendeley.com/datasets/vfr26z3rmw/1';

interface LearnMorePageProps {
  onBack: () => void;
}

export function LearnMorePage({ onBack }: LearnMorePageProps) {
  const [isPaperModalOpen, setIsPaperModalOpen] = useState(false);

  useEffect(() => {
    if (!isPaperModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsPaperModalOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPaperModalOpen]);

  return (
    <main className="app-shell">
      <header className="title-banner">
        <button type="button" className="banner-back-link" onClick={onBack}>
          ← Back to Classifier
        </button>
        <h1>⚔️ About the Project</h1>
        <p>Research Paper &amp; Curated Maratha Weaponry Dataset (MWD)</p>
      </header>

      <section className="learn-more-grid" aria-label="Project research and dataset resources">
        {/* Research Paper Box */}
        <article className="resource-box">
          <div className="resource-box-eyebrow">Research Publication · ICT4SD 2026</div>
          <h2 className="resource-box-title">
            Maratha Weapon Classification Using YOLOv8 on a Curated Cultural Heritage Image Dataset
          </h2>
          <p className="resource-box-authors">
            Jyoti Surve, Tushar B. Kute, Shravani Kamble, Siddhesh Mahajan, Harshit Thakare, and
            Vinay Bahire
          </p>

          <button
            type="button"
            className="pdf-preview-box"
            onClick={() => setIsPaperModalOpen(true)}
            aria-label="Open the research paper PDF in a popup viewer"
          >
            <div className="pdf-preview-sheet" aria-hidden="true">
              <div className="pdf-preview-badge">PDF · 10 Pages</div>
              <div className="pdf-preview-heading">
                Maratha Weapon Classification Using YOLOv8
              </div>
              <div className="pdf-preview-meta">I²IT Pune &amp; MITU Research · ICT4SD 2026</div>
              <div className="pdf-preview-lines">
                <span />
                <span />
                <span />
                <span className="short" />
              </div>
              <div className="pdf-preview-cta">Click to view paper</div>
            </div>
          </button>

          <p className="resource-box-summary">
            Introduces the Maratha Weaponry Dataset (1,787 curated images across 15 weapon
            categories) and evaluates fine-tuned YOLOv8s-cls (78.95% test accuracy, 76.68% macro F1,
            0.8745 macro AUC).
          </p>

          <button
            type="button"
            className="resource-action-btn"
            onClick={() => setIsPaperModalOpen(true)}
          >
            View Research Paper PDF
          </button>
        </article>

        {/* Original Dataset Box */}
        <article className="resource-box resource-box-dataset">
          <div className="resource-box-eyebrow">Open Benchmark · Mendeley Data</div>
          <h2 className="resource-box-title">Maratha Weaponry Dataset (MWD)</h2>
          <p className="resource-box-summary">
            The original dataset including the 15 Maratha weapon categories is published on
            Mendeley Data with structured metadata covering source, provenance, material
            composition, and manufacturing period.
          </p>

          <div className="dataset-highlights">
            <div className="dataset-stat">
              <span className="dataset-stat-value">1,787</span>
              <span className="dataset-stat-label">Curated Images</span>
            </div>
            <div className="dataset-stat">
              <span className="dataset-stat-value">15</span>
              <span className="dataset-stat-label">Weapon Categories</span>
            </div>
            <div className="dataset-stat">
              <span className="dataset-stat-value">7 Stages</span>
              <span className="dataset-stat-label">Preprocessing Pipeline</span>
            </div>
          </div>

          <a
            className="resource-action-btn resource-action-btn-gold"
            href={MENDELEY_DATASET_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Original Dataset (15 Weapons) ↗
          </a>
        </article>
      </section>

      {isPaperModalOpen && (
        <div
          className="pdf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="paper-modal-title"
          onClick={() => setIsPaperModalOpen(false)}
        >
          <div className="pdf-modal-content" onClick={(event) => event.stopPropagation()}>
            <div className="pdf-modal-header">
              <div className="pdf-modal-title-group">
                <h2 id="paper-modal-title">
                  Maratha Weapon Classification Using YOLOv8 (ICT4SD 2026)
                </h2>
              </div>
              <div className="pdf-modal-actions">
                <a
                  className="pdf-modal-open-link"
                  href={PAPER_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in new tab ↗
                </a>
                <button
                  type="button"
                  className="pdf-modal-close-btn"
                  onClick={() => setIsPaperModalOpen(false)}
                  aria-label="Close research paper viewer"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="pdf-modal-body">
              <div className="pdf-mobile-hint">
                Viewing on mobile?{' '}
                <a href={PAPER_PDF_URL} target="_blank" rel="noopener noreferrer">
                  Open full PDF ↗
                </a>{' '}
                for pinch-zoom and all pages.
              </div>
              <iframe
                src={PAPER_PDF_URL}
                title="Maratha Weapon Classification Using YOLOv8 Research Paper PDF"
                className="pdf-modal-frame"
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
