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
  await click('.labs-choice[data-lab=cas] a.labs-primary','#caslab','.caslab-hub[data-cas-path=all]');
  await visible('.cas-landing-hero');
  assert.match(await page.locator('.cas-landing-hero h1').innerText(),/Small contributions\.\s*Real impact\./);
  assert.equal(await page.locator('.cas-path-card').count(),2);
  await click('.caslab-hub a[href="#caslab/biology"]','#caslab/biology','.caslab-hub[data-cas-path=biology]');
  await click('.caslab-hub a.cas-primary','#contribute?subject=biology','#ll-contributor-root .ll-contrib-page[data-cas-subject=biology]');
  await visible('#ll-contributor-root [data-contributor-account-gate] button');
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
