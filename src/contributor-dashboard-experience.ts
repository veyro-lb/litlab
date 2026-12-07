import './contributor-dashboard-experience.css';
import {activeContributionSubject} from './contributor-subject';

type Role='student'|'teacher'|'';
type Row=Record<string,any>;
type Workspace=Row&{id:string;created_at?:string;status?:string;status_updated_at?:string;applicant_type?:string;contribution_type?:string;topics?:string;brief?:Row|null;tasks?:Row[];revisions?:Row[];documents?:Row[];reviews?:Row[]};
type Assignment=Row&{application_id:string;student_name?:string;topics?:string;contribution_type?:string;status?:string;documents?:Row[];reviews?:Row[]};
type WorkspaceEvent={selectedId?:string;workspaces?:Workspace[];assignments?:Assignment[]};
type NextAction={title:string;copy:string;target?:string;tone:'action'|'waiting'|'success'|'danger'};
type ActivityItem={at:number;title:string;copy:string};

let workspaces:Workspace[]=[];
let assignments:Assignment[]=[];
let selectedId='';
let scheduled=false;
let lastSignature='';

function route(){return location.hash.replace(/^#/,'').split('#')[0].split('?')[0].trim().toLowerCase()||'home'}
function accountRoot(){return document.getElementById('ll-contributor-root')}
function workspaceHost(){return document.querySelector<HTMLElement>('[data-contributor-workspace]')}
function esc(value:unknown){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]||ch))}
function label(value:unknown){return String(value??'').replace(/[-_]/g,' ').replace(/\b\w/g,ch=>ch.toUpperCase())}
function stamp(value:unknown){if(typeof value==='number'&&Number.isFinite(value))return value;const parsed=Date.parse(String(value||''));return Number.isFinite(parsed)?parsed:0}
function dateTime(value:unknown){const parsed=stamp(value);return parsed?new Date(parsed).toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'Recently'}
function current(){return workspaces.find(item=>item.id===selectedId)||workspaces[0]||null}
function role():Role{const value=accountRoot()?.dataset.contributorAccountRole||current()?.applicant_type||'';return value==='student'||value==='teacher'?value:''}
function docs(value:Workspace|Assignment|null|undefined){return Array.isArray(value?.documents)?value!.documents!:[]}
function reviews(value:Workspace|Assignment|null|undefined){return Array.isArray(value?.reviews)?value!.reviews!:[]}
function revisions(value:Workspace|null|undefined){return Array.isArray(value?.revisions)?value!.revisions!:[]}
function tasks(value:Workspace|null|undefined){return Array.isArray(value?.tasks)?value!.tasks!:[]}
function latest<T extends Row>(items:T[]){return items.slice().sort((a,b)=>stamp(b.created_at)-stamp(a.created_at))[0]||null}
function latestDoc(value:Workspace|Assignment|null|undefined){return latest(docs(value))}
function latestReview(value:Workspace|Assignment|null|undefined){return latest(reviews(value))}
function openRevisions(app:Workspace|null){return revisions(app).filter(item=>['open','responded'].includes(String(item.status||'').toLowerCase()))}
function status(app:Workspace|null){return String(app?.status||'').toLowerCase()}
function appTitle(app:Workspace|null){return app?.topics?.replace(/^\[(BioLab|LitLab)\s*[—–-]\s*(Biology|English)\]\s*/i,'')||label(app?.contribution_type)||'Your contribution'}

function assignmentState(item:Assignment){
  if(String(item.status||'').toLowerCase()==='completed')return 'done';
  const doc=latestDoc(item);const review=latestReview(item);
  if(!doc)return 'waiting';
  if(!review||stamp(doc.created_at)>stamp(review.created_at))return 'review';
  if(String(review.recommendation||'').toLowerCase()==='request_changes')return 'waiting';
  if(String(review.recommendation||'').toLowerCase()==='approve')return 'done';
  return 'waiting';
}
function needsTeacherReview(){return assignments.filter(item=>assignmentState(item)==='review')}
function waitingTeacherAssignments(){return assignments.filter(item=>assignmentState(item)==='waiting')}
function teacherReviewCount(){return assignments.reduce((sum,item)=>sum+reviews(item).length,0)}

