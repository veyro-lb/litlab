import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=(process.env.SMOKE_BASE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});
  await context.addInitScript(()=>{
   localStorage.setItem('ibdplabsSignInReminderSeen','true');
   localStorage.setItem('litlabContributorPromptPreference',JSON.stringify({mode:'never'}));
   sessionStorage.setItem('litlabContributorPromptDismissed','1');
  });
  const page=await context.newPage();
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const visible=async selector=>page.locator(selector).first().waitFor({state:'visible'});
  const hash=async expected=>page.waitForURL(url=>url.hash===expected);
  const click=async(selector,expected,target)=>{
   await page.locator(selector).first().click();
   await hash(expected);
   await visible(target);
  };
  await page.goto(base+'/#home',{waitUntil:'domcontentloaded'});
  await visible('.labs-welcome');
  const cards=page.locator('.labs-choices .labs-choice');
  assert.equal(await cards.count(),3,'Exactly three study spaces');
  assert.equal(await page.locator('.labs-card-actions .labs-primary').count(),3);
  assert.equal(await page.locator('.labs-card-actions .labs-example').count(),3);
  assert.equal(await page.locator('.labs-choice[data-lab=english] .labs-example').getAttribute('href'),'#books');
  assert.equal(await page.locator('.labs-choice[data-lab=biology] .labs-example').getAttribute('href'),'#biology?resource=cheat-sheets');
  assert.equal(await page.locator('.labs-choice[data-lab=cas] .labs-example').getAttribute('href'),'#caslab#cas-steps');
  const layout=await cards.evaluateAll(elements=>elements.map(el=>{const card=el.getBoundingClientRect(),primary=el.querySelector('.labs-primary').getBoundingClientRect(),secondary=el.querySelector('.labs-example').getBoundingClientRect();return {left:card.left,right:card.right,top:card.top,bottom:card.bottom,primary:primary.top,secondary:secondary.top}}));
  assert.ok(layout.every(card=>card.left>=-1&&card.right<=viewport.width+1),'Homepage cards stay within viewport');
  if(viewport.width>=801){assert.ok(layout.every(card=>Math.abs(card.primary-layout[0].primary)<=1&&Math.abs(card.secondary-layout[0].secondary)<=1),'Desktop actions align across all three cards');}
  else {assert.ok(layout.every((card,index)=>index===0||card.top>=layout[index-1].bottom-1),'Mobile cards stack cleanly');}
  await visible('footer.labs-home-footer a[href="#privacy"]');
  await page.locator('.labs-choice[data-lab=cas] .labs-example').click();
  await hash('#caslab#cas-steps');
  await visible('#cas-steps');
  const stepsInView=()=>page.waitForFunction(()=>{
   const heading=document.getElementById('cas-steps');
   const header=document.querySelector('.topbar');
   const rect=heading?.getBoundingClientRect();
   return document.activeElement===heading&&rect&&rect.top>=header.getBoundingClientRect().bottom-1&&rect.bottom<=innerHeight;
  });
  await stepsInView();
  await page.reload({waitUntil:'domcontentloaded'});
  await hash('#caslab#cas-steps');
  await stepsInView();
  await page.goBack();await hash('#home');await visible('.labs-welcome');
  await click('.labs-choice[data-lab=cas] a.labs-primary','#caslab','.caslab-hub[data-cas-path=all]');
  await visible('.cas-landing-hero');
  assert.match(await page.locator('.cas-landing-hero h1').innerText(),/Small contributions\.\s*Real impact\./);
  assert.equal(await page.locator('.cas-path-card').count(),2);
  if(viewport.width===390){
   await page.getByRole('button',{name:'Toggle menu'}).click();
   assert.equal(await page.getByRole('button',{name:'CASLab',exact:true}).getAttribute('aria-current'),'page');
   await page.getByRole('button',{name:'Toggle menu'}).click();
  }else{
   await visible('.labs-shared-nav a[href="#caslab"][aria-current="page"]');
  }
  await click('.caslab-hub a[href="#caslab/biology"]','#caslab/biology','.caslab-hub[data-cas-path=biology]');
  await click('.caslab-hub a.cas-primary','#contribute?subject=biology','#ll-contributor-root .ll-contrib-page[data-cas-subject=biology]');
  await visible('#ll-contributor-root [data-contributor-account-gate] button');
  await visible('.cas-subject-nav a[href="#contribute?subject=biology"][aria-current="page"]');
  const publicTools=page.getByRole('region',{name:'Certificates and resources'});
  const sections=page.getByRole('navigation',{name:'Contributor page sections'});
  await sections.getByRole('button',{name:'Certificates and resources',exact:true}).click();
  await publicTools.waitFor();
  assert.equal(await sections.getByRole('button',{name:'Certificates and resources',exact:true}).getAttribute('aria-current'),'location');
  assert.ok(await sections.evaluate(nav=>nav.getBoundingClientRect().right<=window.innerWidth));
  const verifyCertificate=publicTools.getByText('Verify a certificate',{exact:true});
  await verifyCertificate.waitFor();
  assert.equal(await publicTools.getByLabel('Certificate code').isVisible(),false);
  await verifyCertificate.click();
  await publicTools.getByLabel('Certificate code').waitFor();
  await verifyCertificate.click();
  assert.equal(await publicTools.getByLabel('Certificate code').isVisible(),false);
  const bioSteps=await page.locator('.cas-shared-steps article').allTextContents();
  assert.equal(bioSteps.length,3);
  assert.ok(bioSteps.join(' ').includes('IBDPLabs team'));
  assert.ok(!bioSteps.join(' ').includes('LitLab'));
  await click('#ll-contributor-root .cas-subject-nav a[href="#contribute?subject=english"]','#contribute?subject=english','#ll-contributor-root .ll-contrib-page[data-cas-subject=english]');
  await visible('#ll-contributor-root [data-contributor-account-gate] button');
  await visible('.cas-subject-nav a[href="#contribute?subject=english"][aria-current="page"]');
  assert.deepEqual(await page.locator('.cas-shared-steps article').allTextContents(),bioSteps,'Same CAS workflow for both subjects');
  await page.reload({waitUntil:'domcontentloaded'});
  await visible('#ll-contributor-root .ll-contrib-page[data-cas-subject=english]');
  await click('#ll-contributor-root .ll-contrib-brand','#home','.labs-welcome');
  await click('.labs-choice[data-lab=english] a.labs-primary','#litlab','.litlab-workspace');
  await page.goBack();await hash('#home');await visible('.labs-welcome');
  await click('.labs-choice[data-lab=cas] a.labs-primary','#caslab','.caslab-hub[data-cas-path=all]');
  await click('.caslab-hub a[href="#caslab/english"]','#caslab/english','.caslab-hub[data-cas-path=english]');
  await click('.caslab-hub a.cas-back','#caslab','.caslab-hub[data-cas-path=all]');
  await click('.cas-footer a[href="#home"]','#home','.labs-welcome');
  assert.deepEqual(errors,[],'Uncaught browser errors');
  console.log('PASS: CASLab pathway clicks, sign-in gate, reload, subject switching and return navigation at '+viewport.width+'px');
  await context.close();
 }
}finally{await browser.close();}
