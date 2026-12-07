import CheatSheetsHub from '../learning/CheatSheetsHub';
import PracticeHub from '../learning/PracticeHub';
import DrawingCatalogue from '../learning/drawing-practice/DrawingCatalogue';
import {ArrowRight, BookOpen, FlaskConical, Layers3, FileText, Search} from 'lucide-react';
import type {Level} from '../curriculum/schema';
import {topics, visibleTopics, visibleUnderstandings} from '../curriculum/manifest';
import CurriculumOverview from './CurriculumOverview';
import ResourceNav, {resourceFromHash} from './ResourceNav';

export default function BiologyDashboard({level,hash}:{level:Level;hash:string}) {
  const resource = resourceFromHash(hash);
  const available = visibleTopics(level).filter(topic => Boolean(topic.lessonId));
  const starter = available.find(topic => visibleUnderstandings(topic,level).length > 0);
  let recent:{route:string;topic:typeof topics[number]}|undefined;
  try{const route=localStorage.getItem('ibdplabs:recent-biology:v1')||'';const match=/^biology\/topic\/([A-D][1-4]\.\d+)(?:\/|\?|$)/.exec(route);const topic=available.find(t=>t.id===match?.[1]);if(topic)recent={route,topic}}catch{}
  const lessonCount = topics.filter(topic => Boolean(topic.lessonId)).length;
  const focusSearch = () => document.querySelector('[data-biology-host]')?.shadowRoot?.querySelector<HTMLInputElement>('#bio-topic-search')?.focus();
  const openTopics = () => document.querySelector('[data-biology-host]')?.shadowRoot?.querySelector('#bio-topic-browser')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  if(resource==='practice')return <>
    <ResourceNav active={resource}/>
    <PracticeHub key={hash} level={level} hash={hash}/>
  </>;
  if(resource==='cheat-sheets')return <>
    <ResourceNav active={resource}/>
    <CheatSheetsHub level={level}/>
  </>;
  if(resource==='flashcards')return <>
    <ResourceNav active={resource}/>
    <CurriculumOverview level={level} resource={resource}/>
  </>;
  return <>
    <header className="bio-task-heading"><h1>{resource==='drawing'?'Practice biological diagrams':'What are you studying today?'}</h1><p>Choose a study goal or find a topic in the curriculum.</p></header>
    <ResourceNav active={resource}/>
    {resource==='learn'&&<section className="bio-quick-panel bio-task-grid" aria-label="Study goals">
      <button type="button" className="bio-quick-item" onClick={openTopics}><span className="bio-quick-icon"><BookOpen size={20}/></span><span><strong>Learn a topic</strong><small>Explore the syllabus and explanations</small></span><ArrowRight size={16}/></button>
      <a className="bio-quick-item" href="#biology?resource=cheat-sheets"><span className="bio-quick-icon"><FileText size={20}/></span><span><strong>Revise key concepts</strong><small>Cheat sheets and exam tips</small></span><ArrowRight size={16}/></a>
      <a className="bio-quick-item" href="#biology?resource=flashcards"><span className="bio-quick-icon"><Layers3 size={20}/></span><span><strong>Test your memory</strong><small>Active recall with flashcards</small></span><ArrowRight size={16}/></a>
      <a className="bio-quick-item" href="#biology?resource=practice"><span className="bio-quick-icon"><FlaskConical size={20}/></span><span><strong>Prepare for exams</strong><small>Paper 1A, 1B and 2 questions</small></span><ArrowRight size={16}/></a>
    </section>}
    {resource==='learn'&&<section className="bio-task-resume"><h2>Continue studying</h2>{recent?<a className="bio-quick-item" href={'#'+recent.route}><span className="bio-quick-icon"><BookOpen size={20}/></span><span><strong>{recent.topic.id} · {recent.topic.title}</strong><small>Return to your last topic</small></span><ArrowRight size={16}/></a>:starter?<a className="bio-quick-item" href={'#biology/topic/'+starter.id+'/learn?understanding='+visibleUnderstandings(starter,level)[0].id}><span className="bio-quick-icon"><BookOpen size={20}/></span><span><strong>Begin a lesson</strong><small>{starter.id} · {starter.title}</small></span><ArrowRight size={16}/></a>:null}</section>}
    {resource==='drawing'?<DrawingCatalogue level={level}/>:<CurriculumOverview level={level} resource={resource}/>}
    <details className="bio-course-info"><summary><Layers3 size={16} aria-hidden="true"/> About this course</summary><p>{lessonCount} topics have published lessons. Use the course-level selector to see the content for SL or HL.</p></details>
  </>;
}
