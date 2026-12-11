import {useEffect} from 'react';
import {ArrowRight, ArrowLeft, BookOpen, FileText, FlaskConical, Layers, ListChecks, PenLine, HeartHandshake} from 'lucide-react';
import './caslab.css';
import {contributionLink} from './contributor-subject';

const pathways = {
  english: {
    lab: 'LitLab',
    subject: 'English',
    icon: BookOpen,
    summary: 'Literary analysis, book guides, essay skills and original exam practice.',
    overview: 'Help IB English students read closely, build arguments and practise for assessments.',
    brief: 'Name the work or assessment, say what students will learn, and use textual evidence and reliable sources.',
    ideas: [
      {title: 'Book or poetry guide', example: 'Explore how a recurring image develops across two poems.'},
      {title: 'Literary analysis', example: 'Annotate a short passage and explain how a shift in perspective changes its effect.'},
      {title: 'Essay or IO resource', example: 'Build a planning guide with an annotated sample outline.'},
      {title: 'Exam-style practice', example: 'Write an original Paper 2 prompt with a guide to building a comparative argument.'},
    ],
  },
  biology: {
    lab: 'BioLab',
    subject: 'Biology',
    icon: FlaskConical,
    summary: 'Scientific explanations, labelled diagrams, revision resources and original exam practice.',
    overview: 'Help IB Biology students understand a syllabus topic or practise a skill.',
    brief: 'Name the syllabus topic and level (SL or HL), explain what students will learn, and identify reliable scientific sources.',
    ideas: [
      {title: 'Syllabus explanation', example: 'Explain how hydrogen bonding gives water its properties (A1.1 Water).'},
      {title: 'Labelled diagram', example: 'Draw and label the cell membrane and show where transport proteins sit (B2.1 Membranes and membrane transport).'},
      {title: 'Cheat sheet or flashcards', example: 'Compare mitosis and meiosis in a one-page summary or a flashcard set (D2.1 Cell and nuclear division).'},
      {title: 'Exam-style practice', example: 'Write an original Paper 1B data question with a graph and a markscheme.'},
    ],
  },
} as const;

type Subject = keyof typeof pathways;
const ideaIcons = [FileText, PenLine, Layers, ListChecks];

function ContributionSteps() {
  const steps = [
    {title: 'Start a contribution', detail: 'Tell us what you want to create. If this is for CAS, agree your plan with your school coordinator.'},
    {title: 'Create and submit', detail: 'Follow your approved project brief and submit your original work. Your uploads and feedback are saved automatically.'},
    {title: 'Review and complete', detail: 'Respond to reviewer feedback. The IBDPLabs team confirms completion after the required reviews.'},
  ];

  return <section className="cas-section" aria-labelledby="cas-steps">
    <h2 id="cas-steps" tabIndex={-1}>How it works</h2>
    <ol className="cas-grid cas-steps" role="list">
      {steps.map(({title, detail}, index) => <li key={title}>
        <span className="cas-step-number" aria-hidden="true">{index + 1}</span>
        <div><h3>{title}</h3><p>{detail}</p></div>
      </li>)}
    </ol>
  </section>;
}