function waitingState(accountRole:Role,app:Workspace|null){
  if(accountRole==='teacher'){
    if(needsTeacherReview().length)return {text:'Waiting on you',tone:'action' as const};
    if(waitingTeacherAssignments().length)return {text:'Waiting on student',tone:'waiting' as const};
    if(assignments.length)return {text:'Queue clear',tone:'success' as const};
    return {text:'Waiting on LitLab',tone:'waiting' as const};
  }
  if(!app)return {text:'Waiting on you',tone:'action' as const};
  if(status(app)==='completed')return {text:'Complete',tone:'success' as const};
  if(status(app)==='declined')return {text:'Application closed',tone:'danger' as const};
  if(openRevisions(app).length)return {text:'Waiting on you',tone:'action' as const};
  if(status(app)==='new')return {text:'Waiting on LitLab',tone:'waiting' as const};
  const review=latestReview(app);
  if(review&&String(review.recommendation||'').toLowerCase()==='approve')return {text:'Waiting on LitLab admin',tone:'waiting' as const};
  if(!latestDoc(app))return {text:'Waiting on you',tone:'action' as const};
  return {text:'In progress',tone:'action' as const};
}
function healthState(accountRole:Role,app:Workspace|null){
  if(accountRole==='teacher'){
    if(needsTeacherReview().length)return {text:'Needs attention',tone:'danger' as const};
    if(!assignments.length||waitingTeacherAssignments().length)return {text:'Waiting',tone:'waiting' as const};
    return {text:'On track',tone:'success' as const};
  }
  if(!app)return {text:'Ready to start',tone:'action' as const};
  if(status(app)==='completed')return {text:'Complete',tone:'success' as const};
  if(status(app)==='declined')return {text:'Closed',tone:'danger' as const};
  if(openRevisions(app).length)return {text:'Needs attention',tone:'danger' as const};
  if(status(app)==='new')return {text:'Waiting',tone:'waiting' as const};
  return {text:'On track',tone:'success' as const};
}

function studentNext(app:Workspace|null):NextAction{
  if(!app)return {title:'Start your contributor application',copy:'Tell us your idea. Once accepted, your project workspace will open.',target:'application',tone:'action'};
  const state=status(app);
  if(state==='completed')return {title:'Contribution complete',copy:'Your documents, feedback and contribution history remain saved. Review the record or start a new contribution when ready.',target:'history',tone:'success'};
  if(state==='declined')return {title:'Review the saved application record',copy:'This application is closed. Read any saved feedback before deciding whether to submit a new focused application.',target:'history',tone:'danger'};
  const open=openRevisions(app);
  if(open.length)return {title:'Respond to the current revision',copy:`${open.length} revision request${open.length===1?' needs':'s need'} your attention. Make the requested changes and respond from the same workspace.`,target:'feedback',tone:'action'};
  if(state==='new')return {title:'Application is with LitLab',copy:'There is nothing you need to resubmit right now. LitLab owns the next decision.',target:'journey',tone:'waiting'};
  if(!app.brief&&['accepted','reviewing'].includes(state))return {title:'Your project brief is being prepared',copy:'Use messages if you need clarification. Start the full deliverable after the brief is available.',target:'messages',tone:'waiting'};
  const doc=latestDoc(app);const review=latestReview(app);
  if(!doc)return {title:'Upload your first DOCX',copy:'Follow the approved brief, complete the quality check and submit the current Word document for review.',target:'documents',tone:'action'};
  if(review&&String(review.recommendation||'').toLowerCase()==='request_changes')return {title:'Upload the revised DOCX',copy:'Your latest review requested changes. Revise this contribution and submit the next version.',target:'documents',tone:'action'};
  if(review&&String(review.recommendation||'').toLowerCase()==='approve')return {title:'Your approved review is moving forward',copy:'Your reviewer has approved this version. Wait for the final decision.',target:'feedback',tone:'waiting'};
  const pending=tasks(app).filter(item=>!['approved','submitted'].includes(String(item.status||'').toLowerCase()));
  if(pending.length)return {title:'Continue the current task list',copy:`${pending.length} task${pending.length===1?' remains':'s remain'} before the contribution is ready for final review.`,target:'tasks',tone:'action'};
  return {title:'Keep the current contribution moving',copy:'Your latest document is saved. Use tasks, feedback and messages to decide whether another version is needed.',target:'documents',tone:'action'};
}
function teacherNext():NextAction{
  const review=needsTeacherReview();
  if(review.length)return {title:`Review ${review[0].student_name||'the next student'}'s DOCX`,copy:`${review.length} assigned contribution${review.length===1?' needs':'s need'} a current teacher review. Open the latest DOCX, complete the rubric and send one clear decision.`,target:'review',tone:'action'};
  if(waitingTeacherAssignments().length)return {title:'Waiting for student revisions',copy:'You already handled the current teacher step. New review work becomes relevant when a student submits a newer DOCX.',target:'students',tone:'waiting'};
  if(assignments.length)return {title:'Your review queue is clear',copy:'All currently assigned student work has a teacher decision. Check history or wait for another student version.',target:'history',tone:'success'};
  return {title:'Ready for a student assignment',copy:'LitLab will place assigned students here when review work becomes available.',target:'students',tone:'waiting'};
}

