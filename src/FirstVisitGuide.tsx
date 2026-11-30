import {useEffect, useRef, useState} from 'react';
import {ArrowRight, BookOpen, Check, ClipboardList, Compass, FileText, FlaskConical, Layers3, LibraryBig, Mic2, PencilLine, Search, Sparkles, X} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import './first-visit-guide.css';

type Lab = 'english' | 'biology';
type Resource = {title:string; description:string; route:string; icon:LucideIcon};
const SEEN='ibdplabs:first-visit-guide:v1';
let seenInSession=false;
const resources:Record<Lab,Resource[]> = {
  english:[
    {title:'Start Here',description:'Learn analysis, authorial choices and the foundations of DP English.',route:'start',icon:Compass},
    {title:'Papers',description:'Explore Paper 1 unseen analysis and Paper 2 literary comparison.',route:'papers',icon:FileText},
    {title:'Individual Oral',description:'Develop a global issue, analyse extracts and rehearse with the timer.',route:'io',icon:Mic2},
    {title:'Books',description:'Explore literary works, themes, characters and poetry guides.',route:'books',icon:LibraryBig},
    {title:'Essays',description:'Find guidance for the Extended Essay and the HL Essay.',route:'essays',icon:PencilLine},
    {title:'Skills Lab',description:'Practise thesis writing, close analysis and stronger paragraphs.',route:'skills',icon:FlaskConical},
    {title:'Toolkit',description:'Find useful literary terms and explore insightful analysis.',route:'glossary',icon:Search}
  ],
  biology:[
    {title:'Lessons',description:'Explore the four syllabus themes. Choose SL or HL and find any topic.',route:'biology',icon:BookOpen},
    {title:'Cheat Sheets',description:'Preview or download topic summaries for focused revision.',route:'biology?resource=cheat-sheets',icon:FileText},
    {title:'Flashcards',description:'Recall key concepts and definitions, then flip to check your answer.',route:'biology?resource=flashcards',icon:Layers3},
    {title:'Diagrams',description:'Review biological drawings, labels and drawing practice.',route:'biology?resource=drawing',icon:PencilLine},
    {title:'Practice',description:'Choose IB-style Paper 1A, Paper 1B or Paper 2 questions.',route:'biology?resource=practice',icon:ClipboardList},
    {title:'Sources',description:'Find the references behind the learning resources.',route:'biology/sources',icon:LibraryBig}
  ]
};
const labName=(lab:Lab)=>lab==='biology'?'BioLab':'LitLab';
function wasSeen(){try{return seenInSession||localStorage.getItem(SEEN)==='1'}catch{return seenInSession}}
function markSeen(){seenInSession=true;try{localStorage.setItem(SEEN,'1')}catch{/* Session fallback. */}}
const publicRoute=(page:string)=>!/^(admin|contribut|account|auth)/i.test(page);

