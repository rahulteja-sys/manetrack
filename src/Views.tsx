import { lazy, Suspense, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Activity, ArrowUpRight, CalendarDays, Check, ClipboardPenLine,
  Copy, Download, FileText, HeartPulse, LockKeyhole, RotateCcw, Waves,
} from 'lucide-react';
import {
  changes, consultationSummary, daysBetween, formatDate, history, localDate, needsSupport,
  severity, supportUrl, weekFor,
} from './model';
import type { Change, CheckIn, Journey, Mode } from './model';

const ChartPanel = lazy(() => import('./ChartPanel'));

function Trends({ journey }: { journey: Journey }) {
  return <Suspense fallback={<div className="card" role="status">Loading weekly trends…</div>}>
    <ChartPanel journey={journey} />
  </Suspense>;
}

type ViewProps = { journey: Journey; demo: boolean };

function PageTitle({ label, title, copy }: { label: string; title: string; copy: string }) {
  return <div className="page-title"><span className="eyebrow">{label}</span><h1>{title}</h1><p>{copy}</p></div>;
}

function SupportNotice() {
  return <aside className="support-notice" aria-labelledby="support-title">
    <HeartPulse size={25} />
    <div>
      <h2 id="support-title">Reach out to a healthcare professional</h2>
      <p>Changes can be unsettling. Share what you’ve noticed with a qualified healthcare professional. You can bring your check-in history to help explain what changed.</p>
      <div className="actions compact">
        <a className="inline-link" href="#/summary">View consultation summary</a>
        <a className="inline-link" href={supportUrl} target="_blank" rel="noopener noreferrer">Visit Man Matters <ArrowUpRight size={15} /></a>
      </div>
    </div>
  </aside>;
}

export function StartView({ today, onStart, onDemo }: { today: string; onStart: (start: string, review: string) => void; onDemo: () => void }) {
  const [start, setStart] = useState(today);
  const [review, setReview] = useState('');
  return <main id="main" tabIndex={-1} className="container app-shell">
    <div className="narrow">
      <PageTitle label="YOUR JOURNEY" title="Set up your routine" copy="Use the day you began your current routine. You can add or change the clinician’s review date later." />
      <form className="card form-card" onSubmit={event => {
        event.preventDefault();
        if (start && start <= localDate()) onStart(start, review);
      }}>
        <label className="field">Routine start date
          <input required type="date" value={start} max={today} onChange={event => setStart(event.target.value)} />
        </label>
        <label className="field">Clinician-provided review date <small>Optional</small>
          <input type="date" value={review} onChange={event => setReview(event.target.value)} />
        </label>
        <div className="local-note"><LockKeyhole size={16} /> Your entries stay in this browser.</div>
        <button className="button primary" type="submit">Create My Journey</button>
        <button className="text-button" type="button" onClick={onDemo}>Try the demo</button>
      </form>
    </div>
  </main>;
}

export function Dashboard({ journey }: ViewProps) {
  const latest = history(journey)[0];
  const week = weekFor(journey.start);
  const reviewPassed = journey.review && daysBetween(journey.review) > 0;
  return <>
    <PageTitle label="YOUR ROUTINE" title="Your hair journey" copy="A place to notice changes and keep track of what matters to you." />
    <section className="week-panel" aria-labelledby="week-title">
      <div className="week-current">
        <div className="week-label"><CalendarDays size={17} /> Current treatment week</div>
        <h2 id="week-title">Week {week}</h2>
        <p>Started {formatDate(journey.start)}</p>
      </div>
      <div className="week-action">
        <h3>How has this week felt?</h3>
        <p>Take a moment to record what you’ve noticed.</p>
        <a className="button primary" href="#/check-in"><ClipboardPenLine size={19} /> Start weekly check-in</a>
      </div>
    </section>
    {needsSupport(latest) && <SupportNotice />}
    <section className="stats-grid" aria-label="Journey at a glance">
      <article className="stat">
        <div className="stat-label"><Activity size={18} /> Routine consistency</div>
        <h2>{latest ? `${latest.days} of 7 days` : 'No entry yet'}</h2>
        <p>{latest ? `Logged ${formatDate(latest.date, true)}` : 'Log how often you followed your routine'}</p>
      </article>
      <article className="stat">
        <div className="stat-label"><Waves size={18} /> Latest reported change</div>
        <h2>{latest?.change ?? 'No entry yet'}</h2>
        <p>{latest ? `Shedding: ${severity[latest.shedding].toLowerCase()} · Scalp discomfort: ${severity[latest.discomfort].toLowerCase()}` : 'Your symptoms will appear after a check-in'}</p>
      </article>
      <article className="stat">
        <div className="stat-label"><CalendarDays size={18} /> Clinician review date</div>
        <h2>{formatDate(journey.review)}</h2>
        {reviewPassed && <p>This review date has passed.</p>}
        <a className="inline-link" href="#/settings">{journey.review ? 'Change review date' : 'Add a review date'}</a>
      </article>
    </section>
    <div className="dashboard-lower">
      <Trends journey={journey} />
      <section className="card next-card">
        <div className="feature-icon"><HeartPulse size={22} /></div>
        <h2>Prepare for a review</h2>
        <p>Bring a summary of your check-ins, concerns, and questions to your clinician.</p>
        <a href="#/summary" className="button secondary">View consultation summary</a>
      </section>
    </div>
  </>;
}