function commandItems(accountRole:Role){return accountRole==='teacher'?[['overview','Overview'],['students','Students'],['review','Review queue'],['feedback','Feedback'],['messages','Messages'],['history','History']]:[['overview','Overview'],['journey','Journey'],['tasks','Tasks'],['documents','Documents'],['feedback','Feedback'],['messages','Messages'],['history','History']]}
function statMarkup(accountRole:Role,app:Workspace|null){
  const values=accountRole==='teacher'
    ?[['Assigned',assignments.length,'Students in your workspace'],['Needs review',needsTeacherReview().length,'Current DOCX needs you'],['Waiting',waitingTeacherAssignments().length,'Student owns next step'],['Reviews',teacherReviewCount(),'Teacher reviews submitted']]
    :[['Status',app?label(status(app)):'Not started','Current contribution state'],['Documents',docs(app).length,'Saved DOCX versions'],['Revisions',openRevisions(app).length,'Open requests'],['Tasks',tasks(app).length?`${tasks(app).filter(item=>String(item.status||'').toLowerCase()==='approved').length}/${tasks(app).length}`:'0','Approved task progress']];
  return values.map(([name,value,copy])=>`<div class="ll-dashboard-stat"><span>${esc(name)}</span><strong>${esc(value)}</strong><small>${esc(copy)}</small></div>`).join('');
}

