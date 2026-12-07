import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=(process.env.SMOKE_BASE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const browser=await chromium.launch({headless:true});
try{
 for(const subject of ['english','biology']){
  const context=await browser.newContext({viewport:{width:subject==='english'?1440:390,height:844},reducedMotion:'reduce'});
  const page=await context.newPage();
  const id='00000000-0000-4000-8000-000000000001';
  const rows=[];let fail=false;let sends=0;
  // Test-only fixtures: intercept every Supabase request. No real account or message is used.
  await context.route('**/qdqseajcukfdbfikjptu.supabase.co/**',async route=>{
   const req=route.request(),url=new URL(req.url()),name=url.pathname.split('/').pop();
   const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
   if(req.method()==='OPTIONS'){await route.fulfill({status:204,headers});return}
   let data=null,status=200;
   if(name==='get_my_litlab_contributor_messages'||name==='admin_get_litlab_contributor_messages'){
    const body=req.postDataJSON();if(body.p_application_id!==id){status=403;data={message:'Forbidden'}}else data=rows;
   }else if(name==='send_my_litlab_contributor_message'||name==='admin_send_litlab_contributor_message'){
    const body=req.postDataJSON();assert.equal(body.p_application_id,id);sends++;
    if(fail){status=503;data={message:'Test failure'}}else{data={id:String(sends),sender_role:name.startsWith('admin')?'admin':'contributor',body:body.p_body,created_at:new Date().toISOString()};rows.push(data)}
   }else if(name==='is_litlab_admin')data=false;
   else if(name==='get_my_litlab_contributor_account_role')data={role:'student',is_admin:false};
   else if(url.pathname.includes('/auth/v1/user'))data={id:'00000000-0000-4000-8000-000000000002',email:'test@example.invalid',user_metadata:{full_name:'Test User'}};
   else data=[];
   await route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)});
  });
  await page.goto(base+'/#contribute?subject='+subject,{waitUntil:'domcontentloaded'});
  await page.locator('#ll-contributor-root [data-contributor-account-gate] button').first().waitFor({state:'visible'});
  await page.waitForFunction(()=>document.documentElement.dataset.litlabFeatureReady==='contributor');
  await page.evaluate(({id,subject})=>{
   const payload=btoa(JSON.stringify({sub:'00000000-0000-4000-8000-000000000002',email:'test@example.invalid',exp:Math.floor(Date.now()/1000)+3600}));
   localStorage.setItem('litlabSupabaseSession',JSON.stringify({access_token:'e30.'+payload+'.test',expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:'test'}));
   const button=document.createElement('button');button.type='button';button.id='test-message-opener';button.textContent='Messages';button.dataset.chatOpen='true';button.dataset.chatMode='user';button.dataset.applicationId=id;button.dataset.chatTitle=subject+' test contribution';
   button.style.cssText='position:fixed;top:8px;left:8px;z-index:9999';document.body.appendChild(button);
  },{id,subject});
  await page.locator('#test-message-opener').click();
  const modal=page.locator('#ll-contributor-chat-modal');
  await modal.getByText('No messages yet.').waitFor({state:'visible'});
  const input=modal.locator('textarea');
  await input.fill('Test first message');
  await modal.getByRole('button',{name:'Send message'}).click();
  await modal.getByText('Test first message',{exact:true}).waitFor();
  assert.equal(sends,1);
  rows.push({id:'reply',sender_role:'admin',body:'Test team reply',created_at:new Date().toISOString()});
  await modal.getByText('Test team reply',{exact:true}).waitFor({timeout:15000});
  fail=true;
  await input.fill('Draft to preserve');
  await modal.getByRole('button',{name:'Send message'}).click();
  await modal.getByText(/Your draft is still here/).waitFor();
  assert.equal(await input.inputValue(),'Draft to preserve');
  await modal.getByRole('button',{name:'Close chat'}).click();
  await modal.waitFor({state:'detached'});
  console.log('PASS: '+subject+' private chat empty state, send, reply polling, failed send draft and close (mocked API)');
  await context.close();
 }
}finally{await browser.close()}
