import './contributor-state-guide.css';
import {revealStudentWorkspaceSection,showStudentWorkspaceTab,syncStudentWorkspaceTabs} from './contributor-student-workspace';
import {contributionsForSubject} from './contributor-subject';

type ContributorRole=''|'student'|'teacher';
type SubjectRecord={topics?:string;contribution_subject?:string;source_page?:string};
type WorkspaceRow=SubjectRecord&{id:string;contribution_type?:string;status?:string;applicant_type?:string;documents?:unknown[];reviews?:unknown[];revisions?:Array<{status?:string}>;tasks?:Array<{status?:string}>};
type Assignment=SubjectRecord&{application_id?:string;documents?:unknown[];reviews?:unknown[];status?:string};
type WorkspaceEvent={selectedId?:string;workspaces?:WorkspaceRow[];assignments?:Assignment[]};
type SectionAction='application'|'messages';
type SectionLink={label:string;key:string;target?:HTMLElement|null;locked?:boolean;reason?:string;action?:SectionAction};
type Tone='neutral'|'waiting'|'action'|'success'|'closed';
type StudentFlow='not-applied'|'pending'|'closed'|'working'|'submitted'|'revision'|'waiting-teacher'|'waiting-admin'|'completed';
type TeacherFlow='not-applied'|'pending'|'closed'|'application-update'|'review-needed'|'waiting-student'|'caught-up'|'ready';

let selectedId='';
let workspaces:WorkspaceRow[]=[];
let assignments:Assignment[]=[];
let scheduled=false;
let timer=0;
let observer:MutationObserver|null=null;
let scrollScheduled=false;
let toastTimer=0;
let selectedSection='';
let selectedSectionTop=0;
const guideButtonMarkup=new WeakMap<HTMLButtonElement,string>();
let measuredGuide:HTMLElement|null=null;
const headerSizes=new ResizeObserver(updateScrollOffset);