function studentDocumentCard(app:Workspace|null){
  const doc=latestDoc(app);
  if(!doc)return `<article class="ll-dashboard-card"><div class="ll-dashboard-card-head"><div><span class="ll-dashboard-card-label">CURRENT DOCUMENT</span><h3>Your latest DOCX</h3></div><em>No version yet</em></div><div class="ll-dashboard-empty">Your newest Word document will stay visible here. Older versions remain available below without taking over the dashboard.</div></article>`;
  return `<article class="ll-dashboard-card"><div class="ll-dashboard-card-head"><div><span class="ll-dashboard-card-label">CURRENT DOCUMENT</span><h3>Your latest DOCX</h3></div><em>${esc(dateTime(doc.created_at))}</em></div><div class="ll-dashboard-current-doc"><span class="ll-dashboard-doc-icon">W</span><div><b>${esc(doc.version_label||'Current version')} — ${esc(doc.original_name||'LitLab contribution.docx')}</b><small>${doc.note?esc(doc.note):'Latest private submission saved to this contribution.'}</small></div><button type="button" data-dashboard-open-doc="${esc(doc.storage_path||'')}">Open securely</button></div></article>`;
}
function feedbackCard(app:Workspace|null){
  const review=latestReview(app);const revision=latest(revisions(app));const latestIsRevision=revision&&(!review||stamp(revision.created_at)>=stamp(review.created_at));
  if(latestIsRevision){const state=String(revision.status||'open').toLowerCase();return `<article class="ll-dashboard-card"><div class="ll-dashboard-card-head"><div><span class="ll-dashboard-card-label">LATEST FEEDBACK</span><h3>Revision request</h3></div><em>${esc(dateTime(revision.created_at))}</em></div><div class="ll-dashboard-feedback"><div class="ll-dashboard-feedback-lead"><strong>${esc(revision.title||'Changes requested')}</strong><p>${esc(revision.details||'Open the feedback section for the full revision request.')}</p></div><div class="ll-dashboard-feedback-meta"><span class="${state==='resolved'?'good':'attention'}">${esc(label(state))}</span>${openRevisions(app).length?`<span class="attention">${openRevisions(app).length} open request${openRevisions(app).length===1?'':'s'}</span>`:''}</div></div></article>`}
  if(review){const scores=['accuracy','clarity','dp_relevance','originality','sources'].map(key=>Number(review[key]||0)).filter(Boolean);const strong=scores.filter(score=>score>=4).length;const attention=scores.filter(score=>score<=2).length;const approved=String(review.recommendation||'').toLowerCase()==='approve';return `<article class="ll-dashboard-card"><div class="ll-dashboard-card-head"><div><span class="ll-dashboard-card-label">LATEST FEEDBACK</span><h3>${approved?'Review approved':'Changes requested'}</h3></div><em>${esc(dateTime(review.created_at))}</em></div><div class="ll-dashboard-feedback"><div class="ll-dashboard-feedback-lead"><strong>${esc(review.reviewer_name||'Contributor review')}</strong><p>${esc(review.summary||'Open the feedback section for the complete review.')}</p></div><div class="ll-dashboard-feedback-meta">${strong?`<span class="good">${strong} strong area${strong===1?'':'s'}</span>`:''}${attention?`<span class="attention">${attention} attention area${attention===1?'':'s'}</span>`:''}<span class="${approved?'good':'attention'}">${approved?'Approved':'Revision needed'}</span></div></div></article>`}
  return `<article class="ll-dashboard-card"><div class="ll-dashboard-card-head"><div><span class="ll-dashboard-card-label">LATEST FEEDBACK</span><h3>Nothing to review yet</h3></div><em>Updates appear here</em></div><div class="ll-dashboard-empty">When a teacher or LitLab reviewer responds, the latest decision and the most important next step will be summarized here.</div></article>`;
}
function teacherQueueCard(){
  if(!assignments.length)return `<article class="ll-dashboard-card"><div class="ll-dashboard-card-head"><div><span class="ll-dashboard-card-label">REVIEW QUEUE</span><h3>Assigned students</h3></div><em>0 assigned</em></div><div class="ll-dashboard-empty">Assigned student contributions will appear here with a clear needs-review, waiting-on-student or complete state.</div></article>`;
  const order:Record<string,number>={review:0,waiting:1,done:2};
  const ordered=assignments.slice().sort((a,b)=>(order[assignmentState(a)]??3)-(order[assignmentState(b)]??3));
  return `<article class="ll-dashboard-card"><div class="ll-dashboard-card-head"><div><span class="ll-dashboard-card-label">REVIEW QUEUE</span><h3>Assigned students</h3></div><em>${needsTeacherReview().length} need review</em></div><div class="ll-dashboard-queue">${ordered.slice(0,6).map(item=>{const state=assignmentState(item);const copy=state==='review'?'Latest DOCX needs your review':state==='waiting'?'Waiting for a new student version':'Teacher step complete';return `<div class="ll-dashboard-queue-item is-${state}"><div><b>${esc(item.student_name||'Assigned student')} — ${esc(item.topics||label(item.contribution_type)||'Contribution')}</b><small>${esc(copy)}</small></div><button type="button" data-dashboard-assignment="${esc(item.application_id)}">${state==='review'?'Review now':'Open'}</button></div>`}).join('')}</div></article>`;
}

