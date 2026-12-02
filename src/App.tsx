import { useEffect, useState } from 'react';
import {
  ArrowUpRight, ChartNoAxesCombined, ClipboardPenLine, FileText,
  FlaskConical, HeartHandshake, House, LockKeyhole, Menu, Play, Settings, X,
} from 'lucide-react';
import { CheckInView, Dashboard, ProgressView, SettingsView, StartView, SummaryView } from './Views';
import { localDate, makeDemo, readState, storageKey, supportUrl } from './model';
import type { Journey, Mode, State } from './model';

const navigation = [
  { path: 'dashboard', title: 'Overview', icon: House },
  { path: 'check-in', title: 'Check-in', icon: ClipboardPenLine },
  { path: 'progress', title: 'Progress', icon: ChartNoAxesCombined },
  { path: 'summary', title: 'Summary', icon: FileText },
  { path: 'settings', title: 'Settings', icon: Settings },
] as const;

const portalRoutes: string[] = navigation.map(({ path }) => path);
const route = () => window.location.hash.startsWith('#/') ? window.location.hash.slice(2) : '';
const link = (path: string) => '#/' + path;

function Logo() {
  return <a className="brand" href="#/" aria-label="ManeTrack home">
    <img src="/favicon.svg" width="38" height="38" alt="" /><span>Mane<span>Track</span></span>
  </a>;
}

function Landing({ personal, onDemo, onPersonal }: { personal: boolean; onDemo: () => void; onPersonal: () => void }) {
  const features = [
    { title: 'Check in weekly', copy: 'Log shedding, scalp discomfort and how often you followed your routine.', icon: ClipboardPenLine },
    { title: 'See what’s changing', copy: 'Look back at your weekly entries and spot changes over time.', icon: ChartNoAxesCombined },
    { title: 'Prepare for a review', copy: 'Keep your review date and bring a clear summary to your clinician.', icon: HeartHandshake },
  ];
  return <main id="main">
    <section className="container hero">
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="hero-tag">Every week matters.</p>
          <h1>Understand your progress.<br /><span>Know your next step.</span></h1>
          <p>It can be hard to tell what’s changing week to week. Keep a private record of what you notice and bring it to your next review.</p>
          <div className="actions">
            <button className="button white" onClick={onDemo}><Play size={17} /> Try Live Demo</button>
            <button className="button hero-outline" onClick={onPersonal}>{personal ? 'Open My Journey' : 'Start My Journey'}</button>
          </div>
          <div className="local-note"><LockKeyhole size={15} /> Your entries stay in this browser.</div>
        </div>
        <div className="hero-visual">
          <img className="hero-image" src="/hero.webp" alt="Man with short dark hair reflecting on his routine" width="1240" height="930" fetchPriority="high" />

        </div>
      </div>
    </section>
    <section id="how-it-works" className="container how">
      <div className="section-head">
        <h2>Your routine, week by week.</h2>
        <p>A few minutes each week can give you something concrete to look back on.</p>
      </div>
      <div className="feature-grid">
        {features.map(({ title, copy, icon: Icon }) => <article className="feature" key={title}>
          <div className="feature-icon"><Icon size={23} /></div><h3>{title}</h3><p>{copy}</p>
        </article>)}
      </div>
    </section>
    <section id="privacy" className="container landing-privacy">
      <div className="privacy-panel"><div className="feature-icon"><LockKeyhole size={22} /></div><div>
        <h2>Private by design</h2><p>ManeTrack saves entries on this browser. There’s no account to create, and you can delete your data from Settings.</p>
      </div></div>
    </section>
  </main>;
}