export default function CASLab({page, anchor}: {page: string; anchor?: string}) {
  const subject = page === 'caslab/biology' ? 'biology' : page === 'caslab/english' ? 'english' : null;
  const pathway = subject ? pathways[subject] : null;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const section = anchor && document.getElementById(anchor);
      if (section instanceof HTMLElement && section.closest('.caslab-hub')) {
        section.scrollIntoView({block: 'start', behavior: 'instant'});
        section.focus({preventScroll: true});
      } else {
        window.scrollTo({top: 0, left: 0, behavior: 'instant'});
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [page, anchor]);

  return <div className="labs-hub caslab-hub" data-cas-path={subject ?? 'all'}>
    {pathway && <a className="cas-back" href="#caslab"><ArrowLeft size={16} aria-hidden="true"/> All contribution pathways</a>}
    <header className="cas-landing-hero">
      <div className="cas-landing-copy">
        <span className="cas-kicker"><HeartHandshake size={18} aria-hidden="true"/> CASLab · Student contributions</span>
        <h1>{pathway ? `Contribute to ${pathway.lab}` : <>Small contributions.<br/><em>Real impact.</em></>}</h1>
        <p>{pathway ? pathway.overview : 'Create resources that help other IB students, develop your skills and make your CAS experience meaningful.'}</p>
        {subject && <div className="cas-actions"><a className="cas-primary" href={contributionLink(subject)}>Open contribution workspace <ArrowRight size={18} aria-hidden="true"/></a></div>}
      </div>
      <div className="cas-hero-illustration" aria-hidden="true">
        <svg viewBox="0 0 300 210" fill="none"><circle cx="155" cy="105" r="94" fill="currentColor" opacity=".07"/><circle cx="155" cy="105" r="72" stroke="currentColor" strokeDasharray="4 8" opacity=".28"/><g transform="rotate(-12 100 105)"><rect x="43" y="45" width="112" height="135" rx="15" fill="#EEE6FA" stroke="#7954B5" strokeWidth="2"/><path d="M62 76h70M62 91h52M62 106h70M62 121h42" stroke="#7954B5" strokeWidth="5" strokeLinecap="round" opacity=".45"/><path d="M65 143q18-13 35 0 17-13 35 0v20q-18-12-35 0-17-12-35 0z" fill="white" stroke="#7954B5" strokeWidth="2"/></g><g transform="rotate(12 199 100)"><rect x="149" y="32" width="102" height="132" rx="15" fill="#E3F3E9" stroke="#38845E" strokeWidth="2"/><path d="M189 54h22m-17 0v29l-20 37q-6 12 7 12h38q13 0 7-12l-20-37V54" stroke="#38845E" strokeWidth="3" strokeLinecap="round"/><path d="M183 110h34l10 17h-54z" fill="#84C4A0" opacity=".7"/><circle cx="199" cy="103" r="4" fill="#38845E"/></g><circle cx="151" cy="155" r="30" fill="#B67C35" stroke="#FFF4E1" strokeWidth="4"/><path d="M138 155l9 9 17-18" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d="M34 28v18M25 37h18M264 169v20M254 179h20M265 20v12M259 26h12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>
      </div>
    </header>

    {pathway ? <section className="cas-section" aria-labelledby="cas-ideas">
      <h2 id="cas-ideas" tabIndex={-1}>What you can make</h2>
      <div className="cas-grid cas-ideas">
        {pathway.ideas.map(({title, example}, index) => {
          const Icon = ideaIcons[index];
          return <article key={title}>
            <span className="cas-idea-icon"><Icon size={20} aria-hidden="true"/></span>
            <div><h3>{title}</h3><p>{example}</p></div>
          </article>;
        })}
      </div>
      <aside className="cas-brief">
        <h3>What to include in your application</h3>
        <p>{pathway.brief}</p>
      </aside>
    </section> : <section className="cas-pathway-section" aria-labelledby="cas-choose">
      <h2 id="cas-choose" tabIndex={-1}>Choose your contribution</h2>
      <div className="cas-pathways">
        {(Object.keys(pathways) as Subject[]).map(key => {
          const {subject: label, lab, icon: Icon} = pathways[key];
          const examples=key==='english'?['Book & poetry guides','Literary analysis','Essay & exam practice']:['Revision resources','Scientific diagrams','Original exam practice'];
          return <article key={key} className="cas-path-card" data-lab={key}>
            <div className="cas-path-card-top"><span className="cas-path-icon"><Icon size={28} aria-hidden="true"/></span><span className="cas-path-lab">{lab}</span></div>
            <h3>{label}</h3>
            <p>{key==='english'?'Help students find their voice and understand literature.':'Help students make sense of the living world.'}</p>
            <div className="cas-path-examples">{examples.map(example=><span key={example}>{example}</span>)}</div>
            <a className="labs-primary" href={`#caslab/${key}`}>Choose {label} <ArrowRight size={20} aria-hidden="true"/></a>
          </article>;
        })}
      </div>
    </section>}

    <ContributionSteps/>
    {!pathway && <div className="cas-mentor-note"><HeartHandshake size={24} aria-hidden="true"/><div><strong>Teachers are welcome, too.</strong><p>Choose a subject, sign in and request reviewer access once.</p></div></div>}
    <p className="cas-recognition-note">Sign in to apply or manage your contributions. Your school determines CAS recognition.</p>

    <div className="cas-footer">
      <a href="#home">Back to IBDPLabs</a>
      <a href="#contributor-agreement">Contributor Agreement</a>
    </div>
  </div>;
}
