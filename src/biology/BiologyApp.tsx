import CheatSheetsHub from './learning/CheatSheetsHub';
import PracticeHub from './learning/PracticeHub';
import DrawingCatalogue from './learning/drawing-practice/DrawingCatalogue';
import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, FlaskConical, MessageSquare} from 'lucide-react';
import BiologyDashboard from './components/BiologyDashboard';
import CurriculumOverview from './components/CurriculumOverview';
import ResourceNav, {resourceFromHash} from './components/ResourceNav';
import SourcesPanel from './learning/SourcesPanel';
import LessonLoader from './learning/LessonLoader';
import TopicOverview from './components/TopicOverview';
import {topics, themes} from './curriculum/manifest';
import type {Level} from './curriculum/schema';
import {parseBiologyRoute} from './routes';
import {readLevel, saveLevel} from './progress/contract';

export default function BiologyApp({hash}:{hash:string}) {
  const [level,setLevel]=useState<Level>(readLevel);
  const focusRef=useRef<HTMLDivElement>(null);
  const previousHash=useRef(hash);
  const route=parseBiologyRoute(hash);
  const resource=(route.kind==='topic' && route.mode) || resourceFromHash(hash);
  const topic=route.kind==='topic'?topics.find(t=>t.id===route.id):undefined;
  useEffect(()=>{
    if(route.kind==='topic'&&topic){try{localStorage.setItem('ibdplabs:recent-biology:v1',hash)}catch{}}
    const title=route.kind==='topic'&&topic?topic.id+' '+topic.title+(resource==='cheat-sheets'?' · Cheat Sheet':''):route.kind==='theme'?themes[route.id].title:route.kind==='sources'?'Sources':resource==='cheat-sheets'?'Cheat Sheets':'Curriculum';
    document.title='BioLab — '+title+' | IBDPLabs';
    if(previousHash.current!==hash){
      const previousPath=previousHash.current.split('?')[0];
      focusRef.current?.focus({preventScroll:true});
      if(previousPath!==hash.split('?')[0])window.scrollTo({top:0,behavior:'instant'});
      previousHash.current=hash;
    }
  },[hash,topic,route.kind,resource]);
  const missing=route.kind==='not-found'||(route.kind==='topic'&&!topic);
  return <div className="bio-app" data-course-theme={route.kind==='theme'?route.id:topic?.theme} data-resource={route.kind==='sources'?'sources':resource} ref={focusRef} tabIndex={-1}>
    <div className="bio-toolbar">
      {route.kind==='dashboard'?<span className="bio-toolbar-title">Your IB Biology course</span>:<nav aria-label="Biology breadcrumb"><a href="#biology"><FlaskConical size={17} aria-hidden="true"/> BioLab</a><span aria-hidden="true">/</span>{route.kind==='theme'?<span>Theme {route.id}</span>:topic?<><a href={'#biology/theme/'+topic.theme}>Theme {topic.theme}</a><span aria-hidden="true">/</span><span>{topic.id} · {topic.title}</span></>:<span>{route.kind==='sources'?'Sources':'Page not found'}</span>}</nav>}
      <div className="bio-toolbar-actions">
        <button type="button" className="bio-feedback-action" onClick={event=>window.dispatchEvent(new CustomEvent('litlab:open-feedback',{detail:{mode:'feedback',opener:event.currentTarget}}))} aria-label="Give feedback about this BioLab page"><MessageSquare size={16} aria-hidden="true"/>Feedback on this page</button>
      {route.kind!=='sources'&&<fieldset className="bio-level"><legend className="bio-sr-only">Course level</legend>{(['SL','HL'] as Level[]).map(l=><label key={l} title={l==='SL'?'Standard Level':'Higher Level'}><input type="radio" name="biology-level" value={l} checked={level===l} onChange={()=>{setLevel(l);saveLevel(l)}}/><span>{l}<span className="bio-level-long"> · {l==='SL'?'Standard':'Higher'}</span></span></label>)}</fieldset>}
      </div>
    </div>
    {missing?<section className="bio-empty"><span className="bio-eyebrow">PAGE NOT FOUND</span><h1>That topic isn’t on this map.</h1><p>Check the topic code or return to the curriculum.</p><a className="bio-primary" href="#biology"><ArrowLeft size={18} aria-hidden="true"/>All themes</a></section>
    :route.kind==='sources'?<><ResourceNav active="sources"/><SourcesPanel/></>
    :route.kind==='topic'&&topic?route.mode&&topic.lessonId?<LessonLoader topic={topic} level={level} mode={route.mode} hash={hash}/>:<TopicOverview topic={topic} level={level} hash={hash}/>
    :route.kind==='theme'&&resource==='cheat-sheets'?<><ResourceNav active={resource} theme={route.id}/><CheatSheetsHub key={route.id} theme={route.id} level={level}/></>
    :route.kind==='theme'?<>{resource!=='flashcards'&&<><a className="bio-back" href="#biology"><ArrowLeft size={16} aria-hidden="true"/>All themes</a><header className={'bio-theme-intro bio-theme-intro-'+route.id}><span className="bio-kicker">THEME {route.id} · IB BIOLOGY</span><h1>{themes[route.id].title}</h1><p>{themes[route.id].description}</p></header></>}<ResourceNav active={resource} theme={route.id}/>{resource==='practice'?<PracticeHub key={hash} theme={route.id} level={level} hash={hash}/>:resource==='drawing'?<DrawingCatalogue key={route.id} theme={route.id} level={level}/>:<CurriculumOverview key={route.id} theme={route.id} level={level} resource={resource}/>}</>
    :<BiologyDashboard level={level} hash={hash}/>}
    <div className="bio-disclaimer">BioLab is an independent student-made educational resource by IBDPLabs. It is not affiliated with or endorsed by the International Baccalaureate Organization.</div>
  </div>;
}
