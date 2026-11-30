import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
const origin='http://127.0.0.1:4179';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4179','--strict-port'],{stdio:'inherit'});
let browser;
try{
  for(let i=0;i<80;i++){
    try{if((await fetch(origin)).ok)break}catch{}
    if(i===79)throw Error('Preview server unavailable');
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  const executablePath=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean).find(existsSync);
  browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  const page=await context.newPage();
  const dialog=page.locator('.fv-guide');
  const launcher=page.locator('.fv-guide-trigger');
  await page.goto(origin);
  await dialog.waitFor({state:'visible'});
  assert.equal(await dialog.locator('.fv-choice').count(),2);
  assert.equal(await dialog.locator('.fv-resource').count(),0,'Welcome must not overwhelm visitors with the full resource list');
  await dialog.getByRole('button',{name:'Get started'}).click();
  assert.equal(await dialog.locator('[data-lab=english].fv-lab .fv-resource').count(),7);
  await dialog.getByRole('button',{name:'BioLab',exact:true}).click();
  assert.equal(await dialog.locator('[data-lab=biology].fv-lab .fv-resource').count(),6);
  await dialog.getByRole('button',{name:'LitLab',exact:true}).click();
  assert.equal(await launcher.count(),1,'Exactly one launcher on Home');
  assert.equal(await page.locator('.subject-bar .fv-guide-trigger').count(),0);
  await dialog.getByRole('button',{name:/Books Explore literary works/}).click();
  await page.waitForURL('**/#books');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-auth-modal]').count(),0);
  await launcher.waitFor({state:'detached'});
  assert.equal(await launcher.count(),0,'No intro launcher on resource pages');
  await page.reload();
  await page.waitForTimeout(850);
  assert.equal(await dialog.isVisible(),false,'Guide must not automatically reopen after completion');
  const destinations=[
    ['Start Here','start'],['Papers','papers'],['Individual Oral','io'],
    ['Books','books'],['Essays','essays'],['Skills Lab','skills'],['Toolkit','glossary'],
    ['Lessons','biology'],['Cheat Sheets','biology?resource=cheat-sheets'],
    ['Flashcards','biology?resource=flashcards'],['Diagrams','biology?resource=drawing'],
    ['Practice','biology?resource=practice'],['Sources','biology/sources']
  ];
  for(const [title,route] of destinations){
    await page.goto(origin+'/#home');
    await launcher.waitFor({state:'visible'});
    await launcher.click();
    await dialog.waitFor({state:'visible'});
    await dialog.getByRole('button',{name:'Get started'}).click();
    const biology=route.startsWith('biology');
    await dialog.getByRole('button',{name:biology?'BioLab':'LitLab',exact:true}).click();
    assert.equal(await dialog.locator('.fv-resource').count(),biology?6:7);
    await dialog.locator('.fv-resource').filter({has:page.locator('strong',{hasText:new RegExp('^'+title+'$')})}).click();
    await page.waitForFunction(target=>location.hash==='#'+target,route);
    await dialog.waitFor({state:'hidden'});
    await launcher.waitFor({state:'detached'});
    assert.equal(await page.locator('[data-auth-modal]').count(),0);
  }
  await context.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,hasTouch:true});
  const small=await mobile.newPage();
  await small.goto(origin+'/#biology');
  const mobileGuide=small.locator('.fv-guide');
  await mobileGuide.waitFor({state:'visible'});
  assert.equal(await mobileGuide.locator('.fv-choice').count(),2);
  await mobileGuide.getByRole('button',{name:'Get started'}).click();
  assert.equal(await mobileGuide.locator('.fv-resource').count(),6);
  assert.equal(await small.locator('.fv-guide-trigger').count(),0);
  assert.equal(await mobileGuide.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'Guide must fit the mobile viewport');
  const scroll=mobileGuide.locator('.fv-scroll');
  assert.equal(await scroll.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'Resource list must not overflow horizontally');
  await mobileGuide.getByRole('button',{name:'LitLab',exact:true}).click();
  assert.equal(await mobileGuide.locator('.fv-resource').count(),7);
  await scroll.evaluate(el=>el.scrollTop=el.scrollHeight);
  const skip=mobileGuide.locator('.fv-skip');
  const visible=await skip.boundingBox();
  assert.ok(visible&&visible.y>=0&&visible.y+visible.height<=844,'Skip stays visible while scrolling');
  await skip.click();
  await mobileGuide.waitFor({state:'hidden'});
  await small.reload();
  await small.waitForTimeout(850);
  assert.equal(await mobileGuide.isVisible(),false,'Skipping must be remembered');
  await small.goto(origin+'/#home');
  const homeLauncher=small.locator('.fv-guide-trigger');
  await homeLauncher.click();
  await mobileGuide.waitFor({state:'visible'});
  assert.equal(await scroll.evaluate(el=>el.scrollTop),0,'Replay starts from the top');
  assert.equal(await mobileGuide.getAttribute('data-stage'),'1');
  await small.keyboard.press('Escape');
  await mobileGuide.waitFor({state:'hidden'});
  await mobile.close();
  console.log('First-visit guide checks passed: two-step introduction and both subject tabs, home-only launcher, all routes, guest access, persistence and mobile.');
}finally{
  await browser?.close();
  server.kill();
}