function activityItems(accountRole:Role,app:Workspace|null):ActivityItem[]{
  const items:ActivityItem[]=[];const push=(at:unknown,title:string,copy:string)=>{const value=stamp(at);if(value)items.push({at:value,title,copy})};
  if(accountRole==='teacher')assignments.forEach(item=>{docs(item).forEach(doc=>push(doc.created_at,`${item.student_name||'Student'} uploaded ${doc.version_label||'a DOCX'}`,doc.original_name||'New private document'));reviews(item).forEach(review=>push(review.created_at,`You reviewed ${item.student_name||'a student contribution'}`,String(review.recommendation||'')==='approve'?'Approved academically':'Changes requested'))});
  else if(app){push(app.created_at,'Application submitted',appTitle(app));push(app.status_updated_at,`Status changed to ${label(status(app))}`,appTitle(app));docs(app).forEach(doc=>push(doc.created_at,`${doc.version_label||'DOCX'} uploaded`,doc.original_name||'Private contribution document'));reviews(app).forEach(review=>push(review.created_at,'Review received',review.summary||label(review.recommendation)));revisions(app).forEach(revision=>push(revision.created_at,'Revision request added',revision.title||revision.details||'Changes requested'))}
  return items.sort((a,b)=>b.at-a.at).slice(0,5);
}
function activityCard(accountRole:Role,app:Workspace|null){const items=activityItems(accountRole,app);return `<article class="ll-dashboard-card"><div class="ll-dashboard-card-head"><div><span class="ll-dashboard-card-label">RECENT ACTIVITY</span><h3>What changed recently</h3></div><em>${items.length?'Newest first':'No updates yet'}</em></div>${items.length?`<div class="ll-dashboard-timeline">${items.map(item=>`<div class="ll-dashboard-event"><i></i><div><b>${esc(item.title)}</b><p>${esc(dateTime(item.at))} · ${esc(item.copy)}</p></div></div>`).join('')}</div>`:'<div class="ll-dashboard-empty">Uploads, status changes and review activity will appear here so you can understand what happened without searching through every section.</div>'}</article>`}