export function ProgressView({ journey }: ViewProps) {
  const entries = history(journey);
  return <>
    <PageTitle label="PROGRESS" title="Your routine over time" copy="Look back at your self-reported symptoms and routine consistency." />
    <Trends journey={journey} />
    <section className="card history-card">
      <div className="split-heading"><h2>Check-in history</h2><span>{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</span></div>
      {entries.length ? <ol className="history-list">
        {entries.map(entry => <li key={entry.id}>
          <div className="split-heading"><h3>Week {weekFor(journey.start, entry.date)}</h3><time dateTime={entry.recordedAt}>{formatDate(entry.date)}</time></div>
          <dl className="history-details">
            <div><dt>Hair shedding</dt><dd>{severity[entry.shedding]}</dd></div>
            <div><dt>Scalp discomfort</dt><dd>{severity[entry.discomfort]}</dd></div>
            <div><dt>Perceived change</dt><dd>{entry.change}</dd></div>
            <div><dt>Routine followed</dt><dd>{entry.days} of 7 days</dd></div>
          </dl>
          {entry.notes && <p className="entry-notes">{entry.notes}</p>}
          {needsSupport(entry) && <span className="concern-label"><HeartPulse size={15} /> Clinical follow-up recommended</span>}
        </li>)}
      </ol> : <div className="empty-inline"><p>Your recorded check-ins will appear here.</p><a className="inline-link" href="#/check-in">Start weekly check-in</a></div>}
    </section>
  </>;
}

const steps = [
  { title: 'Symptoms', description: 'Choose what best describes the past seven days.' },
  { title: 'Routine', description: 'Reflect on what changed and how often you followed your existing routine.' },
  { title: 'Support', description: 'This is a place to note any concerns you’d like to discuss with a clinician.' },
];

function Options({ label, name, choices }: { label: string; name: string; choices: readonly string[] }) {
  return <fieldset className="option-group">
    <legend>{label}</legend>
    <div className="option-row" data-count={choices.length}>
      {choices.map((choice, index) => <label className="option" key={choice}>
        <input type="radio" name={name} value={index} required /><span>{choice}</span>
      </label>)}
    </div>
  </fieldset>;
}

export function CheckInView({ journey, onSave }: { journey: Journey; onSave: (entry: CheckIn) => void }) {
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState<CheckIn>();
  const heading = useRef<HTMLHeadingElement>(null);
  const answers = useRef(new Map<string, FormDataEntryValue>());
  const booleanChoices = ['No', 'Yes'];

  function move(index: number) {
    setStep(index);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = answers.current;
    for (const [name, value] of new FormData(event.currentTarget)) {
      values.set(name, value);
    }
    if (step < steps.length - 1) {
      move(step + 1);
      return;
    }
    const now = new Date();
    const entry = {
      id: crypto.randomUUID?.() ?? `${now.getTime()}-${Math.random()}`,
      recordedAt: now.toISOString(),
      date: localDate(now),
      shedding: Number(values.get('shedding')),
      discomfort: Number(values.get('discomfort')),
      change: changes[Number(values.get('change'))] as Change,
      days: Number(values.get('days')),
      worsening: values.get('worsening') === '1',
      concerns: values.get('concerns') === '1',
      support: values.get('support') === '1',
      notes: String(values.get('notes') ?? '').trim(),
    };
    onSave(entry);
    setSaved(entry);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    });
  }

  if (saved) return <div className="narrow">
    <div className="card success-card">
      <div className="feature-icon"><Check size={25} /></div>
      <h1 ref={heading} tabIndex={-1}>Check-in recorded</h1><p>Your Week {weekFor(journey.start, saved.date)} entry is ready to review.</p>
      <div className="actions"><a className="button primary" href="#/dashboard">Back to overview</a><a className="button secondary" href="#/progress">View progress</a></div>
    </div>
    {needsSupport(saved) && <SupportNotice />}
  </div>;

  return <div className="narrow check-in">
    <PageTitle label={`WEEK ${weekFor(journey.start)}`} title="Weekly check-in" copy="There’s no right answer. Record how this week felt for you." />
    <form className="card form-card" onSubmit={submit}>
      <div className="check-in-progress">
        <span className="step-label">Step {step + 1} of {steps.length}</span>
        <ol aria-label="Check-in steps" className="step-track">
          {steps.map((item, index) => <li key={item.title} aria-current={index === step ? 'step' : undefined} data-complete={index < step}>
            {index < step && <Check size={14} />} {item.title}
          </li>)}
        </ol>
      </div>
      <div><h2 ref={heading} tabIndex={-1}>{steps[step].title}</h2><p>{steps[step].description}</p></div>
      <fieldset className="step-fields" hidden={step !== 0} disabled={step !== 0}>
        <legend className="sr-only">Symptoms</legend>
        <Options label="Hair shedding severity" name="shedding" choices={severity} />
        <Options label="Scalp irritation or discomfort" name="discomfort" choices={severity} />
      </fieldset>
      <fieldset className="step-fields" hidden={step !== 1} disabled={step !== 1}>
        <legend className="sr-only">Routine</legend>
        <Options label="How do things feel compared with the previous week?" name="change" choices={changes} />
        <label className="field">How many days did you follow your existing routine?
          <select name="days" required defaultValue=""><option value="" disabled>Select days</option>
            {Array.from({ length: 8 }, (_, i) => <option key={i} value={i}>{i} {i === 1 ? 'day' : 'days'}</option>)}
          </select>
        </label>
      </fieldset>
      <fieldset className="step-fields" hidden={step !== 2} disabled={step !== 2}>
        <legend className="sr-only">Support</legend>
        <Options label="Are any symptoms getting worse?" name="worsening" choices={booleanChoices} />
        <Options label="Do you have any new concerns?" name="concerns" choices={booleanChoices} />
        <Options label="Would you like clinical support?" name="support" choices={booleanChoices} />
        <label className="field">Notes <small>Optional</small>
          <textarea name="notes" maxLength={500} rows={3} placeholder="Describe what you noticed. Leave out names and contact details." />
        </label>
      </fieldset>
      <div className="actions form-actions">
        {step ? <button className="button ghost" type="button" onClick={() => move(step - 1)}>Back</button> : <a className="button ghost" href="#/dashboard">Cancel</a>}
        <button className="button primary" type="submit">{step === steps.length - 1 ? 'Save check-in' : 'Continue'}</button>
      </div>
    </form>
  </div>;
}

