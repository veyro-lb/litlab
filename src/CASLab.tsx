import {useEffect} from 'react';
import {ArrowRight, ArrowLeft, BookOpen, FileText, FlaskConical, Layers, ListChecks, PenLine} from 'lucide-react';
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

function ContributionSteps({subject}: {subject: Subject | null}) {
  const steps = [
    {title: 'Join & choose', detail: 'Sign in, propose a contribution and agree on a plan once accepted.'},
    {title: 'Create & submit', detail: 'Upload your work, keep evidence and use feedback to improve it.'},
    {title: 'Complete & get recognised', detail: subject === 'biology' ? 'A suitable reviewer checks your work. Once verified, you may receive a contribution certificate.' : 'Once your work is reviewed and verified, you may receive a contribution certificate.'},
  ];

  return <section className="cas-section" aria-labelledby="cas-steps">
    <h2 id="cas-steps">How it works</h2>
    <ol className="cas-grid cas-steps" role="list">
      {steps.map(({title, detail}, index) => <li key={title}>
        <span className="cas-step-number" aria-hidden="true">{index + 1}</span>
        <div><h3>{title}</h3><p>{detail}</p></div>
      </li>)}
    </ol>
  </section>;
}

export default function CASLab({page}: {page: string}) {
  const subject = page === 'caslab/biology' ? 'biology' : page === 'caslab/english' ? 'english' : null;
  const pathway = subject ? pathways[subject] : null;

  useEffect(() => {
    window.scrollTo({top: 0, left: 0, behavior: 'instant'});
  }, [page]);

  return <div className="labs-hub caslab-hub" data-cas-path={subject ?? 'all'}>
    {pathway && <a className="cas-back" href="#caslab"><ArrowLeft size={16} aria-hidden="true"/> All contribution pathways</a>}
    <header className="cas-intro-restored" style={{textAlign:"center",padding:"12px 0 22px",background:"transparent",border:0}}>
      <span className="cas-kicker" style={{color:'#98631f',fontSize:'.8rem',fontWeight:800,letterSpacing:'.12em'}}>IBDPLABS · CASLAB{pathway?' · '+pathway.subject.toUpperCase():''}</span>
      <h1 style={{fontSize:'clamp(2rem,4.6vw,3.5rem)',lineHeight:1.12,margin:'12px 0',letterSpacing:'-.04em'}}>{pathway ? `Contribute to ${pathway.lab}` : 'CASLab'}</h1>
      <p style={{margin:'0 0 12px',color:'var(--muted)'}}>{pathway ? pathway.overview : 'Choose a subject to get started.'}</p>
      {subject && <div className="cas-actions">
        <a className="cas-primary" href={contributionLink(subject)}>Open contribution workspace</a>
      </div>}
    </header>

    {pathway ? <section className="cas-section" aria-labelledby="cas-ideas">
      <h2 id="cas-ideas">What you can make</h2>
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
    </section> : <div className="cas-pathways" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,280px),1fr))",gap:16,alignItems:"stretch",textAlign:"left"}}>
      {(Object.keys(pathways) as Subject[]).map(key => {
        const {subject: label, summary, icon: Icon} = pathways[key];
        return <article key={key} className="labs-choice" data-lab={key}>
          <Icon size={26} aria-hidden="true"/>
          <h2>{label}</h2><p>{summary}</p>
          <a className="labs-primary" href={`#caslab/${key}`}>Choose {label} <ArrowRight size={18} aria-hidden="true"/></a>
        </article>;
      })}
    </div>}

    <p style={{textAlign:"center",fontSize:".85rem",color:"var(--muted)",margin:"18px 0 24px"}}>Sign-in required for applications. CAS recognition is decided by your school.</p>
    <ContributionSteps subject={subject}/>
    <div className="cas-footer">
      <a href="#home">Back to IBDPLabs</a>
    </div>
  </div>;
}
