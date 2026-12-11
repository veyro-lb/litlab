import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const base=(process.env.SMOKE_BASE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const browser=await chromium.launch();
const user={id:'11111111-1111-4111-8111-111111111111',email:'teacher@example.invalid'};
const date='2026-11-03T10:00:00Z';
const draft={id:'draft',original_name:'Draft.docx',storage_path:'test/draft.docx',version_label:'1',file_size:400,created_at:date};
const review={recommendation:'approve',summary:'Reviewed draft',created_at:'2026-11-05T10:00:00Z',clarity:4,accuracy:4,dp_relevance:4,originality:4,sources:4};
const assignment={assigned_at:date,contribution_type:'content',status:'accepted',topics:'Practice guide',documents:[],reviews:[]};
const students=[
 {...assignment,application_id:'ready',student_name:'Ready Student',documents:[draft]},
 {...assignment,application_id:'waiting',student_name:'Waiting Student'},
 {...assignment,application_id:'reviewed',student_name:'Reviewed Student',documents:[draft],reviews:[review]},
 {...assignment,application_id:'outreach',student_name:'Outreach Student',contribution_type:'promotion',promotion_evidence_count:1},
];
const app={id:'student-app',created_at:date,status:'accepted',applicant_type:'student',contribution_type:'content',topics:'Test resource',contribution_idea:'Example work',tasks:[],documents:[],revisions:[],reviews:[]};
try{
 for(const [role,width] of [['teacher',1440],['teacher',390],['student',1440],['student',390]]){
  const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
  await c.route('**/qdqseajcukfdbfikjptu.supabase.co/**',async request=>{
   const url=new URL(request.request().url()),rpc=url.pathname.split('/').pop();
   const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*'};
   if(request.request().method()==='OPTIONS')return request.fulfill({status:204,headers});
   const fixtures={user,is_litlab_admin:false,
    get_my_litlab_contributor_account_role:{role,is_admin:false,needs_choice:false,reviewer_specialization:'both'},
    get_my_litlab_contributor_workspace:role==='student'?[app]:[],
    get_my_litlab_teacher_assignments:role==='teacher'?students:[],
    get_litlab_promotion_review_context:{stage:'supervisor_review',review_ready:true,evidence:[],reflections:[]}
   };
   await request.fulfill({status:200,headers,json:fixtures[rpc]??[]});
  });
  await c.addInitScript(({user})=>{
   const exp=Math.floor(Date.now()/1000)+3600;
   localStorage.setItem('litlabSupabaseSession',JSON.stringify({
    access_token:'e30.'+btoa(JSON.stringify({sub:user.id,email:user.email,exp}))+'.test',
    expires_at:exp,refresh_token:'fixture'
   }));
   localStorage.setItem('ibdplabsSignInReminderSeen','true');
   localStorage.setItem('litlabContributorPromptPreference',JSON.stringify({mode:'never'}));
   sessionStorage.setItem('litlabContributorPromptDismissed','1');
  },{user});
  const p=await c.newPage();
  p.setDefaultTimeout(8500);
  await p.goto(base+'/#contribute?subject=english',{waitUntil:'domcontentloaded'});
  const guide=p.getByRole('navigation',{name:'Contributor page sections'});
  if(role==='teacher'){
   const reviewButton=guide.getByRole('button',{name:'Review student'});
   await reviewButton.click();
   assert.equal(await reviewButton.getAttribute('aria-current'),'location');
   assert.equal(await p.evaluate(()=>document.activeElement?.closest('.ll-teacher-assignment')?.dataset.teacherStudentId),'ready');
   await guide.getByRole('button',{name:'My students'}).click();
   await p.getByRole('button',{name:/Waiting Student/}).click();
   await reviewButton.waitFor({state:'hidden'});
   await p.getByRole('button',{name:/Reviewed Student/}).click();
   const history=guide.getByRole('button',{name:'Review history'});
   await history.click();
   assert.equal(await history.getAttribute('aria-current'),'location');
   const historyTarget=await history.getAttribute('data-contributor-section-jump');
   const focused=await p.evaluate(id=>({target:document.getElementById(id)?.outerHTML?.slice(0,450),open:document.querySelector('.ll-teacher-assignment:not([hidden])')?.dataset.teacherStudentId}),historyTarget);
   assert.match(focused.target,/Reviewed draft/);
   assert.equal(focused.open,'reviewed');
   if(width===390)await p.getByRole('button',{name:'Student list'}).click();
   else await guide.getByRole('button',{name:'My students'}).click();
   assert.equal(await guide.getByRole('button',{name:'My students'}).getAttribute('aria-current'),'location');
   await p.getByRole('button',{name:/Outreach Student/}).click();
   const evidence=guide.getByRole('button',{name:'Review evidence'});
   await evidence.click();
   assert.equal(await evidence.getAttribute('aria-current'),'location');
   const evidenceTarget=await evidence.getAttribute('data-contributor-section-jump');
   assert.equal(await p.locator('#'+evidenceTarget).getAttribute('data-promotion-supervisor-review'),'outreach');
   await guide.getByRole('button',{name:'My students'}).click();
   await p.getByRole('button',{name:/Ready Student/}).click();
   await reviewButton.waitFor();
   await evidence.waitFor({state:'hidden'});
  }else{
   const tabs=p.getByRole('tablist',{name:'Workspace'});
   const work=tabs.getByRole('tab',{name:'Work'});
   await work.waitFor();
   assert.equal(await work.getAttribute('aria-selected'),'true');
   await work.press('ArrowRight');
   assert.equal(await tabs.getByRole('tab',{name:'Feedback'}).getAttribute('aria-selected'),'true');
   await tabs.getByRole('tab',{name:'Reflections'}).click();
   const reflections=p.locator('[data-student-workspace-area="reflections"]').first();
   await reflections.waitFor();
   await tabs.getByRole('tab',{name:'Records'}).click();
   await reflections.waitFor({state:'hidden'});
   await p.getByRole('region',{name:'Certificates and resources'}).waitFor();
   assert.equal(await p.getByRole('tabpanel').getAttribute('aria-labelledby'),'cas-workspace-tab-records');
  }
  console.log('PASS: '+role+' workspace at '+width+'px');
  await c.close();
 }
}finally{await browser.close()}