export default function FirstVisitGuide({biology,page,go}:{biology:boolean;page:string;go:(route:string)=>void}){
  const [lab,setLab]=useState<Lab>(biology?'biology':'english');
  const [stage,setStage]=useState<'welcome'|'resources'>('welcome');
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const navigated=useRef(false);
  const initialFocus=useRef<HTMLElement|null>(null);
  const opened=useRef(false);

  function open(){
    const el=dialog.current;
    if(!el||el.open)return;
    navigated.current=false;
    initialFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    setLab(biology?'biology':'english');
    setStage('welcome');
    opened.current=true;
    el.showModal();
    requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));
  }
  function close(){
    markSeen();
    dialog.current?.close();
  }
  function choose(route:string){
    navigated.current=true;
    close();
    go(route);
  }
  useEffect(()=>{
    if(wasSeen()||opened.current||!publicRoute(page))return;
    // Do not compete with an existing authentication dialog or a callback.
    const timer=window.setTimeout(()=>{
      if(!wasSeen()&&!document.querySelector('[data-auth-modal]')&&!location.search.includes('code='))open();
    },450);
    return()=>window.clearTimeout(timer);
  },[page,biology]);
  useEffect(()=>{
    if(dialog.current?.open)heading.current?.focus({preventScroll:true});
  },[stage]);
  function onClose(){
    markSeen();
    if(!navigated.current){
      const target=initialFocus.current;
      if(target?.isConnected&&target!==document.body)target.focus({preventScroll:true});
      else trigger.current?.focus({preventScroll:true});
    }
  }
  const LabIcon=lab==='biology'?FlaskConical:BookOpen;
  return <>
    <button ref={trigger} type="button" className="fv-guide-trigger" onClick={open} aria-haspopup="dialog" data-first-visit-guide><Compass size={16} aria-hidden="true"/><span>Quick tour</span></button>
    <dialog ref={dialog} className="fv-guide" data-lab={lab} data-first-visit-guide aria-labelledby="fv-guide-title" onCancel={event=>{event.preventDefault();close()}} onClose={onClose}>
      <div className="fv-inner">
        <header className="fv-top">
          <div className="fv-brand"><img src="/ibdplabs-logo.avif?v=2" alt="IBDPLabs"/><span>QUICK GUIDE</span></div>
          <button type="button" className="fv-close" aria-label="Close quick guide" onClick={close}><X size={20}/></button>
        </header>
        <div className="fv-progress" aria-label={stage==='welcome'?'Step 1 of 2':'Step 2 of 2'}><i/><i className={stage==='resources'?'active':''}/></div>
        {stage==='welcome'?<>
          <div className="fv-intro">
            <span className="fv-kicker"><Sparkles size={15} aria-hidden="true"/> A quick introduction</span>
            <h2 id="fv-guide-title" tabIndex={-1} ref={heading}>Welcome to IBDPLabs.</h2>
            <p>Student-made study spaces for IB English and Biology. Find the resources you need and make your next study session easier.</p>
          </div>
          <div className="fv-choices" aria-label="Choose a study space">
            {(['english','biology'] as Lab[]).map(item=>{
              const Icon=item==='biology'?FlaskConical:BookOpen;
              return <button type="button" className="fv-lab-card" key={item} data-choice={item} aria-pressed={lab===item} onClick={()=>setLab(item)}>
                <span className="fv-lab-icon"><Icon size={25} aria-hidden="true"/></span>
                <span className="fv-lab-copy"><strong>{labName(item)}</strong><small>{item==='biology'?'IB Biology':'IB English'}</small><span>{item==='biology'?'Lessons, revision and exam practice.':'Literature, analysis and assessment skills.'}</span></span>
                <span className="fv-selected">{lab===item&&<Check size={15} aria-hidden="true"/>}</span>
              </button>
            })}
          </div>
          <div className="fv-actions">
            <button type="button" className="fv-quiet" onClick={close}>Explore on my own</button>
            <button type="button" className="fv-primary" onClick={()=>setStage('resources')}>Get started <ArrowRight size={18} aria-hidden="true"/></button>
          </div>
          <p className="fv-footnote">No sign-in needed · About 30 seconds · Skip anytime</p>
        </>:<>
          <div className="fv-tabs" aria-label="Study space">
            <button type="button" aria-pressed={lab==='english'} onClick={()=>setLab('english')}><BookOpen size={16} aria-hidden="true"/>LitLab</button>
            <button type="button" aria-pressed={lab==='biology'} onClick={()=>setLab('biology')}><FlaskConical size={16} aria-hidden="true"/>BioLab</button>
          </div>
          <div className="fv-intro fv-intro-compact">
            <span className="fv-kicker"><LabIcon size={16} aria-hidden="true"/> {labName(lab)} at a glance</span>
            <h2 id="fv-guide-title" tabIndex={-1} ref={heading}>What would you like to do?</h2>
            <p>Pick any resource to jump straight in. You can always switch labs using the Study Spaces menu.</p>
          </div>
          <div className="fv-resource-grid" key={lab}>
            {resources[lab].map(({title,description,route,icon:Icon})=><button type="button" className="fv-resource" key={route} onClick={()=>choose(route)}>
              <span className="fv-resource-icon"><Icon size={19} aria-hidden="true"/></span>
              <span className="fv-resource-copy"><strong>{title}</strong><small>{description}</small></span>
              <ArrowRight size={16} className="fv-arrow" aria-hidden="true"/>
            </button>)}
          </div>
          <div className="fv-tip"><Sparkles size={17} aria-hidden="true"/><span><strong>Try this:</strong> {lab==='biology'?'Choose your SL/HL level, learn a topic, revise with cheat sheets, recall with flashcards, then practise.':'Start with the foundations, build your analysis skills, then use the guides for your next assessment.'}</span></div>
          <div className="fv-actions">
            <button type="button" className="fv-quiet" onClick={()=>setStage('welcome')}>Back</button>
            <button type="button" className="fv-primary" onClick={()=>choose(lab==='biology'?'biology':'home')}>Explore {labName(lab)} <ArrowRight size={18} aria-hidden="true"/></button>
          </div>
          <p className="fv-footnote">Find this guide again using Quick tour next to Study Spaces.</p>
        </>}
      </div>
    </dialog>
  </>;
}
