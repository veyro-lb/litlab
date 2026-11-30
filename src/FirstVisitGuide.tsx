import {useEffect, useRef} from 'react';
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
    <button type="button" className="fv-guide-trigger" aria-haspopup="dialog" data-first-visit-guide onClick={()=>window.dispatchEvent(new Event(OPEN))}>Open quick tour <ArrowRight size={17} aria-hidden="true"/></button>
  </section>;
}

export default function FirstVisitGuide({page,go}:{page:string;go:(route:string)=>void}){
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
  function onClose(){
    markSeen();
    if(!navigated.current){
      const target=initialFocus.current;
      if(target?.isConnected&&target!==document.body)target.focus({preventScroll:true});
      else document.getElementById('main')?.focus({preventScroll:true});
    }
  }
  return <dialog ref={dialog} className="fv-guide" data-first-visit-guide aria-labelledby="fv-guide-title" aria-describedby="fv-introduction" onCancel={event=>{event.preventDefault();close()}} onClose={onClose}>
    <div className="fv-inner">
      <header className="fv-top">
        <div className="fv-brand"><img src="/ibdplabs-logo.avif?v=2" alt="IBDPLabs"/><span>QUICK TOUR</span></div>
        <button type="button" className="fv-close" aria-label="Close quick tour" onClick={close}><X size={20}/></button>
      </header>
      <div className="fv-scroll">
        <div className="fv-intro">
          <span className="fv-kicker"><Sparkles size={15} aria-hidden="true"/> Your study spaces, at a glance</span>
          <h2 id="fv-guide-title" tabIndex={-1} ref={heading}>Welcome to IBDPLabs.</h2>
          <p id="fv-introduction">Created by IB students, for IB students. Explore both subjects below and select any resource to start studying right away.</p>
          <div className="fv-jumps" aria-label="Jump to a subject">
            {(['english','biology'] as Lab[]).map(lab=><button key={lab} type="button" data-lab={lab} onClick={()=>document.getElementById('fv-section-'+lab)?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}>{lab==='english'?<BookOpen size={14} aria-hidden="true"/>:<FlaskConical size={14} aria-hidden="true"/>}{labName(lab)} <span>{resources[lab].length} sections</span></button>)}
          </div>
        </div>
        <div className="fv-labs">
          {(['english','biology'] as Lab[]).map(lab=>{
            const Icon=lab==='biology'?FlaskConical:BookOpen;
            return <section className="fv-lab" data-lab={lab} id={'fv-section-'+lab} key={lab} aria-labelledby={'fv-label-'+lab}>
              <header className="fv-lab-head">
                <span className="fv-lab-icon"><Icon size={23} aria-hidden="true"/></span>
                <div><h3 id={'fv-label-'+lab}>{labName(lab)}</h3><p>{lab==='biology'?'IB Biology · Learn, revise and practise':'IB English · Read, analyse and prepare'}</p></div>
              </header>
              <div className="fv-resource-grid">
                {resources[lab].map(({title,description,route,icon:ResourceIcon})=><button type="button" className="fv-resource" key={route} onClick={()=>choose(route)}>
                  <span className="fv-resource-icon"><ResourceIcon size={17} aria-hidden="true"/></span>
                  <span className="fv-resource-copy"><strong>{title}</strong><small>{description}</small></span>
                  <ArrowRight size={15} className="fv-arrow" aria-hidden="true"/>
                </button>)}
              </div>
              <div className="fv-tip"><Sparkles size={15} aria-hidden="true"/><span><strong>Where to begin:</strong> {lab==='biology'?'Lessons → Cheat Sheets → Flashcards → Practice.':'Start Here → Skills Lab → your next assessment.'}</span></div>
            </section>;
          })}
        </div>
        <p className="fv-navigation-tip"><Compass size={15} aria-hidden="true"/><span>Switch subjects anytime using <strong>Study Spaces</strong> at the top of the website. Use Home to find this tour again.</span></p>
      </div>
      <footer className="fv-footer">
        <div className="fv-footer-copy"><strong>Ready when you are.</strong><span>No sign-in needed · Open any resource or skip the tour.</span></div>
        <button type="button" className="fv-skip" onClick={close}>I’ll explore on my own <ArrowRight size={17} aria-hidden="true"/></button>
      </footer>
    </div>
  </dialog>;
}
