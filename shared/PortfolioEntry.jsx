import { ArrowRight, LoaderCircle } from 'lucide-react';
import './portfolio-entry.css';

const entryContent = {
  pro: {
    eyebrow: 'FULL-STACK DEVELOPMENT · PORTFOLIO',
    title: 'Build what moves you.',
    description: 'Thoughtful digital experiences, engineered from idea to interaction.',
    enterLabel: 'Enter the experience',
    loadingTitle: 'Preparing the experience',
    loadingDescription: 'Setting the scene and gathering the work.',
    otherLabel: 'View the photo gallery'
  },
  photo: {
    eyebrow: 'PHOTOGRAPHY · SELECTED STORIES',
    title: 'Find the light. Keep the moment.',
    description: 'Portraits, places, and passing moments collected in a frame.',
    enterLabel: 'Step into the gallery',
    loadingTitle: 'Developing the frame',
    loadingDescription: 'Opening the darkroom and preparing the gallery.',
    otherLabel: 'View the developer portfolio'
  }
};

export default function PortfolioEntry({ theme, loading, onEnter, otherUrl }) {
  const content = entryContent[theme];

  return (
    <main className={`portfolio-entry portfolio-entry-${theme}`} role={loading ? 'status' : undefined} aria-label={loading ? content.loadingTitle : undefined}>
      <div className="portfolio-entry-art" aria-hidden="true">
        <span className="portfolio-entry-orbit portfolio-entry-orbit-one" />
        <span className="portfolio-entry-orbit portfolio-entry-orbit-two" />
        <span className="portfolio-entry-light" />
      </div>
      <header className="portfolio-entry-topline">
        <span>TEJAS <i /> PORTFOLIO</span>
        <span>{loading ? 'PREPARING YOUR VISIT' : 'INDEPENDENT CREATIVE'}</span>
      </header>
      <section className="portfolio-entry-copy">
        <p className="portfolio-entry-eyebrow"><i />{content.eyebrow}</p>
        <h1>{loading ? content.loadingTitle : content.title}</h1>
        <p className="portfolio-entry-description">{loading ? content.loadingDescription : content.description}</p>
        {loading ? (
          <div className="portfolio-entry-loading"><LoaderCircle size={17} /><span>Loading portfolio</span></div>
        ) : (
          <button type="button" className="portfolio-entry-button" onClick={onEnter}>
            {content.enterLabel}<ArrowRight size={16} />
          </button>
        )}
      </section>
      <footer className="portfolio-entry-footer">
        <span>{loading ? '01 / 02 · INITIALIZING' : 'SCROLL LESS. SEE MORE.'}</span>
        {otherUrl && !loading && <a href={otherUrl}>{content.otherLabel}<ArrowRight size={13} /></a>}
      </footer>
    </main>
  );
}