function route(){return location.hash.replace(/^#/,'').split('#')[0].split('?')[0]||'home'}
function page(){return document.querySelector<HTMLElement>('.ll-contrib-page')}
function root(){return document.getElementById('ll-contributor-root')}
function workspace(){return document.querySelector<HTMLElement>('[data-contributor-workspace]')}
function current(){
  const rows=contributionsForSubject(workspaces);
  return rows.find(row=>row.id===selectedId)||rows[0]||null;
}
function esc(value:unknown){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]||ch))}
function text(el:Element|null|undefined){return (el?.textContent||'').replace(/\s+/g,' ').trim().toLowerCase()}
function role():ContributorRole{
  const value=root()?.dataset.contributorAccountRole||'';
  if(value==='student'||value==='teacher')return value;
  const app=current();
  if(app?.applicant_type==='student'||app?.applicant_type==='teacher')return app.applicant_type;
  const selected=document.querySelector<HTMLInputElement>('#ll-contributor-form input[name="applicant_type"]:checked')?.value||'';
  return selected==='student'||selected==='teacher'?selected:'';
}
function visible<T extends HTMLElement>(el:T|null|undefined):el is T{return Boolean(el&&el.isConnected&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden')}
function first<T extends HTMLElement>(selector:string,scope:ParentNode=document){return Array.from(scope.querySelectorAll<T>(selector)).find(visible)||null}
function stableKey(value:string){return value.toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'')||'section'}
function ensureId(el:HTMLElement,key:string){
  if(!el.id){
    const id=`ll-contributor-section-${stableKey(key)}`;
    const existing=document.getElementById(id);
    if(existing&&existing!==el)existing.removeAttribute('id');
    el.id=id;
  }
  el.dataset.contributorTocTarget='true';
  return el.id;
}
function closestSection(el:HTMLElement|null){return el?.closest<HTMLElement>('.ll-workspace-card,.ll-contrib-section,.ll-teacher-assignment,section,article')||el}
function cardByHeading(host:HTMLElement,needle:string){return Array.from(host.querySelectorAll<HTMLElement>('.ll-workspace-card')).find(card=>text(card.querySelector('h2,h3,h4')).includes(needle))||null}
function statusSection(host:HTMLElement){return first<HTMLElement>('[data-dashboard-overview],[data-review-lifecycle-path],.ll-workspace-status,.ll-workspace-timeline,.ll-workspace-head',host)}
function applicationSection(){return document.querySelector<HTMLElement>('#contribute-apply')}
function heroSection(){return document.querySelector<HTMLElement>('.ll-contrib-hero')}
function rolesSection(){return document.querySelector<HTMLElement>('.ll-contrib-role-grid')?.closest<HTMLElement>('.ll-contrib-section')||null}
function casSection(){return document.querySelector<HTMLElement>('#contribute-cas')}
function journeySection(host:HTMLElement){return host.querySelector<HTMLElement>('[data-v3-journey]')}
function orientationSection(host:HTMLElement){return host.querySelector<HTMLElement>('[data-v3-standard]')}
function projectSection(host:HTMLElement){return first<HTMLElement>('.ll-workspace-brief,.ll-workspace-wait',host)}
function tasksSection(host:HTMLElement){return closestSection(host.querySelector<HTMLElement>('.ll-task-list'))||cardByHeading(host,'tasks & progress')}
function revisionsSection(host:HTMLElement){return closestSection(host.querySelector<HTMLElement>('.ll-revision-list'))||cardByHeading(host,'revision requests')}
function openRevision(host:HTMLElement){return first<HTMLElement>('.ll-revision.open',host)}
function promotion(app:WorkspaceRow|null){return app?.contribution_type==='promotion'}
function submissionSection(host:HTMLElement,app:WorkspaceRow|null){
  return first<HTMLElement>(promotion(app)?'[data-promotion-submission-page]':'[data-docx-upload-session],.ll-workspace-docs',host);
}
function activeUpload(host:HTMLElement){return first<HTMLElement>('.ll-docx-form:not(.is-lifecycle-locked)',host)}
function feedbackSection(host:HTMLElement){
  return first<HTMLElement>('[data-student-teacher-feedback],.ll-promotion-review-summary',host);
}
function updatesSection(host:HTMLElement){return first<HTMLElement>('[data-dashboard-updates]',host)}
function resourcesSection(){return first<HTMLElement>('[data-v3-public-tools]')}
function panelLink(list:SectionLink[],label:string,target:HTMLElement|null,key:string){
  // Closed disclosure contents have no visible box. Its summary is still reachable.
  const panel=target?.closest<HTMLDetailsElement>('details:not([open])');
  addOpen(list,label,panel||target,key);
}
function evidenceSection(host:HTMLElement){return host.querySelector<HTMLElement>('[data-clarity-evidence-primary],[data-v3-evidence]')||document.querySelector<HTMLElement>('[data-clarity-evidence-primary]')}
function historySection(host:HTMLElement){return first<HTMLElement>('[data-v3-history],[data-contributor-completion-archive]',host)||first<HTMLElement>('[data-my-contributions]')}
function impactSection(host:HTMLElement){return host.querySelector<HTMLElement>('[data-v3-impact]')}
function completionSection(host:HTMLElement){return host.querySelector<HTMLElement>('[data-lifecycle-complete-card],[data-contributor-completion-archive],.ll-recognition')}
function reviewPath(host:HTMLElement){return host.querySelector<HTMLElement>('[data-review-lifecycle-path]')}
function lifecycleLock(host:HTMLElement){return host.querySelector<HTMLElement>('[data-lifecycle-lock]')}
function teacherZone(host:HTMLElement){return first<HTMLElement>('[data-teacher-student-roster],[data-teacher-student-browser],.ll-teacher-zone,[data-teacher-mentor-dashboard]',host)}
function teacherCards(host:HTMLElement){return Array.from(host.querySelectorAll<HTMLElement>('.ll-teacher-assignment')).filter(visible)}
function activeTeacherReview(host:HTMLElement){
  return teacherCards(host).find(card=>{
    const form=card.querySelector<HTMLFormElement>('form[data-teacher-review],form.ll-review-form');
    const submit=form?.querySelector<HTMLButtonElement>('button[type="submit"]');
    return visible(form)&&Boolean(submit&&!submit.disabled);
  })||null;
}
function activeTeacherReviewForm(host:HTMLElement){return activeTeacherReview(host)?.querySelector<HTMLFormElement>('form[data-teacher-review],form.ll-review-form')||null}
function teacherHistory(host:HTMLElement){
  const history=first<HTMLElement>('.ll-review-history',host);
  return history?.closest<HTMLElement>('[data-clarity-group="teacher-review-history"],.ll-workspace-card,.ll-teacher-assignment')||history;
}
function hasTeacherDocument(host:HTMLElement){return teacherCards(host).some(card=>Boolean(card.querySelector('[data-download-doc]')))}
function documentCount(app:WorkspaceRow|null){return Array.isArray(app?.documents)?app!.documents!.length:0}
function activeStudentContribution(){return contributionsForSubject(workspaces).find(row=>row.applicant_type==='student'&&!['completed','declined'].includes(String(row.status||'').toLowerCase()))||null}

function addOpen(list:SectionLink[],label:string,target:HTMLElement|null|undefined,key:string){
  if(!visible(target)||list.some(item=>item.key===key||item.target===target))return;
  list.push({label,key,target});
}
function addLocked(list:SectionLink[],label:string,key:string,reason:string){
  if(list.some(item=>item.key===key))return;
  list.push({label,key,locked:true,reason});
}
function addAction(list:SectionLink[],label:string,key:string,action:SectionAction){
  if(list.some(item=>item.key===key))return;
  list.push({label,key,action});
}
function addOpenOrLocked(list:SectionLink[],label:string,target:HTMLElement|null|undefined,key:string,reason:string){
  if(visible(target))addOpen(list,label,target,key);else addLocked(list,label,key,reason);
}
function addStudentApplication(list:SectionLink[]){
  const active=activeStudentContribution();
  if(active){
    addLocked(list,'Application','application','Finish your current contribution before starting another. A new Student application unlocks after the active contribution is completed.');
    return;
  }
  addAction(list,'Application','application','application');
}

function studentFlow(host:HTMLElement,app:WorkspaceRow|null):StudentFlow{
  if(!app)return 'not-applied';
  const status=String(app.status||'').toLowerCase();
  if(status==='new')return 'pending';
  if(status==='declined')return 'closed';
  if(status==='completed'||visible(completionSection(host)))return 'completed';
  if(openRevision(host))return 'revision';
  const path=text(reviewPath(host));const lock=text(lifecycleLock(host));
  if(path.includes('with litlab admin')||path.includes('final review')||lock.includes('with litlab admin'))return 'waiting-admin';
  if(path.includes('waiting for teacher')||path.includes('teacher response')||lock.includes('with your teacher')||(lock.includes('with ')&&lock.includes('teacher')))return 'waiting-teacher';
  if(documentCount(app)>0&&!activeUpload(host))return 'submitted';
  if(documentCount(app)>0&&(status==='accepted'||status==='reviewing'))return 'submitted';
  return 'working';
}
function teacherFlow(host:HTMLElement,app:WorkspaceRow|null):TeacherFlow{
  if(!app&&!contributionsForSubject(assignments).length)return 'not-applied';
  const status=String(app?.status||'').toLowerCase();
  if(status==='new')return 'pending';
  if(status==='declined')return 'closed';
  if(status==='reviewing'&&openRevision(host))return 'application-update';
  if(activeTeacherReview(host))return 'review-needed';
  const cards=teacherCards(host);
  if(cards.length||contributionsForSubject(assignments).length){
    if(!hasTeacherDocument(host))return 'waiting-student';
    return 'caught-up';
  }
  return 'ready';
}
function flowInfo(activeRole:ContributorRole,host:HTMLElement|null,app:WorkspaceRow|null):{label:string;tone:Tone;flow:string}{
  if(!activeRole)return {label:'Contributor page',tone:'neutral',flow:'page'};
  if(!host)return {label:activeRole==='teacher'?'Teacher reviewer':'Student contributor',tone:'neutral',flow:'loading'};
  if(activeRole==='student'){
    const flow=studentFlow(host,app);const count=documentCount(app);
    if(flow==='not-applied')return {label:'Student · ready to apply',tone:'neutral',flow};
    if(flow==='pending')return {label:'Student · application under review',tone:'waiting',flow};
    if(flow==='closed')return {label:'Student · application closed',tone:'closed',flow};
    if(flow==='working')return {label:count?'Student · contribution in progress':'Student · active contribution',tone:'action',flow};
    if(flow==='submitted')return {label:`Student · ${count} submission${count===1?'':'s'} in review`,tone:'waiting',flow};
    if(flow==='revision')return {label:'Student · revision requested',tone:'action',flow};
    if(flow==='waiting-teacher')return {label:'Student · waiting for teacher review',tone:'waiting',flow};
    if(flow==='waiting-admin')return {label:'Student · final LitLab review',tone:'waiting',flow};
    return {label:'Student · contribution completed',tone:'success',flow};
  }
  const flow=teacherFlow(host,app);
  if(flow==='not-applied')return {label:'Teacher · ready to apply',tone:'neutral',flow};
  if(flow==='pending')return {label:'Teacher · application under review',tone:'waiting',flow};
  if(flow==='closed')return {label:'Teacher · application closed',tone:'closed',flow};
  if(flow==='application-update')return {label:'Teacher · application update needed',tone:'action',flow};
  if(flow==='review-needed')return {label:'Teacher · student review needed',tone:'action',flow};
  if(flow==='waiting-student')return {label:'Teacher · waiting for student DOCX',tone:'waiting',flow};
  if(flow==='caught-up')return {label:'Teacher · assigned reviews caught up',tone:'waiting',flow};
  return {label:'Teacher · approved and ready',tone:'success',flow};
}

function genericSections(){
  const links:SectionLink[]=[];
  addOpen(links,'Overview',heroSection(),'overview');
  addOpen(links,'Roles',rolesSection(),'roles');
  addOpen(links,'How it works',casSection(),'cas');
  addAction(links,'Apply','application','application');
  return links;
}
function studentSections(host:HTMLElement,app:WorkspaceRow|null){
  const links:SectionLink[]=[];const flow=studentFlow(host,app);
  if(flow==='not-applied'){
    addOpen(links,'Overview',heroSection(),'overview');
    addOpen(links,'How it works',casSection(),'cas');
    addStudentApplication(links);
    return links;
  }

  addOpen(links,'Overview',statusSection(host)||first<HTMLElement>('[data-my-contributions]'),'overview');
  addStudentApplication(links);
  addOpenOrLocked(links,'Progress',journeySection(host),'journey','Your contributor journey is still loading.');
  addOpenOrLocked(links,'Guidelines',orientationSection(host),'orientation','The contributor orientation is still loading.');

  if(flow==='pending'){
    addLocked(links,'Project','project','Available after the IBDPLabs team approves your application.');
    addLocked(links,'Tasks','tasks','Tasks are assigned after approval.');
    addLocked(links,'Submission','submission','Word submission is locked while your application is awaiting approval.');
    addLocked(links,'Teacher feedback','teacher-feedback','Feedback appears after approved work is submitted and reviewed.');
    addLocked(links,'Completion','completion','Completion becomes available after the contribution workflow is finished.');
    if(app?.id)addAction(links,'Messages','messages','messages');
    return links;
  }
  if(flow==='closed'){
    addLocked(links,'Project','project','This application is closed.');
    addLocked(links,'Tasks','tasks','This application is closed.');
    addLocked(links,'Submission','submission','This application is closed, so new submissions are disabled.');
    addOpenOrLocked(links,'History',historySection(host),'history','No saved contribution history is available yet.');
    if(app?.id)addAction(links,'Messages','messages','messages');
    return links;
  }

  addOpenOrLocked(links,'Project brief',projectSection(host),'project','The IBDPLabs team is still preparing the project brief.');
  if(app?.tasks?.length||host.querySelector('.ll-task-list .ll-task'))panelLink(links,'Tasks',tasksSection(host),'tasks');
  if(app?.revisions?.length||host.querySelector('.ll-revision-list .ll-revision'))panelLink(links,'Revisions',revisionsSection(host),'revisions');

  const submission=submissionSection(host,app);
  if(promotion(app)){
    addOpenOrLocked(links,flow==='completed'?'Submitted evidence':'Submit evidence',submission,'submission','The outreach evidence area is loading.');
  }else if(flow!=='completed'&&activeUpload(host)){
    addOpen(links,flow==='revision'?'Submit revision':'Submit work',submission,'submission');
  }else if(documentCount(app)){
    addOpen(links,'Submitted work',submission,'submission');
  }else{
    addLocked(links,'Submit work','submission','Upload opens once your project and required steps are approved.');
  }

  const revision = openRevision(host);
  if(revision && !visible(feedbackSection(host))) {
    const target = revisionsSection(host);
    const index = links.findIndex(item => item.key === 'revisions');
    if (index >= 0) links.splice(index, 1);
    addOpen(links,'Requested changes',target,'teacher-feedback');
  }
  else if(visible(feedbackSection(host)))addOpen(links,promotion(app)?'Supervisor feedback':'Feedback',feedbackSection(host),'teacher-feedback');
  else if(flow==='completed')addLocked(links,'Teacher feedback','teacher-feedback','No teacher feedback record is available for this contribution.');
  else addLocked(links,'Teacher feedback','teacher-feedback',flow==='waiting-teacher'?'Your teacher has not submitted feedback yet.':'Teacher notes and grades appear here after a teacher review.');

  if(!promotion(app)&&visible(evidenceSection(host)))addOpen(links,'Evidence',evidenceSection(host),'evidence');
  else if(flow!=='completed')addLocked(links,'Evidence','evidence','Evidence tools are not available at this stage.');

  addOpen(links,'Reflections',first<HTMLElement>('[data-v3-reflections]',host),'reflections');
  if(flow==='completed'){
    addOpenOrLocked(links,'Completion record',completionSection(host),'completion','The completion record is loading.');
    addOpenOrLocked(links,'History',historySection(host),'history','The contribution history is loading.');
    if(visible(impactSection(host)))addOpen(links,'Impact',impactSection(host),'impact');
  }else addLocked(links,'Completion','completion',flow==='waiting-admin'?'Available after LitLab finishes final review.':'Available after the contribution is fully approved and completed.');
  if(app?.id)addAction(links,'Messages','messages','messages');
  return links;
}
function teacherSections(host:HTMLElement,app:WorkspaceRow|null){
  const links:SectionLink[]=[];const flow=teacherFlow(host,app);
  if(flow==='not-applied'){
    addOpen(links,'Overview',heroSection(),'overview');
    addAction(links,'Application','application','application');
    return links;
  }

  addOpenOrLocked(links,'Overview',statusSection(host),'status','Your reviewer status is still loading.');
  addOpenOrLocked(links,'Progress',journeySection(host),'journey','Your teacher review journey is still loading.');
  addOpenOrLocked(links,'Guidelines',orientationSection(host),'orientation','The teacher reviewer orientation is still loading.');

  if(flow==='pending'){
    addLocked(links,'Application','application','Your Teacher application is already submitted and under review. You do not need to apply again.');
    addLocked(links,'Assigned students','assigned-students','Student assignments are locked while your Teacher application is awaiting approval.');
    addLocked(links,'Review student','review-student','Review controls unlock after approval and assignment.');
    addLocked(links,'Review history','review-history','No review history exists yet.');
    if(app?.id)addAction(links,'Messages','messages','messages');
    return links;
  }
  if(flow==='closed'){
    addLocked(links,'Application','application','This Teacher reviewer application is closed. Contact the IBDPLabs team if you need clarification.');
    addLocked(links,'Assigned students','assigned-students','This reviewer application is closed.');
    addLocked(links,'Review student','review-student','This reviewer application is closed.');
    if(app?.id)addAction(links,'Messages','messages','messages');
    return links;
  }
  if(flow==='application-update')addOpenOrLocked(links,'Application update',revisionsSection(host),'application-update','The IBDPLabs team requested an application update.');

  addOpenOrLocked(links,'My students',teacherZone(host),'assigned-students',flow==='ready'?'No student has been assigned yet.':'The assigned-student area is not available yet.');
  const reviewForm=activeTeacherReviewForm(host);
  if(visible(reviewForm))addOpen(links,'Review student',reviewForm,'review-student');
  else addLocked(links,'Review student','review-student',flow==='waiting-student'?'Waiting for the assigned student to upload a current DOCX.':flow==='caught-up'?'No student review is waiting right now.':'A review will unlock when the IBDPLabs team assigns student work.');

  if(visible(teacherHistory(host)))addOpen(links,'Review history',teacherHistory(host),'review-history');
  else addLocked(links,'Review history','review-history','Review history appears after you submit a teacher review.');

  if(visible(completionSection(host)))addOpen(links,'Saved record',completionSection(host),'saved-record');
  if(app?.id)addAction(links,'Messages','messages','messages');
  return links;
}

function buttonMarkup(item:SectionLink){
  if(item.locked){
    const reason=item.reason||'This section is not available at the current stage.';
    return `<button type="button" class="locked" data-contributor-locked="${esc(reason)}" data-section-key="${esc(item.key)}" aria-disabled="true" title="${esc(reason)}"><span aria-hidden="true">🔒</span>${esc(item.label)}</button>`;
  }
  if(item.action==='messages')return `<button type="button" data-dashboard-jump="messages" data-section-key="messages">Messages</button>`;
  if(item.action)return `<button type="button" data-contributor-action="${esc(item.action)}" data-section-key="${esc(item.key)}">${esc(item.label)}</button>`;
  if(!item.target)return '';
  const id=ensureId(item.target,item.key);
  return `<button type="button" data-contributor-section-jump="${esc(id)}" data-section-key="${esc(item.key)}">${esc(item.label)}</button>`;
}
function syncButtons(container:HTMLElement,buttons:string[]){
  let changed=false;
  const template=document.createElement('template');
  template.innerHTML=buttons.join('');
  const existing=new Map(Array.from(container.querySelectorAll<HTMLButtonElement>(':scope > button'))
    .map(button=>[button.dataset.sectionKey,button]));
  for(const [index,button] of Array.from(template.content.querySelectorAll('button')).entries()){
    const saved=existing.get(button.dataset.sectionKey);
    existing.delete(button.dataset.sectionKey);
    const unchanged=saved&&guideButtonMarkup.get(saved)===buttons[index];
    if(!unchanged){
      guideButtonMarkup.set(button,buttons[index]);
      if(saved){
        const restoreFocus=document.activeElement===saved;
        saved.replaceWith(button);
        if(restoreFocus&&!button.classList.contains('locked'))button.focus({preventScroll:true});
      }
      changed=true;
    }
    const next=unchanged?saved!:button;
    if(container.children[index]!==next){
      container.insertBefore(next,container.children[index]||null);
      changed=true;
    }
  }
  for(const stale of existing.values()){
    stale.remove();
    changed=true;
  }
  return changed;
}
function renderGuide(){
  scheduled=false;
  if(route()!=='contribute'){
    document.querySelector('[data-contributor-state-guide]')?.remove();
    headerSizes.disconnect();
    measuredGuide=null;
    return;
  }
  const p=page();if(!p)return;
  const host=workspace();const activeRole=role();const app=current();
  const links=activeRole&&host?(activeRole==='teacher'?teacherSections(host,app):studentSections(host,app)):genericSections();
  const hasWorkspace=Boolean(host&&(app||contributionsForSubject(assignments).length));
  if(host&&hasWorkspace){
    addOpen(links,'Project updates',updatesSection(host),'updates');
    addOpen(links,'My contributions',first<HTMLElement>('[data-my-contributions]'),'contributions');
  }
  addOpen(links,'Certificates and resources',resourcesSection(),'resources');
  if(!links.length)return;
  let guide=p.querySelector<HTMLElement>('[data-contributor-state-guide]');
  if(!guide){
    guide=document.createElement('nav');
    guide.dataset.contributorStateGuide='true';
    guide.className='ll-contributor-state-guide';
    guide.setAttribute('aria-label','Contributor page sections');
    guide.innerHTML=`<div class="ll-contributor-toc-links"></div><details class="cas-more-nav" hidden><summary>Sections</summary><div class="ll-contributor-toc-links"></div></details><div class="ll-contributor-toc-toast" data-contributor-toc-toast role="status" aria-live="polite" hidden></div>`;
    const hero=p.querySelector('.ll-contrib-hero');
    hero?.after(guide);
    if(!guide.isConnected)p.prepend(guide);
  }
  syncStudentWorkspaceTabs(guide,activeRole==='student'?host:null,activeRole==='student'?app:null);
  if(activeRole==='student'&&host&&app?.status==='new'&&p.hasAttribute('data-student-workspace-awaiting')&&p.dataset.studentWorkspaceAwaiting!==app.id){
    delete p.dataset.studentWorkspaceAwaiting;
    requestAnimationFrame(()=>showStudentWorkspaceTab('work',true));
  }
  const info=flowInfo(activeRole,host,app);
  if(guide.dataset.tone!==info.tone)guide.dataset.tone=info.tone;
  if(guide.dataset.flow!==info.flow)guide.dataset.flow=info.flow;
  const primaryKeys = activeRole === 'teacher'
    ? ['status', 'assigned-students', 'review-student', 'review-history', 'application']
    : ['overview', 'journey', 'submission', 'teacher-feedback', 'completion', 'application'];
  const main = hasWorkspace ? primaryKeys.flatMap(key => links.filter(item => item.key === key)) : links;
  const secondary = hasWorkspace ? links.filter(item => !primaryKeys.includes(item.key)) : [];
  const hasSecondary = secondary.some(item => !item.locked);
  const details=guide.querySelector<HTMLDetailsElement>('.cas-more-nav')!;
  if(details.hidden===hasSecondary)details.hidden=!hasSecondary;
  if(!hasSecondary&&details.open)details.open=false;
  const mainChanged=syncButtons(guide.querySelector<HTMLElement>(':scope > .ll-contributor-toc-links')!,main.map(buttonMarkup));
  const secondaryChanged=syncButtons(details.querySelector<HTMLElement>('.ll-contributor-toc-links')!,secondary.map(buttonMarkup));
  if(mainChanged||secondaryChanged)window.dispatchEvent(new CustomEvent('litlab:contributor-guide-rendered'));
  if(measuredGuide!==guide){
    headerSizes.disconnect();
    headerSizes.observe(guide);
    const header=p.querySelector('.ll-contrib-topbar');
    if(header)headerSizes.observe(header);
    measuredGuide=guide;
  }
  updateScrollOffset();
  onScroll();
}
function schedule(){if(scheduled)return;scheduled=true;clearTimeout(timer);timer=window.setTimeout(renderGuide,70)}
function startObserver(){
  observer?.disconnect();
  observer=new MutationObserver(records=>{
    const external=records.some(record=>{
      const target=record.target instanceof Element?record.target:record.target.parentElement;
      return (record.type==='attributes'&&target===root()) || Boolean(target?.closest('.ll-contrib-page')&&!target.closest('[data-contributor-state-guide]'))
        || Array.from(record.addedNodes).some(node=>node instanceof Element&&(node.matches('.ll-contrib-page')||node.querySelector('.ll-contrib-page')));
    });
    if(external)schedule();
  });
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','data-contributor-account-role']});
}
function updateScrollOffset(){
  const p=page();
  const guide=p?.querySelector<HTMLElement>('[data-contributor-state-guide]');
  if(!p||!guide)return;
  const header=p.querySelector('.ll-contrib-topbar');
  const top=Math.ceil(header?.getBoundingClientRect().height||0);
  const offset=top+Math.ceil(guide.getBoundingClientRect().height)+12;
  if(p.style.getPropertyValue('--cas-guide-top')!==`${top}px`)p.style.setProperty('--cas-guide-top',`${top}px`);
  if(p.style.getPropertyValue('--cas-guide-offset')!==`${offset}px`)p.style.setProperty('--cas-guide-offset',`${offset}px`);
}
function setCurrent(button:HTMLButtonElement|null){
  const guide=page()?.querySelector<HTMLElement>('[data-contributor-state-guide]');
  if(!guide)return;
  for(const current of guide.querySelectorAll<HTMLButtonElement>('button.current')){
    if(current===button)continue;
    current.classList.remove('current');
    current.removeAttribute('aria-current');
  }
  if(button&&!button.classList.contains('current')){
    button.classList.add('current');
    button.setAttribute('aria-current','location');
  }
  const menu=guide.querySelector('.cas-more-nav');
  const inMenu=Boolean(button?.closest('.cas-more-nav'));
  if(menu&&menu.hasAttribute('data-current-section')!==inMenu)menu.toggleAttribute('data-current-section',inMenu);
}
function syncCurrentFromScroll(){
  scrollScheduled=false;
  const guide=page()?.querySelector<HTMLElement>('[data-contributor-state-guide]');
  if(!guide||route()!=='contribute')return;
  const marker=guide.getBoundingClientRect().bottom+16;
  let above:{button:HTMLButtonElement;top:number}|undefined;
  let below:{button:HTMLButtonElement;top:number}|undefined;
  for(const button of guide.querySelectorAll<HTMLButtonElement>('[data-contributor-section-jump]:not(.locked):not([hidden])')){
    const target=document.getElementById(button.dataset.contributorSectionJump||'');
    if(!visible(target))continue;
    const top=target.getBoundingClientRect().top;
    if(button.dataset.sectionKey===selectedSection){
      if(Math.abs(top-selectedSectionTop)<12){
        setCurrent(button);
        return;
      }
      selectedSection='';
    }
    if(top<=marker&&(!above||top>above.top))above={button,top};
    if(top>marker&&(!below||top<below.top))below={button,top};
  }
  setCurrent(above?.button||below?.button||null);
}
function onScroll(){
  if(scrollScheduled)return;
  scrollScheduled=true;
  requestAnimationFrame(syncCurrentFromScroll);
}
function resumeScrollTracking(){
  if(!selectedSection)return;
  selectedSection='';
  onScroll();
}
export function jumpToContributorSection(button:HTMLButtonElement,destination:HTMLElement){
  selectedSection=button.dataset.sectionKey||'';
  setCurrent(button);
  if(!destination.hasAttribute('tabindex'))destination.tabIndex=-1;
  destination.focus({preventScroll:true});
  destination.scrollIntoView({behavior:'instant',block:'start'});
  selectedSectionTop=destination.getBoundingClientRect().top;
}
function showLockedReason(reason:string){
  const toast=document.querySelector<HTMLElement>('[data-contributor-toc-toast]');if(!toast)return;
  clearTimeout(toastTimer);toast.textContent=`Locked: ${reason}`;toast.hidden=false;
  toastTimer=window.setTimeout(()=>{toast.hidden=true;toast.textContent=''},4200);
}
function openApplicationFromGuide(){
  const activeRole=role();if(activeRole==='student'&&activeStudentContribution()){showLockedReason('Finish your current contribution before starting another. A new Student application unlocks after completion.');return}
  window.dispatchEvent(new CustomEvent('litlab:request-contributor-application',{detail:{role:activeRole||'student',source:'guide'}}));
  window.setTimeout(()=>{
    const apply=applicationSection();
    if(visible(apply)){
      apply.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
      const focus=apply.querySelector<HTMLElement>('input:not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled])');
      window.setTimeout(()=>focus?.focus({preventScroll:true}),280);
    }
  },90);
}

window.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const menu = document.querySelector<HTMLDetailsElement>('.cas-more-nav[open]');
  if (!menu || event.target.closest('.cas-more-nav summary')) return;
  if (!menu.contains(event.target) || event.target.closest('button:not([aria-disabled="true"])')) {
    menu.open = false;
  }
}, true);
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !(event.target instanceof Element)) return;
  const menu = event.target.closest<HTMLDetailsElement>('.cas-more-nav[open]');
  if (!menu) return;
  event.preventDefault();
  menu.querySelector('summary')?.focus({preventScroll:true});
  menu.open=false;
});
document.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target:null;if(!target)return;
  const locked=target.closest<HTMLButtonElement>('[data-contributor-locked]');if(locked){event.preventDefault();showLockedReason(locked.dataset.contributorLocked||'This section is not available yet.');return}
  const action=target.closest<HTMLButtonElement>('[data-contributor-action="application"]');if(action){event.preventDefault();setCurrent(action);openApplicationFromGuide();return}
  const button=target.closest<HTMLButtonElement>('[data-contributor-section-jump]');if(button){
    revealStudentWorkspaceSection(button.dataset.sectionKey||'');
    const id=button.dataset.contributorSectionJump||'';
    const destination=id?document.getElementById(id):null;
    if(!visible(destination)){schedule();return}
    event.preventDefault();
    jumpToContributorSection(button,destination);
    return;
  }
  if(target.closest('[data-workspace-select],[data-teacher-student-select],[data-teacher-roster-student],[data-teacher-roster-mobile],summary'))window.setTimeout(schedule,0);
},true);
document.addEventListener('change',event=>{const target=event.target instanceof HTMLInputElement?event.target:null;if(target?.name==='applicant_type')schedule()},true);
window.addEventListener('litlab:contributor-workspace-data',event=>{
  const detail=(event as CustomEvent<WorkspaceEvent>).detail||{};
  if(Array.isArray(detail.workspaces))workspaces=detail.workspaces;
  if(Array.isArray(detail.assignments))assignments=detail.assignments;
  if(typeof detail.selectedId==='string'&&detail.selectedId!==selectedId){
    selectedId=detail.selectedId;
    selectedSection='';
  }
  schedule();
});
window.addEventListener('litlab:contributor-submitted',()=>{
  const p=page();
  if(p&&role()==='student')p.dataset.studentWorkspaceAwaiting=current()?.id||'';
});
for(const name of ['litlab:contributor-account-role','litlab:contributor-workspace-updated','litlab:contributor-submitted','litlab:contributor-admin-updated'])window.addEventListener(name,schedule);
// Capture scrolls from the document and from a workspace scroll container.
document.addEventListener('scroll',onScroll,{capture:true,passive:true});
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('wheel',resumeScrollTracking,{passive:true});
window.addEventListener('touchmove',resumeScrollTracking,{passive:true});
window.addEventListener('keydown',event=>{
  if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(event.key)
    && !(event.target instanceof HTMLElement && event.target.matches('input,textarea,select,[contenteditable=true]')))resumeScrollTracking();
});
window.addEventListener('hashchange',()=>{selectedSection='';schedule()});
window.addEventListener('resize',schedule);
window.addEventListener('focus',schedule);

function start(){startObserver();schedule();onScroll()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();

export {};