function simpleStudentDashboard(app:Workspace|null){
 const state=status(app), promotion=String(app?.contribution_type||'').toLowerCase()==='promotion', title=appTitle(app);
 const lab=activeContributionSubject()==='biology'?'BioLab · Biology':'LitLab · English';
 const v=app?.v3;
 let next:NextAction=studentNext(app);
 if(app&&['accepted','reviewing'].includes(state)){
   if(v&&(!v.onboarding||Number(v.onboarding.handbook_version)<1))next={title:'Read the contributor guidelines',copy:'Complete the one-time quality and privacy checklist.',target:'orientation',tone:'action'};
   else if(v&&app.brief&&!v.brief_agreement?.is_current)next={title:'Confirm your project brief',copy:'Read the agreed goal and accept the current brief before submitting.',target:'project',tone:'action'};
   else if(promotion&&!openRevisions(app).length)next={title:'Submit outreach evidence',copy:'Add proof of your activity when ready, or check your feedback.',target:'documents',tone:'action'};
   else if(next.target==='documents'&&!latestDoc(app))next={title:'Upload your first draft',copy:'Choose your Word document, confirm the quality checks and submit.',target:'documents',tone:'action'};
 }
 if(state==='new')next={title:'Application under review',copy:'No need to apply again. Check back for a decision.',...(v&&(!v.onboarding||Number(v.onboarding.handbook_version)<1)?{target:'orientation'}:{}),tone:'waiting'};
 if(state==='completed')next={title:'Contribution complete',copy:'Your completed work and recognition records are saved.',target:'certificate',tone:'success'};
 const stage=state==='completed'?3:state==='new'||!app||state==='declined'?1:2;
 const paths:Record<string,string>={documents:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M12 18v-6m-3 3 3-3 3 3"/>',feedback:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.7-4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 10h8M8 14h5"/>',evidence:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M9 3v18M2 7h5M2 12h5M2 17h5m5-7h5m-5 4h5"/>',certificate:'<circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>'};
 const icon=(key:string)=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]||paths.arrow}</svg>`;
 const cards=[['documents',promotion?'Submit evidence':'My submission',promotion?'Add or view activity evidence.':latestDoc(app)?'View your work and upload revisions.':'Submit your resource.'],['feedback','Feedback','Read comments and next steps.'],['evidence','CAS record','Keep track of your activity.'],['certificate','Certificate',state==='completed'?'View your completion record.':'Available after completion.']];
 const action=next.target?({documents:promotion?'Submit evidence':'Upload or view work',orientation:'Read guidelines',project:'Open project brief',feedback:'Read feedback',messages:'Open messages',tasks:'View tasks',certificate:'View completion',application:'Start application',history:'View history'} as Record<string,string>)[next.target]||'Continue':'';
 const stateLabel=app?({new:'Pending review',reviewing:'In review',accepted:'Accepted',declined:'Closed',completed:'Completed'} as Record<string,string>)[state]||label(state):'Not started';
 return `<section data-dashboard-experience class="ll-dashboard-experience cas-simple-dashboard cas-student-studio"><header class="cas-student-welcome" data-dashboard-overview><div class="cas-student-welcome-copy"><span class="cas-dashboard-subject">${esc(lab)} · CASLab</span><h2>Your contribution space</h2><p>Make something useful. Share it with the IB community.</p></div><span class="cas-student-status">${esc(stateLabel)}</span><div class="cas-student-project"><small>YOUR PROJECT</small><h3>${esc(title)}</h3><ol class="cas-student-steps" aria-label="Contribution progress">${['Apply','Create & improve','Complete'].map((name,i)=>`<li class="${i<stage-1||state==='completed'?'is-done':i===stage-1?'is-current':''}" ${i===stage-1&&state!=='completed'?'aria-current="step"':''}><i>${i<stage-1||state==='completed'?'✓':i+1}</i><span>${name}</span></li>`).join('')}</ol></div></header><article class="cas-next-step"><div class="cas-next-icon">${icon(next.target==='feedback'?'feedback':next.target==='certificate'?'certificate':'arrow')}</div><div class="cas-next-copy"><small>YOUR NEXT STEP</small><h3>${esc(next.title)}</h3><p>${esc(next.copy)}</p></div>${next.target?`<button class="btn primary" type="button" data-dashboard-jump="${esc(next.target)}">${esc(action)} ${icon('arrow')}</button>`:''}</article><h3 class="cas-tools-title">Your workspace</h3><div class="cas-student-tools">${cards.map(([key,name,copy])=>`<button class="cas-tool-card" type="button" data-dashboard-jump="${key}"><span class="cas-tool-icon" aria-hidden="true">${icon(key)}</span><span class="cas-tool-copy"><strong>${name}</strong><small>${copy}</small></span><span class="cas-tool-arrow" aria-hidden="true">${icon('arrow')}</span></button>`).join('')}</div><p class="cas-student-footnote">CAS recognition is decided by your school.</p></section>`;
}
function experienceMarkup(accountRole:Role,app:Workspace|null){
  if(accountRole==='student')return simpleStudentDashboard(app);
  const lab=activeContributionSubject()==='biology'?'BioLab · Biology':'LitLab · English';
  const state=status(app);
  const hasStudents=assignments.length>0;
  const intro=!app&&!hasStudents?'Apply once to become a reviewer.':state==='new'&&!hasStudents?'Your application is being reviewed.':state==='declined'&&!hasStudents?'Your reviewer application is closed.':!hasStudents?'Your assigned students will appear here.':'Choose a student to open their latest work and feedback.';
  const next=!app&&!hasStudents?'application':app&&state==='accepted'&&Number(app.v3?.onboarding?.handbook_version||0)<1?'orientation':hasStudents?'students':null;
  const icon=(name:'students'|'messages'|'history'|'arrow')=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({students:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',messages:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.7-4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 10h8M8 14h5"/>',history:'<path d="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7M12 7v5l3 2"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>'})[name]}</svg>`;
  const action=next==='application'?'Start reviewer application':next==='orientation'?'Read guidelines':'Open assigned students';
  return `<section class="ll-dashboard-experience cas-teacher-dashboard cas-teacher-studio" data-dashboard-experience><header data-dashboard-overview><div class="cas-teacher-heading"><div class="cas-teacher-emblem">${icon('students')}</div><div><span class="cas-dashboard-subject">${esc(lab)} · Teacher workspace</span><h2>Mentoring studio</h2><p>${esc(intro)}</p></div></div><span class="cas-studio-account">${hasStudents?'Reviewer':state==='new'?'Pending review':state==='accepted'?'Accepted':state==='declined'?'Closed':'Reviewer setup'}</span></header><div class="cas-studio-bottom"><div class="cas-studio-count"><strong>${assignments.length}</strong><span>Assigned<br/>students</span></div><div class="cas-teacher-actions">${next?`<button class="btn primary" type="button" data-dashboard-jump="${next}">${action} ${icon('arrow')}</button>`:''}<button type="button" class="btn secondary" data-dashboard-jump="messages">${icon('messages')} Messages</button>${hasStudents?`<button type="button" class="btn secondary" data-dashboard-jump="review-history">${icon('history')} Past reviews</button>`:''}</div></div></section>`;
}