export function SummaryView({ journey, demo }: ViewProps) {
  const summary = consultationSummary(journey, demo);
  const [status, setStatus] = useState('');
  const [manualCopy, setManualCopy] = useState(false);
  const copyField = useRef<HTMLTextAreaElement>(null);

  async function copySummary() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary.text);
      } else {
        copyField.current?.select();
        if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
      }
      setStatus('Summary copied to clipboard.');
    } catch {
      setManualCopy(true);
      requestAnimationFrame(() => {
        copyField.current?.focus();
        copyField.current?.select();
      });
      setStatus('Automatic copy is unavailable. The summary is selected for manual copying.');
    }
  }

  function downloadSummary() {
    const download = document.createElement('a');
    const url = URL.createObjectURL(new Blob([summary.text], { type: 'text/plain;charset=utf-8' }));
    download.href = url;
    download.download = `manetrack-${demo ? 'demo-' : ''}consultation-${localDate()}.txt`;
    document.body.append(download);
    download.click();
    download.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Summary download started.');
  }

  return <>
    <PageTitle label="CLINICIAN REVIEW" title="Consultation summary" copy="Share this record of your routine and symptoms with your clinician when you’re ready." />
    <section className="card summary-card" aria-labelledby="summary-preview">
      <div className="split-heading summary-header">
        <h2 id="summary-preview">Summary preview</h2>
        <div className="actions compact">
          <button className="button secondary" onClick={copySummary}><Copy size={17} /> Copy summary</button>
          <button className="button primary" onClick={downloadSummary}><Download size={17} /> Download .txt</button>
        </div>
      </div>
      <p className="quiet export-status" role="status">{status}</p>
      <textarea className={manualCopy ? 'summary-text' : 'sr-only'} ref={copyField} aria-label="Copyable summary text"
        aria-hidden={!manualCopy} tabIndex={manualCopy ? 0 : -1} readOnly value={summary.text} rows={10} />
      <article className="summary-report" aria-label="ManeTrack report">
        <div className="report-heading">
          <div className="feature-icon"><FileText size={21} /></div>
          <div><strong>ManeTrack</strong>{summary.introduction.map(line => <p key={line}>{line}</p>)}</div>
        </div>
        {summary.sections.map(({ title, lines, bulleted }) => <section key={title} className="report-section">
          <h3>{title}</h3>
          {bulleted ? <ul>{lines.map((line, index) => <li key={index}>{line}</li>)}</ul> : lines.map(line => <p key={line}>{line}</p>)}
        </section>)}
      </article>
    </section>
  </>;
}

