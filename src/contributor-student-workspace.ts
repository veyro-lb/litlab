import './contributor-student-workspace.css';

type WorkspaceArea = 'work' | 'feedback' | 'reflections' | 'records';
type StudentApplication = {id:string; status?:string; contribution_type?:string};

const optionalCards=[
  '[data-v3-reflections]', '[data-v3-evidence]', '[data-clarity-evidence-primary]',
  '[data-student-workspace-area="reflections"]', '[data-v3-history]', '[data-v3-impact]',
  '[data-student-workspace-resource-guide]', '[data-v3-standard]:not(:has([data-v3-onboard]))'
].join(',');
const optionalSections=new Set(['reflections','evidence','history','completion','certificate','contributions','impact','resources']);
const mainSections=new Set(['overview','status','journey','orientation','project','tasks','submission','documents','feedback','teacher-feedback','updates','revisions']);

function portal(){
  if(!/^#contribute(?:[?#]|$)/.test(location.hash))return null;
  return document.querySelector<HTMLElement>('#ll-contributor-root .ll-contrib-page');
}

export function showStudentWorkspaceTab(area:WorkspaceArea, scroll=false){
  const page=portal();
  if(!page?.hasAttribute('data-student-workspace-tab'))return false;
  const workspace=page.querySelector<HTMLElement>('[data-contributor-workspace]');
  const details=workspace?.querySelector<HTMLDetailsElement>('[data-student-workspace-details]');
  if(details&&['records','reflections'].includes(area)){
    details.open=true;
    page.dataset.studentWorkspaceDetailsOpen='true';
  }
  let destination:HTMLElement|null|undefined=workspace;
  if(area==='records'||area==='reflections')destination=details||workspace;
  if(area==='feedback')destination=Array.from(workspace?.querySelectorAll<HTMLElement>('[data-student-outreach-feedback], [data-student-teacher-feedback], [data-student-workspace-area="feedback"], [data-role-feedback-card]')||[]).find(card=>card.getClientRects().length)||workspace;
  if(scroll)destination?.scrollIntoView({behavior:'instant',block:'start'});
  return true;
}

export function revealStudentWorkspaceSection(section:string){
  if(section==='evidence'&&portal()?.dataset.studentWorkspaceType==='promotion')return showStudentWorkspaceTab('work');
  if(optionalSections.has(section))return showStudentWorkspaceTab(section==='reflections'?'reflections':'records');
  return mainSections.has(section)&&showStudentWorkspaceTab('work');
}

export function syncStudentWorkspaceTabs(guide:HTMLElement, workspace:HTMLElement|null, app:StudentApplication|null){
  const page=guide.closest<HTMLElement>('.ll-contrib-page');
  if(!page)return;
  if(!workspace||!app){
    delete page.dataset.studentWorkspaceTab;
    delete page.dataset.studentWorkspaceStatus;
    delete page.dataset.studentWorkspaceType;
    delete page.dataset.studentWorkspaceApplication;
    delete page.dataset.studentWorkspaceDetailsOpen;
    return;
  }

  if(page.dataset.studentWorkspaceApplication!==app.id)delete page.dataset.studentWorkspaceDetailsOpen;
  page.dataset.studentWorkspaceTab='work';
  page.dataset.studentWorkspaceApplication=app.id;
  page.dataset.studentWorkspaceStatus=app.status||'new';
  page.dataset.studentWorkspaceType=app.contribution_type||'';
  const history=page.querySelector<HTMLElement>('[data-my-contributions]');
  if(history&&history.previousElementSibling!==workspace)workspace.after(history);

  const grid=workspace.querySelector<HTMLElement>('.ll-workspace-grid');
  if(!grid)return;
  let details=grid.querySelector<HTMLDetailsElement>(':scope > [data-student-workspace-details]');
  if(!details){
    details=document.createElement('details');
    details.dataset.studentWorkspaceDetails='true';
    details.open=page.dataset.studentWorkspaceDetailsOpen===undefined?app.status==='completed':page.dataset.studentWorkspaceDetailsOpen==='true';
    if(details.open)page.dataset.studentWorkspaceDetailsOpen='true';
    details.innerHTML='<summary>Reflections and records</summary><div></div>';
    details.addEventListener('toggle',()=>{
      if(details?.open)page.dataset.studentWorkspaceDetailsOpen='true';
      else page.dataset.studentWorkspaceDetailsOpen='false';
    });
    grid.append(details);
  }
  const content=details.lastElementChild!;
  for(const card of Array.from(grid.children)){
    if(card.matches(optionalCards))content.append(card);
  }
}