function dataSignature(accountRole:Role,app:Workspace|null){try{return JSON.stringify({role:accountRole,selectedId,app:app?{id:app.id,status:app.status,status_updated_at:app.status_updated_at,brief:Boolean(app.brief),orientation:app.v3?.onboarding?.handbook_version,briefAgreed:app.v3?.brief_agreement?.is_current,tasks:tasks(app).map(item=>[item.id,item.status]),docs:docs(app).map(item=>[item.id,item.storage_path,item.created_at,item.version_label]),revisions:revisions(app).map(item=>[item.id,item.status,item.created_at]),reviews:reviews(app).map(item=>[item.created_at,item.recommendation,item.summary])}:null,assignments:assignments.map(item=>[item.application_id,item.status,docs(item).map(doc=>[doc.storage_path,doc.created_at]),reviews(item).map(review=>[review.created_at,review.recommendation])])})}catch{return String(Date.now())}}

function enhanceDocumentHistory(app:Workspace|null){
  const list=workspaceHost()?.querySelector<HTMLElement>('.ll-doc-list');if(!list||list.dataset.dashboardVersioned==='true')return;list.dataset.dashboardVersioned='true';
  const rows=Array.from(list.children).filter(node=>node instanceof HTMLDivElement) as HTMLDivElement[];if(!rows.length)return;
  const path=String(latestDoc(app)?.storage_path||'');const currentRow=rows.find(row=>row.querySelector<HTMLButtonElement>('[data-download-doc]')?.dataset.downloadDoc===path)||rows[0];currentRow.classList.add('ll-dashboard-current-version');
  const old=rows.filter(row=>row!==currentRow);if(!old.length)return;const details=document.createElement('details');details.className='ll-dashboard-old-versions';const summary=document.createElement('summary');summary.textContent=`Previous versions (${old.length})`;const body=document.createElement('div');old.forEach(row=>body.append(row));details.append(summary,body);list.append(details);
}
function secondaryPreference(key:string){try{return localStorage.getItem(`litlabDashSecondary:${key}`)==='open'}catch{return false}}
function enhanceSecondaryCards(){workspaceHost()?.querySelectorAll<HTMLElement>('.ll-workspace-card').forEach(card=>{const cardLabel=(card.querySelector('.ll-card-title span')?.textContent||card.querySelector(':scope > span')?.textContent||'').trim().toUpperCase();if(!['STARTER STRUCTURE','OPTIONAL STUDENT RECORD'].includes(cardLabel)||card.dataset.dashboardSecondary==='true')return;const title=card.querySelector<HTMLElement>('.ll-card-title');if(!title)return;card.dataset.dashboardSecondary='true';card.classList.add('ll-dashboard-secondary');const key=cardLabel.toLowerCase().replace(/\s+/g,'-');const open=secondaryPreference(key);card.dataset.collapsed=open?'false':'true';const button=document.createElement('button');button.type='button';button.className='ll-dashboard-secondary-toggle';button.dataset.dashboardSecondaryToggle=key;button.setAttribute('aria-expanded',String(open));button.textContent=open?'Hide details':'Show details';title.append(button)})}

function render(){scheduled=false;if(route()!=='contribute')return;const host=workspaceHost();if(!host)return;const accountRole=role();if(!accountRole)return;const app=current();const signature=dataSignature(accountRole,app);const existing=host.querySelector<HTMLElement>('[data-dashboard-experience]');if(existing&&signature===lastSignature){enhanceDocumentHistory(app);enhanceSecondaryCards();return}existing?.remove();const head=host.querySelector<HTMLElement>(':scope > .ll-workspace-head');const wrapper=document.createElement('div');wrapper.innerHTML=experienceMarkup(accountRole,app);const experience=wrapper.firstElementChild as HTMLElement|null;if(!experience)return;if(head)head.after(experience);else host.prepend(experience);lastSignature=signature;enhanceDocumentHistory(app);enhanceSecondaryCards()}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(render)}

