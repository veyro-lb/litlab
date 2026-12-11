import './contributor-promotion-submission.css';

const U='https://qdqseajcukfdbfikjptu.supabase.co';
const K='sb_publishable_FNjxRB0rtl5TwnC8NtCDGg_RHEpSZLN';
const S='litlabSupabaseSession';
const BUCKET='promotion-evidence';
const MAX_FILES=5;
const MAX_FILE_BYTES=10*1024*1024;
type Row=Record<string,any>;
type Workspace=Row&{id:string;status:string;applicant_type?:string;contribution_type?:string};

let workspaces:Workspace[]=[];
let assignments:Row[]=[];
let selectedId='';
let adminAppId='';
let timer=0;
const contexts=new Map<string,Row>();
const loading=new Set<string>();

function tok(){try{return String(JSON.parse(localStorage.getItem(S)||'null')?.access_token||'')}catch{return ''}}
function route(){return location.hash.replace(/^#/,'').split('#')[0].split('?')[0]||'home'}
function uid(){try{const p=tok().split('.')[1];if(!p)return '';const n=p.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(p.length/4)*4,'=');return String(JSON.parse(atob(n))?.sub||'')}catch{return ''}}
function esc(v:any){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c))}
function label(v:any){return String(v??'').replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
function fmt(v?:string){if(!v)return '';const d=new Date(v);return Number.isNaN(d.getTime())?'':d.toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'})}
function bytes(v:number){if(v<1024)return `${v} B`;if(v<1024*1024)return `${Math.round(v/1024)} KB`;return `${(v/1024/1024).toFixed(1)} MB`}
function encodePath(path:string){return String(path||'').split('/').map(encodeURIComponent).join('/')}
function current(){return workspaces.find(x=>x.id===selectedId)||workspaces[0]||null}
function isPromotion(x:Row|null|undefined){return String(x?.contribution_type||'').trim().toLowerCase()==='promotion'}
function randomId(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`}
function safeName(v:string){const clean=String(v||'evidence').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,'').replace(/[<>:"/\\|?*]+/g,'-').replace(/\s+/g,' ').trim();return Array.from(clean||'evidence').slice(0,220).join('')}

async function message(r:Response){try{const t=await r.text();if(!t)return `Request failed (${r.status})`;try{const j=JSON.parse(t);return j.message||j.error_description||j.error||t}catch{return t}}catch{return `Request failed (${r.status})`}}
async function rpc<T=any>(name:string,body:Row={}):Promise<T>{if(!tok())throw new Error('Sign in required');const r=await fetch(`${U}/rest/v1/rpc/${name}`,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',apikey:K,Authorization:`Bearer ${tok()}`},body:JSON.stringify(body)});if(!r.ok)throw new Error(await message(r));const t=await r.text();return (t?JSON.parse(t):null) as T}
async function loadContext(id:string,force=false){if(!id||loading.has(id)||(!force&&contexts.has(id)))return;loading.add(id);try{contexts.set(id,await rpc('get_litlab_promotion_review_context',{p_application_id:id}))}finally{loading.delete(id)}}

const channels=['Discord / community server','Instagram','TikTok','WhatsApp / group chat','Email / newsletter','Website / blog','School platform / LMS','Poster / flyer / QR','In-person / classroom','Event / club / student group','Other'];
const mediums=['Social media post','Story / reel / short video','Community / server message','Group / chat message','Email / newsletter feature','Poster / flyer','QR code promotion','Classroom / in-person announcement','Campaign graphic / asset','Analytics / results update','Other'];
function options(rows:string[]){return rows.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}

function evidenceHistory(ctx:Row){const rows:Array<Row>=Array.isArray(ctx.evidence)?ctx.evidence:[];if(!rows.length)return '<div class="ll-promo-empty"><b>No promotion evidence submitted yet.</b><span>Your first submission will appear here and become the record reviewed by your supervisor and IBDPLabs.</span></div>';return `<div class="ll-promo-history">${rows.map((x,i)=>`<article><header><div><span>${esc(x.promotion_channel||label(x.evidence_type||'Promotion evidence'))}</span><h4>${esc(x.title||'Promotion evidence')}</h4></div><em>${esc(fmt(x.activity_date||x.created_at))}</em></header><div class="ll-promo-history-meta"><b>${esc(x.promotion_medium||label(x.evidence_type||'Evidence'))}</b>${x.promotion_mode?`<span>${esc(label(x.promotion_mode))}</span>`:''}${x.audience?`<span>Audience: ${esc(x.audience)}</span>`:''}</div>${x.note?`<p>${esc(x.note)}</p>`:''}${x.results?`<div class="ll-promo-result"><b>Results / response</b><span>${esc(x.results)}</span></div>`:''}<div class="ll-promo-history-actions">${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Open promotion link ↗</a>`:''}${(x.files||[]).map((f:Row)=>`<button type="button" data-promotion-open-file="${esc(f.storage_path)}" data-promotion-file-name="${esc(f.original_name)}">📎 ${esc(f.original_name)}</button>`).join('')}</div><small>Submission ${rows.length-i} • Added ${esc(fmt(x.created_at))}</small></article>`).join('')}</div>`}

function pageMarkup(a:Workspace,ctx:Row){const editable=['accepted','reviewing'].includes(a.status);return `<div class="ll-promo-submit-hero"><div><span>CASLAB · OUTREACH</span><h2>Submit evidence</h2><p>Share what you did and attach proof. Your reviewer receives everything together.</p></div></div>${editable?`<form class="ll-promo-submit-form" data-promotion-submission-form="${esc(a.id)}"><fieldset class="ll-promo-mode"><legend>Activity format</legend><label><input type="radio" name="mode" value="digital" checked/><span><b>Online</b><small>Social post, message, email, website, story, etc.</small></span></label><label><input type="radio" name="mode" value="physical"/><span><b>In person</b><small>Poster, flyer, classroom announcement, event, etc.</small></span></label><label><input type="radio" name="mode" value="mixed"/><span><b>Both</b><small>Online and in person.</small></span></label></fieldset><div class="ll-promo-grid two"><label><span>Where?</span><select name="channel" required><option value="">Choose a channel or location…</option>${options(channels)}</select></label><label><span>Activity type</span><select name="medium" required><option value="">Choose the evidence type…</option>${options(mediums)}</select></label></div><div class="ll-promo-grid two"><label><span>Date</span><input name="activity_date" type="date" max="${new Date().toISOString().slice(0,10)}" value="${new Date().toISOString().slice(0,10)}" required/></label><label><span>Who did you reach?</span><input name="audience" required minlength="2" maxlength="500" placeholder="e.g. IB students at my school"/></label></div><section class="ll-promo-proof-grid"><label class="ll-promo-link"><span data-promotion-link-label>Promotion link <b>required for online promotion</b></span><input name="url" type="url" maxlength="2000" placeholder="https://…" required/><small data-promotion-link-help>Use the public or shareable post/message/page link where permitted.</small></label><label class="ll-promo-drop" data-promotion-drop><input name="files" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" multiple/><span aria-hidden="true">↑</span><b>Choose files or drop them here</b><small>PNG, JPG, WEBP or PDF • up to 5 files • 10 MB each</small><em data-promotion-file-rule>Optional, but strongly recommended for online promotion.</em></label></section><div class="ll-promo-selected" data-promotion-selected-files hidden></div><label><span>Describe your activity</span><textarea name="note" required minlength="10" maxlength="3000" rows="3" placeholder="What did you share, and what does your evidence show?"></textarea></label><details class="cas-extra-results"><summary>More details (optional)</summary><label><span>Custom activity title</span><input name="title" maxlength="180" placeholder="Leave blank to use an automatic title"/></label><label><span>Results / response</span><textarea name="results" maxlength="2000" rows="2" placeholder="Views, responses, feedback or other results (if known)."></textarea></label></details><p class="ll-promo-submit-check">Submit genuine evidence only. Remove private student information.</p><div class="ll-promo-submit-action"><div><b>Send for review</b><span>Shared privately with your assigned mentor and IBDPLabs admins.</span></div><button type="submit">Submit evidence</button></div><small class="ll-promo-form-state" data-promotion-submit-state role="status" aria-live="polite"></small></form>`:`<div class="ll-promo-readonly"><b>${a.status==='completed'?'This Promotion contribution is complete.':'New evidence is not open at this stage.'}</b><span>Your saved submissions remain below.</span></div>`}<section class="ll-promo-saved"><div><span>SUBMISSION HISTORY</span><h3>Previous submissions</h3></div>${evidenceHistory(ctx)}</section>`}

function patchGuide(app:Workspace,page:HTMLElement){
  const guide=document.querySelector<HTMLElement>('[data-contributor-state-guide]');
  if(!guide)return;

  const submission=guide.querySelector<HTMLButtonElement>('[data-section-key="submission"]');
  if(submission){
    const open=['accepted','reviewing','completed'].includes(app.status);
    const label=app.status==='completed'?'Submitted evidence':'Submit evidence';
    if(submission.textContent!==label)submission.textContent=label;
    if(submission.classList.contains('locked')===open)submission.classList.toggle('locked',!open);
    if(open){
      submission.removeAttribute('aria-disabled');
      submission.removeAttribute('data-contributor-locked');
      submission.dataset.contributorSectionJump=page.id;
      submission.dataset.promotionSubmissionJump='true';
    }else{
      if(submission.getAttribute('aria-disabled')!=='true')submission.setAttribute('aria-disabled','true');
      submission.dataset.contributorLocked=app.status==='new'
        ? 'Promotion evidence opens after IBDPLabs accepts the contribution.'
        : 'This Promotion contribution is closed.';
      delete submission.dataset.contributorSectionJump;
      delete submission.dataset.promotionSubmissionJump;
    }
  }

  const evidence=guide.querySelector<HTMLButtonElement>('[data-section-key="evidence"]');
  if(evidence&&!evidence.hidden)evidence.hidden=true;
  const feedback=guide.querySelector<HTMLButtonElement>('[data-section-key="teacher-feedback"]');
  if(feedback&&feedback.textContent!=='Supervisor feedback')feedback.textContent='Supervisor feedback';
}

function syncOutreachFeedback(page:HTMLElement, context:Row){
  const review=context.latest_supervisor_review;
  const current=page.parentElement?.querySelector<HTMLElement>('[data-student-outreach-feedback]');
  if(!review){
    current?.remove();
    return;
  }
  const parts=[
    ['Feedback',review.summary],
    ['What went well',review.strengths],
    ['What to improve',review.improvements],
    ['Next steps',review.specific_corrections]
  ];
  const status=review.recommendation==='approve'?'Evidence approved':'Changes requested';
  const content=`<div class="ll-card-title"><h3>Supervisor feedback</h3><em>${status}</em></div>${parts.filter(([,value])=>value).map(([label,value])=>`<p><strong>${label}</strong><br/>${esc(value)}</p>`).join('')}`;
  if(current){
    if(current.dataset.feedbackContent!==content){
      current.dataset.feedbackContent=content;
      current.innerHTML=content;
    }
    return;
  }
  const card=document.createElement('article');
  card.className='ll-workspace-card ll-promotion-review-summary';
  card.dataset.studentOutreachFeedback='true';
  card.dataset.studentWorkspaceArea='feedback';
  card.dataset.feedbackContent=content;
  card.innerHTML=content;
  page.after(card);
}

async function mountStudent(){
  if(route()!=='contribute')return;
  const app=current();
  if(!app||!isPromotion(app))return;
  const root=document.querySelector<HTMLElement>('[data-contributor-workspace]');
  const grid=root?.querySelector<HTMLElement>('.ll-workspace-grid');
  if(!root||!grid)return;
  if(!root.classList.contains('ll-promotion-workspace-mode'))root.classList.add('ll-promotion-workspace-mode');
  const generic=root.querySelector<HTMLElement>('[data-v3-evidence]');
  if(generic&&!generic.hidden)generic.hidden=true;

  let page=root.querySelector<HTMLElement>('[data-promotion-submission-page]');
  if(!page){
    page=document.createElement('article');
    page.className='ll-workspace-card ll-promotion-submission-page';
    page.dataset.promotionSubmissionPage='true';
    page.id='ll-promotion-submission';
    if(generic)generic.before(page);else grid.append(page);
  }
  patchGuide(app,page);
  if(loading.has(app.id))return;
  if(!contexts.has(app.id)){
    if(!page.firstElementChild)page.innerHTML='<div class="ll-promo-loading"><i></i><b>Loading your evidence…</b></div>';
    try{
      await loadContext(app.id);
    }catch(err){
      if(!page.dataset.signature)page.innerHTML=`<div class="ll-promo-error"><b>Evidence could not load.</b><span>${esc(err instanceof Error?err.message:'Please refresh and try again.')}</span></div>`;
      return;
    }
  }
  if(!page.isConnected||current()?.id!==app.id)return;
  const context=contexts.get(app.id);
  if(!context)return;
  syncOutreachFeedback(page,context);
  const stage=String(context.stage||'');
  const submitted=Boolean(context.evidence?.length||Number(context.evidence_count)>0);
  const progressSignature=JSON.stringify([app.id,stage,submitted]);
  if(page.dataset.outreachProgress!==progressSignature){
    page.dataset.outreachProgress=progressSignature;
    window.dispatchEvent(new CustomEvent('litlab:student-outreach-progress',{detail:{id:app.id,stage,submitted}}));
  }
  const signature=JSON.stringify([app.status,context.evidence_count,context.evidence_file_count,context.latest_evidence_at,context.latest_supervisor_review?.id,context.activity?.length]);
  if(page.dataset.signature===signature)return;
  page.dataset.signature=signature;
  page.innerHTML=pageMarkup(app,context);
  syncMode(page);
}

function syncMode(scope:ParentNode=document){scope.querySelectorAll<HTMLFormElement>('[data-promotion-submission-form]').forEach(form=>{const mode=form.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.value||'digital';const url=form.querySelector<HTMLInputElement>('input[name="url"]');const labelEl=form.querySelector<HTMLElement>('[data-promotion-link-label]');const help=form.querySelector<HTMLElement>('[data-promotion-link-help]');const fileRule=form.querySelector<HTMLElement>('[data-promotion-file-rule]');if(url)url.required=mode!=='physical';if(labelEl)labelEl.innerHTML=mode==='physical'?'Promotion link <b>optional for physical promotion</b>':'Promotion link <b>required for online or mixed promotion</b>';if(help)help.textContent=mode==='physical'?'Add a link only if there is also an online page, post or QR destination.':'Use a public or shareable post/message/page link where permitted.';if(fileRule)fileRule.textContent=mode==='physical'?'Required: attach at least one photo, image or PDF.':'Optional, but strongly recommended so reviewers can see what the promotion looked like.'})}

async function validFile(file:File){if(file.size<=0||file.size>MAX_FILE_BYTES)return false;const b=new Uint8Array(await file.slice(0,12).arrayBuffer());if(file.type==='image/png')return b[0]===0x89&&b[1]===0x50&&b[2]===0x4e&&b[3]===0x47;if(file.type==='image/jpeg')return b[0]===0xff&&b[1]===0xd8&&b[2]===0xff;if(file.type==='image/webp')return String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';if(file.type==='application/pdf')return String.fromCharCode(...b.slice(0,5))==='%PDF-';return false}
function showFiles(input:HTMLInputElement){const box=input.closest('form')?.querySelector<HTMLElement>('[data-promotion-selected-files]');if(!box)return;const rows=Array.from(input.files||[]);box.hidden=!rows.length;box.innerHTML=rows.map(f=>`<span><b>${esc(f.name)}</b><small>${esc(bytes(f.size))}</small></span>`).join('')}
function state(form:HTMLFormElement,text:string,kind=''){const el=form.querySelector<HTMLElement>('[data-promotion-submit-state]');if(el){el.textContent=text;el.dataset.state=kind}}
async function cleanup(paths:string[]){await Promise.all(paths.map(async p=>{try{await fetch(`${U}/storage/v1/object/${BUCKET}/${encodePath(p)}`,{method:'DELETE',headers:{apikey:K,Authorization:`Bearer ${tok()}`}})}catch{}}))}

async function submit(form:HTMLFormElement,id:string){if(form.dataset.promotionSaving==='true')return;const auth=tok(),user=uid();if(!auth||!user){state(form,'Your sign-in expired. Sign in again and retry.','error');return}if(!form.checkValidity()){form.reportValidity();state(form,'Complete the required fields first.','error');return}const d=new FormData(form),mode=String(d.get('mode')||'digital'),input=form.querySelector<HTMLInputElement>('input[name="files"]'),files=Array.from(input?.files||[]);if(files.length>MAX_FILES){state(form,`Attach at most ${MAX_FILES} files.`, 'error');return}if(mode==='physical'&&!files.length){state(form,'Physical promotion needs at least one photo, image or PDF attachment.','error');return}for(const f of files){if(!await validFile(f)){state(form,`${f.name} is not a valid PNG, JPG, WEBP or PDF under 10 MB.`,'error');return}}const button=form.querySelector<HTMLButtonElement>('button[type="submit"]');const uploaded:string[]=[];const metas:Row[]=[];if(form.dataset.promotionSaving==='true')return;form.dataset.promotionSaving='true';let saved=false;try{if(button){button.disabled=true;button.textContent=files.length?'Uploading evidence…':'Submitting evidence…'}state(form,files.length?'Uploading your attachments privately…':'Saving your Promotion evidence…');for(const f of files){const ext=f.type==='image/png'?'png':f.type==='image/jpeg'?'jpg':f.type==='image/webp'?'webp':'pdf';const path=`${id}/${user}/${randomId()}.${ext}`;const r=await fetch(`${U}/storage/v1/object/${BUCKET}/${encodePath(path)}`,{method:'POST',headers:{apikey:K,Authorization:`Bearer ${auth}`,'Content-Type':f.type,'x-upsert':'false','Cache-Control':'no-store'},body:f});if(!r.ok)throw new Error(await message(r));uploaded.push(path);metas.push({storage_path:path,original_name:safeName(f.name),mime_type:f.type,file_size:f.size})}await rpc('submit_my_litlab_promotion_evidence',{p_application_id:id,p_channel:String(d.get('channel')||''),p_medium:String(d.get('medium')||''),p_mode:mode,p_title:(String(d.get('title')||'').trim()||[String(d.get('medium')||''),String(d.get('channel')||'')].filter(Boolean).join(' · ')).slice(0,180),p_activity_date:String(d.get('activity_date')||''),p_audience:String(d.get('audience')||''),p_url:String(d.get('url')||'').trim()||null,p_note:String(d.get('note')||''),p_results:String(d.get('results')||''),p_files:metas});saved=true;state(form,'Evidence submitted. Your reviewer can now see it.','success');form.reset();contexts.delete(id);await loadContext(id,true);const page=form.closest<HTMLElement>('[data-promotion-submission-page]');if(page){delete page.dataset.signature;page.innerHTML=pageMarkup(current()!,contexts.get(id)||{});syncMode(page)}window.dispatchEvent(new CustomEvent('litlab:contributor-workspace-updated'));schedule(40)}catch(err){if(!saved){await cleanup(uploaded);state(form,err instanceof Error?err.message:'The evidence could not be submitted. Please retry.','error')}else{state(form,'Evidence saved. Refresh to view your updated history.','success');window.dispatchEvent(new CustomEvent('litlab:contributor-workspace-updated'))}}finally{delete form.dataset.promotionSaving;if(button?.isConnected){button.disabled=false;button.textContent='Submit evidence'}}}

async function openFile(path:string,name:string){try{const r=await fetch(`${U}/storage/v1/object/sign/${BUCKET}/${encodePath(path)}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:K,Authorization:`Bearer ${tok()}`},body:JSON.stringify({expiresIn:300})});if(!r.ok)throw new Error(await message(r));const j=await r.json() as {signedURL?:string;signedUrl?:string};const signed=j.signedURL||j.signedUrl;if(!signed)throw new Error('Secure attachment link was not created.');const url=`${U}/storage/v1${signed}${signed.includes('?')?'&':'?'}download=${encodeURIComponent(name||'promotion-evidence')}`;window.open(url,'_blank','noopener,noreferrer')}catch(err){window.alert(err instanceof Error?err.message:'This attachment could not be opened right now.')}}

function richEvidence(ctx:Row,container:HTMLElement){const rows:Array<Row>=Array.isArray(ctx.evidence)?ctx.evidence:[];const articles=container.querySelectorAll<HTMLElement>('.ll-promotion-evidence-list > article');articles.forEach((article,i)=>{const x=rows[i];if(!x||article.dataset.promotionRich==='true')return;article.dataset.promotionRich='true';const meta=document.createElement('div');meta.className='ll-promo-review-meta';meta.innerHTML=`${x.promotion_channel?`<span>${esc(x.promotion_channel)}</span>`:''}${x.promotion_medium?`<span>${esc(x.promotion_medium)}</span>`:''}${x.activity_date?`<span>${esc(fmt(x.activity_date))}</span>`:''}${x.audience?`<span>Audience: ${esc(x.audience)}</span>`:''}`;if(meta.childElementCount)article.appendChild(meta);if(x.results){const result=document.createElement('p');result.className='ll-promo-review-result';result.innerHTML=`<strong>Results / response:</strong> ${esc(x.results)}`;article.appendChild(result)}if(Array.isArray(x.files)&&x.files.length){const files=document.createElement('div');files.className='ll-promo-review-files';files.innerHTML=x.files.map((f:Row)=>`<button type="button" data-promotion-open-file="${esc(f.storage_path)}" data-promotion-file-name="${esc(f.original_name)}">📎 ${esc(f.original_name)}</button>`).join('');article.appendChild(files)}})}
async function enhanceSupervisor(){if(route()!=='contribute')return;for(const card of Array.from(document.querySelectorAll<HTMLElement>('[data-promotion-application-id]'))){const id=card.dataset.promotionApplicationId||'';if(!id)continue;try{await loadContext(id);const ctx=contexts.get(id);const panel=card.querySelector<HTMLElement>('[data-promotion-supervisor-panel]');if(ctx&&panel)richEvidence(ctx,panel)}catch{}}}
async function enhanceAdmin(){if(route()!=='admin-contributors'||!adminAppId)return;try{await loadContext(adminAppId,true);const ctx=contexts.get(adminAppId);const modal=document.getElementById('ll-admin-contributor-workspace');if(ctx&&modal?.classList.contains('ll-admin-promotion-mode'))richEvidence(ctx,modal)}catch{}}

function schedule(delay=80){clearTimeout(timer);timer=window.setTimeout(()=>{void mountStudent();void enhanceSupervisor();if(adminAppId)void enhanceAdmin()},delay)}

document.addEventListener('submit',event=>{const form=event.target instanceof HTMLFormElement?event.target:null;const id=form?.dataset.promotionSubmissionForm||'';if(!form||!id)return;event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();void submit(form,id)},true);
document.addEventListener('change',event=>{const t=event.target;if(t instanceof HTMLInputElement&&t.name==='mode'){syncMode(t.closest('form')||document);return}if(t instanceof HTMLInputElement&&t.name==='files')showFiles(t)},true);
document.addEventListener('click',event=>{const t=event.target instanceof Element?event.target:null;if(!t)return;const file=t.closest<HTMLButtonElement>('[data-promotion-open-file]');if(file){event.preventDefault();void openFile(file.dataset.promotionOpenFile||'',file.dataset.promotionFileName||'promotion-evidence');return}const jump=t.closest<HTMLButtonElement>('[data-promotion-submission-jump]');if(jump){const page=document.getElementById('ll-promotion-submission');if(page){event.preventDefault();event.stopImmediatePropagation();page.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});window.setTimeout(()=>page.querySelector<HTMLElement>('input,select,textarea,button')?.focus({preventScroll:true}),300)}}},true);
document.addEventListener('dragover',event=>{const zone=(event.target instanceof Element?event.target:null)?.closest<HTMLElement>('[data-promotion-drop]');if(zone){event.preventDefault();zone.classList.add('is-dragging')}},true);
document.addEventListener('dragleave',event=>{const zone=(event.target instanceof Element?event.target:null)?.closest<HTMLElement>('[data-promotion-drop]');zone?.classList.remove('is-dragging')},true);
document.addEventListener('drop',event=>{const zone=(event.target instanceof Element?event.target:null)?.closest<HTMLElement>('[data-promotion-drop]');if(!zone)return;event.preventDefault();zone.classList.remove('is-dragging');const input=zone.querySelector<HTMLInputElement>('input[type="file"]');if(!input||!event.dataTransfer?.files?.length)return;const transfer=new DataTransfer();Array.from(event.dataTransfer.files).slice(0,MAX_FILES).forEach(f=>transfer.items.add(f));input.files=transfer.files;showFiles(input)},true);
window.addEventListener('litlab:contributor-workspace-data',event=>{const d=(event as CustomEvent<Row>).detail||{};if(Array.isArray(d.workspaces))workspaces=d.workspaces;if(Array.isArray(d.assignments))assignments=d.assignments;if(typeof d.selectedId==='string')selectedId=d.selectedId;schedule(30)});
window.addEventListener('litlab:contributor-guide-rendered',()=>schedule(0));
window.addEventListener('litlab:contributor-workspace-updated',()=>{const a=current();if(a)contexts.delete(a.id);schedule(120)});
window.addEventListener('litlab:admin-contributor-workspace-opened',event=>{adminAppId=String((event as CustomEvent<Row>).detail?.applicationId||'');schedule(120)});
window.addEventListener('litlab:admin-contributor-workspace-updated',()=>schedule(120));
window.addEventListener('hashchange',()=>{if(route()!=='admin-contributors')adminAppId='';schedule(80)});
window.addEventListener('focus',()=>schedule(80));
const observer=new MutationObserver(records=>{if(records.some(r=>!(r.target instanceof Element&&r.target.closest('[data-promotion-submission-page]'))))schedule(180)});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class']});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>schedule(0),{once:true});else schedule(0);

export {};