export function App() {
  const [state, setState] = useState(readState);
  const [page, setPage] = useState(route);
  const [menu, setMenu] = useState(false);
  const [storageError, setStorageError] = useState('');
  const journey = state[state.mode];
  const inPortal = portalRoutes.includes(page);
  const demo = state.mode === 'demo';
  const showPortal = inPortal && Boolean(journey);

  useEffect(() => {
    function onHash() {
      setPage(route());
      setMenu(false);
      requestAnimationFrame(() => {
        if (location.hash.startsWith('#/')) {
          window.scrollTo(0, 0);
          const main = document.getElementById('main');
          main?.setAttribute('tabindex', '-1');
          main?.focus({ preventScroll: true });
        } else if (location.hash === '#how-it-works' || location.hash === '#privacy') {
          document.getElementById(location.hash.slice(1))?.scrollIntoView();
        }
      });
    }
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function persist(next: State) {
    setState(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageError('');
    } catch {
      setStorageError('This browser couldn’t save your entries. Keep this tab open and export a summary before leaving.');
    }
  }

  function navigate(path: string) {
    location.hash = '/' + path;
  }

  function launch(mode: Mode) {
    if (mode === 'demo') {
      persist({ ...state, mode, demo: state.demo ?? makeDemo() });
      navigate('dashboard');
    } else if (state.personal) {
      persist({ ...state, mode });
      navigate('dashboard');
    } else {
      navigate('start');
    }
  }

  function begin(start: string, review: string) {
    persist({ ...state, mode: 'personal', personal: { start, review, entries: [] } });
    navigate('dashboard');
  }

  function updateJourney(next: Journey) {
    persist({ ...state, [state.mode]: next });
  }

  function reset() {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      setStorageError('This browser couldn’t delete the stored data. Clear the site data in your browser settings to remove it.');
      return;
    }
    setState({ mode: 'personal' });
    setStorageError('');
    navigate('');
  }

  let content;
  if (page === 'start' || (inPortal && !journey)) {
    content = state.personal ? <main id="main" tabIndex={-1} className="container app-shell">
      <div className="narrow card"><h1>Continue your journey</h1><p>Your personal journey is saved in this browser.</p>
        <button className="button primary" onClick={() => launch('personal')}>Open My Journey</button>
      </div>
    </main> : <StartView onStart={begin} today={localDate()} onDemo={() => launch('demo')} />;
  } else if (inPortal && journey) {
    const props = { journey, demo };
    const views = {
      dashboard: <Dashboard {...props} />,
      'check-in': <CheckInView key={state.mode} journey={journey} onSave={entry => {
        updateJourney({ ...journey, entries: [...journey.entries, entry] });
      }} />,
      progress: <ProgressView {...props} />,
      summary: <SummaryView {...props} />,
      settings: <SettingsView key={state.mode} {...props} onReview={review => updateJourney({ ...journey, review })}
        onReset={reset} hasPersonal={Boolean(state.personal)} onSwitch={launch} />,
    };
    content = <main id="main" tabIndex={-1} className="container app-shell">
      {views[page as keyof typeof views]}
    </main>;
  } else {
    content = <Landing personal={Boolean(state.personal)} onDemo={() => launch('demo')} onPersonal={() => launch('personal')} />;
  }

  return <>
    <a href="#main" className="skip-link" onClick={event => {
      event.preventDefault();
      const main = document.getElementById('main');
      main?.setAttribute('tabindex', '-1');
      main?.focus();
      main?.scrollIntoView();
    }}>Skip to content</a>
    <header className={`site-header ${showPortal ? 'portal-header' : ''}`}>
      <div className="container header-inner">
        <Logo />
        {!showPortal && <div className="public-header-actions">
          <button className="button secondary header-demo" onClick={() => launch('demo')}><Play size={15} /> Live demo</button>
          <button className="icon-button menu-toggle" aria-label={menu ? 'Close navigation' : 'Open navigation'} aria-controls="site-nav" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        </div>}
        <nav id="site-nav" aria-label="Primary" className={menu ? 'open' : ''}>
          {showPortal ? navigation.map(({ path, title, icon: Icon }) =>
            <a key={path} className={`${page === path ? 'nav-active' : ''} ${path === 'check-in' ? 'nav-check-in' : ''}`} aria-current={page === path ? 'page' : undefined} href={link(path)}>
              <Icon size={18} /> <span>{title}</span>
            </a>,
          ) : <>
            <a href="#how-it-works" onClick={() => setMenu(false)}>How it works</a>
            <a href="#privacy" onClick={() => setMenu(false)}>Privacy</a>
            <button className="button header-cta" onClick={() => { setMenu(false); launch('personal'); }}>
              {state.personal ? 'My Journey' : 'Get Started'}
            </button>
          </>}
        </nav>
      </div>
    </header>
    {showPortal && demo && <aside className="demo-banner">
      <div className="container demo-inner"><FlaskConical size={17} /><span><strong>Demo mode.</strong> Includes fictional sample data.</span><button className="text-button" onClick={() => launch('personal')}>{state.personal ? 'Switch to my journey' : 'Start my journey'}</button></div>
    </aside>}
    {storageError && <div className="container"><p className="notice warning" role="status">{storageError}</p></div>}
    {content}
    <footer className={`site-footer ${showPortal ? 'portal-footer' : ''}`}>
      <div className="container footer-inner">
        <div><Logo /><p>Independent product concept for the Man Matters customer journey.</p></div>
        <a className="inline-link" href={supportUrl} target="_blank" rel="noopener noreferrer">Man Matters website <ArrowUpRight size={15} /></a>
      </div>
    </footer>
  </>;
}
