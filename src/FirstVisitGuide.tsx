import {useEffect, useRef, useState} from 'react';
import {ArrowRight, BookOpen, ClipboardList, Compass, FileText, FlaskConical, Layers3, LibraryBig, Mic2, PencilLine, Search, Sparkles, X} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import './first-visit-guide.css';

type Lab = 'english' | 'biology';
type Resource = {title:string; description:string; route:string; icon:LucideIcon};
const SEEN='ibdplabs:first-visit-guide:v1';
const OPEN='ibdplabs:open-quick-tour';
let seenInSession=false;
const resources:Record<Lab,Resource[]> = {
  english:[
    {title:'Start Here',description:'Learn the basics of DP English and literary analysis.',route:'start',icon:Compass},
    {title:'Papers',description:'Unseen analysis (Paper 1) and comparison (Paper 2).',route:'papers',icon:FileText},
    {title:'Individual Oral',description:'Plan your global issue, analyse extracts and rehearse.',route:'io',icon:Mic2},
    {title:'Books',description:'Explore literary works, characters, themes and poetry.',route:'books',icon:LibraryBig},
    {title:'Essays',description:'Guides for the Extended Essay and HL Essay.',route:'essays',icon:PencilLine},
    {title:'Skills Lab',description:'Practise analysis, thesis writing and paragraphs.',route:'skills',icon:FlaskConical},
    {title:'Toolkit',description:'Find literary terms and examples of insightful analysis.',route:'glossary',icon:Search}
  ],
  biology:[
    {title:'Lessons',description:'Choose SL or HL and learn topics across Themes A–D.',route:'biology',icon:BookOpen},
    {title:'Cheat Sheets',description:'Review or download concise topic summaries.',route:'biology?resource=cheat-sheets',icon:FileText},
    {title:'Flashcards',description:'Flip cards to test your memory of key concepts.',route:'biology?resource=flashcards',icon:Layers3},
    {title:'Diagrams',description:'Study and practise biological drawings and labels.',route:'biology?resource=drawing',icon:PencilLine},
    {title:'Practice',description:'Test yourself with IB-style Paper 1A, 1B and 2 questions.',route:'biology?resource=practice',icon:ClipboardList},
    {title:'Sources',description:'Find the references behind BioLab’s resources.',route:'biology/sources',icon:LibraryBig}
  ]
};
const labName=(lab:Lab)=>lab==='biology'?'BioLab':'LitLab';
function wasSeen(){try{return seenInSession||localStorage.getItem(SEEN)==='1'}catch{return seenInSession}}
function markSeen(){seenInSession=true;try{localStorage.setItem(SEEN,'1')}catch{/* Session fallback. */}}
const publicRoute=(page:string)=>!/^(admin|contribut|account|auth|access_token=|error=)/i.test(page);
const busy=()=>Boolean(document.querySelector('[data-auth-modal],[data-auth-role-setup],.modal[aria-modal=true]'));
function signedIn(){try{return Boolean(JSON.parse(localStorage.getItem('litlabSupabaseSession')||'null')?.access_token)}catch{return false}}

export function FirstVisitGuideLauncher(){
  return <section className="fv-home-launcher" aria-labelledby="fv-home-title">
    <div className="fv-home-icon"><Compass size={23} aria-hidden="true"/></div>
    <div className="fv-home-copy"><h2 id="fv-home-title">New to IBDPLabs?</h2><p>Discover everything in LitLab and BioLab with a quick, 30-second introduction.</p></div>
    <button type="button" className="fv-guide-trigger" aria-haspopup="dialog" data-first-visit-guide onClick={()=>window.dispatchEvent(new Event(OPEN))}>Open quick intro <ArrowRight size={17} aria-hidden="true"/></button>
  </section>;
}