export function SettingsView({ journey, demo, onReview, onReset, onSwitch, hasPersonal }: ViewProps & {
  onReview: (date: string) => void;
  onReset: () => void;
  onSwitch: (mode: Mode) => void;
  hasPersonal: boolean;
}) {
  const [date, setDate] = useState(journey.review);
  const [status, setStatus] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  return <div className="settings">
    <PageTitle label="SETTINGS" title="Manage your journey" copy="Keep your review date current and manage the data in this browser." />
    <form className="card form-card" onSubmit={event => {
      event.preventDefault();
      onReview(date);
      setStatus(date ? 'Review date saved.' : 'Review date removed.');
    }}>
      <div><h2>Clinician review</h2><p>Enter the review date your clinician gave you. Leave it blank to remove a saved date.</p></div>
      <label className="field">Clinician-provided review date
        <input type="date" value={date} onChange={event => { setDate(event.target.value); setStatus(''); }} />
      </label>
      <div className="actions compact"><button className="button primary" type="submit">Save review date</button><span className="quiet" role="status">{status}</span></div>
    </form>
    <section className="card form-card">
      <div><h2>Journey mode</h2><p>{demo ? 'Use your personal journey to record your own check-ins.' : 'Explore a separate journey with fictional sample entries.'}</p></div>
      <button className="button secondary" type="button" onClick={() => onSwitch(demo ? 'personal' : 'demo')}>{demo ? hasPersonal ? 'Switch to my journey' : 'Start my journey' : 'Open demo journey'}</button>
    </section>
    <section className="card form-card">
      <div><h2>Delete browser data</h2><p>Remove all ManeTrack journeys, check-ins and review dates stored in this browser, including demo entries you added.</p></div>
      <button className="button danger" type="button" onClick={() => dialog.current?.showModal()}><RotateCcw size={17} /> Reset all data</button>
    </section>
    <dialog ref={dialog} className="reset-dialog" aria-labelledby="reset-heading">
      <h2 id="reset-heading">Delete all ManeTrack data?</h2>
      <p>This permanently removes your saved journeys and check-ins from this browser.</p>
      <div className="actions">
        <button className="button secondary" onClick={() => dialog.current?.close()} autoFocus>Cancel</button>
        <button className="button danger" onClick={() => { dialog.current?.close(); onReset(); }}>Delete all data</button>
      </div>
    </dialog>
  </div>;
}