function guideButton(key:string){return document.querySelector<HTMLButtonElement>(`[data-contributor-state-guide] [data-section-key="${CSS.escape(key)}"]`)}
function targetFor(key:string){const selectors:Record<string,string>={overview:'[data-dashboard-overview]',journey:'[data-v3-journey],.ll-v3-journey',tasks:'.ll-task-list',documents:'.ll-workspace-docs',feedback:'[data-student-teacher-feedback],.ll-teacher-feedback-panel,.ll-revision-list,.ll-review-history',messages:'[data-contributor-chat-hub]',history:'[data-my-contributions],[data-v3-history],.ll-v3-history',students:'[data-teacher-student-roster],[data-teacher-student-browser],.ll-teacher-zone',review:'form[data-teacher-review]:not([hidden]),.ll-teacher-assignment',application:'[data-contributor-application-launcher],#contribute-apply',evidence:'[data-clarity-evidence-primary],[data-v3-evidence],.ll-activity-form',certificate:'.ll-recognition,[data-contributor-completion-archive],[data-lifecycle-complete-card]'};return document.querySelector<HTMLElement>(selectors[key]||'')}
function jump(key:string){const mapped:Record<string,string>={documents:'submission',feedback:'teacher-feedback',students:'assigned-students',review:'review-student'};const guide=guideButton(mapped[key]||key);if(guide){guide.click();return}const target=targetFor(key);if(!target){if(key==='certificate')window.alert('Your certificate becomes available after verified completion.');else window.alert('This section is not available at your current contribution stage.');return}target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}

window.addEventListener('litlab:contributor-workspace-data',event=>{const detail=(event as CustomEvent<WorkspaceEvent>).detail||{};workspaces=Array.isArray(detail.workspaces)?detail.workspaces:[];assignments=Array.isArray(detail.assignments)?detail.assignments:[];selectedId=String(detail.selectedId||workspaces[0]?.id||'');schedule()});
window.addEventListener('litlab:contributor-account-role',schedule);
window.addEventListener('litlab:contributor-workspace-updated',schedule);
window.addEventListener('hashchange',()=>{lastSignature='';schedule()});

document.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target:null;if(!target||route()!=='contribute')return;
  const jumpButton=target.closest<HTMLButtonElement>('[data-dashboard-jump]');if(jumpButton){event.preventDefault();jump(jumpButton.dataset.dashboardJump||'');return}
  const docButton=target.closest<HTMLButtonElement>('[data-dashboard-open-doc]');if(docButton){const path=docButton.dataset.dashboardOpenDoc||'';Array.from(document.querySelectorAll<HTMLButtonElement>('[data-download-doc]')).find(button=>button.dataset.downloadDoc===path)?.click();return}
  const assignmentButton=target.closest<HTMLButtonElement>('[data-dashboard-assignment]');if(assignmentButton){const id=assignmentButton.dataset.dashboardAssignment||'';const form=Array.from(document.querySelectorAll<HTMLFormElement>('[data-teacher-review]')).find(item=>item.dataset.teacherReview===id);const student=assignments.find(item=>item.application_id===id)?.student_name||'';const card=form?.closest<HTMLElement>('.ll-teacher-assignment')||Array.from(document.querySelectorAll<HTMLElement>('.ll-teacher-assignment')).find(item=>student&&item.textContent?.includes(student));card?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});form?.querySelector<HTMLElement>('select,textarea,button')?.focus({preventScroll:true});return}
  const toggle=target.closest<HTMLButtonElement>('[data-dashboard-secondary-toggle]');if(toggle){const card=toggle.closest<HTMLElement>('.ll-dashboard-secondary');if(!card)return;const isCollapsed=card.dataset.collapsed==='true';const nextCollapsed=!isCollapsed;card.dataset.collapsed=String(nextCollapsed);toggle.setAttribute('aria-expanded',String(!nextCollapsed));toggle.textContent=nextCollapsed?'Show details':'Hide details';try{localStorage.setItem(`litlabDashSecondary:${toggle.dataset.dashboardSecondaryToggle}`,nextCollapsed?'closed':'open')}catch{}}
},true);

const observer=new MutationObserver(mutations=>{if(route()!=='contribute')return;if(mutations.some(mutation=>Array.from(mutation.addedNodes).some(node=>node instanceof Element&&(node.matches('[data-contributor-workspace],.ll-workspace-card,.ll-doc-list')||Boolean(node.querySelector('[data-contributor-workspace],.ll-workspace-card,.ll-doc-list'))))))schedule()});
function start(){observer.observe(document.body,{childList:true,subtree:true});schedule()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();

export {};
