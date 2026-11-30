import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const origin='http://127.0.0.1:4179';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:'inherit'});
let browser;
try{
  for(let i=0;i<80;i++){
    try{if((await fetch(origin)).ok)break}catch{}
    if(i===79)throw Error('Preview server unavailable');
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  const page=await context.newPage();
  const dialog=page.locator('.fv-guide');
  await page.goto(origin);
  await dialog.waitFor({state:'visible'});
  await dialog.getByRole('button',{name:/BioLab IB Biology/}).click();
  await dialog.getByRole('button',{name:'Get started'}).click();
  assert.equal(await dialog.locator('.fv-resource').count(),6);
  await dialog.getByRole('button',{name:'LitLab',exact:true}).click();
  assert.equal(await dialog.locator('.fv-resource').count(),7);
  await dialog.getByRole('button',{name:/Books Explore literary works/}).click();
  await page.waitForURL('**/#books');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-auth-modal]').count(),0);
  await page.reload();
  await page.waitForTimeout(850);
  assert.equal(await dialog.isVisible(),false,'Guide must not automatically reopen after completion');
  const destinations=[
    ['LitLab','Start Here','start'],['LitLab','Papers','papers'],['LitLab','Individual Oral','io'],
    ['LitLab','Books','books'],['LitLab','Essays','essays'],['LitLab','Skills Lab','skills'],['LitLab','Toolkit','glossary'],
    ['BioLab','Lessons','biology'],['BioLab','Cheat Sheets','biology?resource=cheat-sheets'],
    ['BioLab','Flashcards','biology?resource=flashcards'],['BioLab','Diagrams','biology?resource=drawing'],
    ['BioLab','Practice','biology?resource=practice'],['BioLab','Sources','biology/sources']
  ];
  for(const [lab,title,route] of destinations){
    await page.getByRole('button',{name:'Quick tour'}).click();
    await dialog.getByRole('button',{name:'Get started'}).click();
    await dialog.getByRole('button',{name:lab,exact:true}).click();
    await dialog.locator('.fv-resource').filter({has:page.locator('strong',{hasText:new RegExp('^'+title+'$')})}).click();
    await page.waitForFunction(target=>location.hash==='#'+target,route);
    await dialog.waitFor({state:'hidden'});
    assert.equal(await page.locator('[data-auth-modal]').count(),0);
  }
  await context.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,hasTouch:true});
  const small=await mobile.newPage();
  await small.goto(origin+'/#biology');
  const mobileGuide=small.locator('.fv-guide');
  await mobileGuide.waitFor({state:'visible'});
  assert.equal(await mobileGuide.getAttribute('data-lab'),'biology');
  await mobileGuide.getByRole('button',{name:'Get started'}).click();
  assert.equal(await mobileGuide.locator('.fv-resource').count(),6);
  assert.equal(await mobileGuide.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'Guide must fit the mobile viewport');
  await small.keyboard.press('Escape');
  await mobileGuide.waitFor({state:'hidden'});
  await small.reload();
  await small.waitForTimeout(850);
  assert.equal(await mobileGuide.isVisible(),false,'Skipping must be remembered');
  await small.getByRole('button',{name:'Quick tour'}).click();
  await mobileGuide.waitFor({state:'visible'});
  await mobileGuide.getByRole('button',{name:'Explore on my own'}).click();
  await mobileGuide.waitFor({state:'hidden'});
  await mobile.close();
  console.log('First-visit guide checks passed: all routes, guest access, persistence and mobile.');
}finally{
  await browser?.close();
  server.kill();
}