export default function FirstVisitGuide({page,go}:{page:string;go:(route:string)=>void}){
  const [stage,setStage]=useState<1|2>(1);
  const [lab,setLab]=useState<Lab>('english');
  const dialog=useRef<HTMLDialogElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const navigated=useRef(false);
  const initialFocus=useRef<HTMLElement|null>(null);
  const opened=useRef(false);

  function open(){
    const el=dialog.current;
    if(!el||el.open||busy())return;
    navigated.current=false;
    initialFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    opened.current=true;
    setStage(1);
    setLab(location.hash.startsWith('#biology')?'biology':'english');
    el.showModal();
    el.querySelector('.fv-scroll')?.scrollTo({top:0,behavior:'instant'});
    heading.current?.focus({preventScroll:true});
  }
  function close(){
    markSeen();
    dialog.current?.close();
  }
  function choose(route:string){
    navigated.current=true;
    close();
    go(route);
    requestAnimationFrame(()=>document.getElementById('main')?.focus({preventScroll:true}));
  }
  useEffect(()=>{
    window.addEventListener(OPEN,open);
    return()=>window.removeEventListener(OPEN,open);
  },[]);
  useEffect(()=>{
    if(wasSeen()||opened.current||signedIn()||!publicRoute(page))return;
    const timer=window.setTimeout(()=>{
      if(!wasSeen()&&!signedIn()&&!busy()&&!location.search.includes('code=')&&!location.hash.includes('access_token='))open();
    },450);
    return()=>window.clearTimeout(timer);
  },[page]);
  useEffect(()=>{
    if(dialog.current?.open){
      dialog.current.querySelector('.fv-scroll')?.scrollTo({top:0,behavior:'instant'});
      heading.current?.focus({preventScroll:true});
    }
  },[stage]);
  function onClose(){
    markSeen();
    if(!navigated.current){
      const target=initialFocus.current;
      if(target?.isConnected&&target!==document.body)target.focus({preventScroll:true});
      else document.getElementById('main')?.focus({preventScroll:true});
    }
  }
  return <dialog ref={dialog} className="fv-guide" data-stage={stage} data-first-visit-guide aria-labelledby="fv-guide-title" aria-describedby="fv-introduction" onCancel={event=>{event.preventDefault();close()}} onClose={onClose}>
    <div className="fv-inner">
      <header className="fv-top">
        <div className="fv-brand"><img src="/ibdplabs-logo.avif?v=2" alt="IBDPLabs"/><span className="fv-brand-divider" aria-hidden="true"/><span className="fv-brand-title">Quick intro</span></div>
        <button type="button" className="fv-close" aria-label="Close quick intro" onClick={close}><X size={20}/></button>
      </header>
      <div className="fv-step" aria-label={`Step ${stage} of 2`}><span className="fv-step-track" aria-hidden="true"><i className="active"/><i className={stage===2?'active':''}/></span><span>{stage} of 2</span></div>
      <div className="fv-scroll">
        {stage===1?<div className="fv-intro">
          <h2 id="fv-guide-title" tabIndex={-1} ref={heading}>Welcome to IBDPLabs.</h2>
          <p id="fv-introduction">Your student-made space for IB English and Biology. Choose a subject to discover the tools that can help you study.</p>
          <div className="fv-choices" aria-label="Choose a study space">
            {(['english','biology'] as Lab[]).map(item=>{
              const Icon=item==='biology'?FlaskConical:BookOpen;
              return <button type="button" className="fv-choice" data-lab={item} key={item} aria-pressed={lab===item} onClick={()=>setLab(item)}>
                <span className="fv-choice-top"><span className="fv-lab-icon"><Icon size={24} aria-hidden="true"/></span><span className="fv-choice-radio" aria-hidden="true"/></span>
                <strong>{labName(item)}</strong><span className="fv-choice-subject">{item==='biology'?'IB Biology':'IB English'}</span>
                <small>{item==='biology'?'Learn the syllabus, revise and practise exam questions.':'Understand literature, build analysis skills and prepare for assessments.'}</small>
              </button>
            })}
          </div>
          <p className="fv-navigation-tip">You can explore both subjects in the next step.</p>
        </div>:<>
          <div className="fv-intro">
            <h2 id="fv-guide-title" tabIndex={-1} ref={heading}>Find what you need.</h2>
            <p id="fv-introduction">Pick any resource to start studying, or switch subjects to see what else is available.</p>
          </div>
          <div className="fv-subject-tabs" role="group" aria-label="Explore a study space">
            {(['english','biology'] as Lab[]).map(item=><button key={item} type="button" data-lab={item} aria-pressed={lab===item} onClick={()=>setLab(item)}>{item==='english'?<BookOpen size={17} aria-hidden="true"/>:<FlaskConical size={17} aria-hidden="true"/>}{labName(item)}</button>)}
          </div>
          <section className="fv-lab" data-lab={lab} aria-label={labName(lab)+' resources'}>
            <div className="fv-resource-grid">
              {resources[lab].map(({title,description,route,icon:ResourceIcon})=><button type="button" className="fv-resource" key={route} onClick={()=>choose(route)}>
                <span className="fv-resource-icon"><ResourceIcon size={18} aria-hidden="true"/></span>
                <span className="fv-resource-copy"><strong>{title}</strong><small>{description}</small></span>
                <ArrowRight size={15} className="fv-arrow" aria-hidden="true"/>
              </button>)}
            </div>
            <div className="fv-tip"><Sparkles size={15} aria-hidden="true"/><span><strong>Where to begin:</strong> {lab==='biology'?'Lessons → Cheat Sheets → Flashcards → Practice.':'Start Here → Skills Lab → your next assessment.'}</span></div>
          </section>
          <p className="fv-navigation-tip"><Compass size={15} aria-hidden="true"/><span>Switch subjects anytime using <strong>Study Spaces</strong>. Reopen this intro from Home.</span></p>
        </>}
      </div>
      <footer className="fv-footer">
        <div className="fv-footer-copy">{stage===1?<><strong>No sign-in needed.</strong><span>Explore at your own pace.</span></>:<button type="button" className="fv-back" onClick={()=>setStage(1)}>Back</button>}</div>
        <div className="fv-footer-actions"><button type="button" className="fv-skip" onClick={close}>I’ll explore on my own</button>{stage===1&&<button type="button" className="fv-next" onClick={()=>setStage(2)}>Get started <ArrowRight size={17} aria-hidden="true"/></button>}</div>
      </footer>
    </div>
  </dialog>;
}
