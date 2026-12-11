import './contributor-student-workspace.css';

const tabs = [
  ['work', 'Work'],
  ['feedback', 'Feedback'],
  ['reflections', 'Reflections'],
  ['records', 'Records']
] as const;

type WorkspaceTab = typeof tabs[number][0];
type StudentApplication = {id:string; status?:string; contribution_type?:string};

const tabBySection: Partial<Record<string,WorkspaceTab>> = {
  overview:'work', status:'work', journey:'work', orientation:'work', project:'work',
  tasks:'work',
  feedback:'feedback', 'teacher-feedback':'feedback', updates:'feedback', revisions:'feedback',
  reflections:'reflections', evidence:'reflections',
  history:'records', completion:'records', certificate:'records', contributions:'records',
  impact:'records', resources:'records'
};

function portal(){
  if(!/^#contribute(?:[?#]|$)/.test(location.hash))return null;
  return document.querySelector<HTMLElement>('#ll-contributor-root .ll-contrib-page');
}

function updateTabs(page:HTMLElement, tab:WorkspaceTab){
  if(page.dataset.studentWorkspaceTab!==tab)page.dataset.studentWorkspaceTab=tab;
  const workspace=page.querySelector<HTMLElement>('[data-contributor-workspace]');
  const label=`cas-workspace-tab-${tab}`;
  if(workspace&&workspace.getAttribute('aria-labelledby')!==label)workspace.setAttribute('aria-labelledby',label);
  for(const button of page.querySelectorAll<HTMLButtonElement>('[data-workspace-tab-button]')){
    const selected=button.dataset.workspaceTabButton===tab;
    if(button.getAttribute('aria-selected')!==String(selected))button.setAttribute('aria-selected',String(selected));
    if(button.tabIndex!==(selected?0:-1))button.tabIndex=selected?0:-1;
  }
}

export function showStudentWorkspaceTab(tab:WorkspaceTab, scroll=false){
  const page=portal();
  if(!page?.dataset.studentWorkspaceTab)return false;
  updateTabs(page,tab);
  if(scroll)page.querySelector<HTMLElement>('[data-contributor-workspace]')?.scrollIntoView({behavior:'instant',block:'start'});
  return true;
}

export function revealStudentWorkspaceSection(section:string){
  const page=portal();
  if(!page?.dataset.studentWorkspaceTab)return false;
  const recorded=page.dataset.studentWorkspaceStatus==='completed';
  const submission=section==='submission'||section==='documents'
    || (section==='evidence'&&page.dataset.studentWorkspaceType==='promotion');
  const tab=submission?(recorded?'records':'work'):tabBySection[section];
  return tab?showStudentWorkspaceTab(tab):false;
}

function ensureTablist(guide:HTMLElement){
  const existing=guide.querySelector<HTMLElement>('[data-student-workspace-tabs]');
  if(existing)return existing;
  const tablist=document.createElement('div');
  tablist.dataset.studentWorkspaceTabs='true';
  tablist.setAttribute('role','tablist');
  tablist.setAttribute('aria-label','Workspace');
  tablist.innerHTML=tabs.map(([key,label])=>`<button type="button" role="tab" id="cas-workspace-tab-${key}" aria-controls="cas-student-workspace" data-workspace-tab-button="${key}">${label}</button>`).join('');
  tablist.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('[data-workspace-tab-button]'):null;
    if(button)showStudentWorkspaceTab(button.dataset.workspaceTabButton as WorkspaceTab,true);
  });
  tablist.addEventListener('keydown',event=>{
    const keys=['ArrowLeft','ArrowRight','Home','End'];
    if(!keys.includes(event.key))return;
    const buttons=Array.from(tablist.querySelectorAll<HTMLButtonElement>('button'));
    const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
    if(index<0)return;
    event.preventDefault();
    const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
    buttons[next].focus({preventScroll:true});
    showStudentWorkspaceTab(buttons[next].dataset.workspaceTabButton as WorkspaceTab,true);
  });
  guide.prepend(tablist);
  return tablist;
}

export function syncStudentWorkspaceTabs(guide:HTMLElement, workspace:HTMLElement|null, app:StudentApplication|null){
  const page=guide.closest<HTMLElement>('.ll-contrib-page');
  if(!page)return;
  const oldTabs=guide.querySelector<HTMLElement>('[data-student-workspace-tabs]');
  if(!workspace||!app){
    oldTabs?.remove();
    const oldPanel=page.querySelector('[data-student-workspace-panel]');
    if(oldPanel){
      oldPanel.removeAttribute('data-student-workspace-panel');
      oldPanel.removeAttribute('role');
      oldPanel.removeAttribute('aria-labelledby');
    }
    delete page.dataset.studentWorkspaceTab;
    delete page.dataset.studentWorkspaceStatus;
    delete page.dataset.studentWorkspaceType;
    delete page.dataset.studentWorkspaceApplication;
    return;
  }

  const sameApplication=page.dataset.studentWorkspaceApplication===app.id;
  const selected=sameApplication?page.dataset.studentWorkspaceTab as WorkspaceTab:undefined;
  page.dataset.studentWorkspaceApplication=app.id;
  page.dataset.studentWorkspaceStatus=app.status||'new';
  page.dataset.studentWorkspaceType=app.contribution_type||'';
  if(!workspace.id)workspace.id='cas-student-workspace';
  if(!workspace.hasAttribute('data-student-workspace-panel')){
    workspace.dataset.studentWorkspacePanel='true';
    workspace.setAttribute('role','tabpanel');
  }
  const tablist=ensureTablist(guide);
  for(const button of tablist.querySelectorAll('button')){
    if(button.getAttribute('aria-controls')!==workspace.id)button.setAttribute('aria-controls',workspace.id);
  }
  const history=page.querySelector<HTMLElement>('[data-my-contributions]');
  if(history&&history.previousElementSibling!==workspace)workspace.after(history);
  updateTabs(page,selected||'work');
}
