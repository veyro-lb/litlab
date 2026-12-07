import './contributor-docx-upload.css';
import {encodeStoragePath,normalizeDocxFileName} from './contributor-file-names';

const SUPABASE_URL='https://qdqseajcukfdbfikjptu.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_FNjxRB0rtl5TwnC8NtCDGg_RHEpSZLN';
const SESSION_KEY='litlabSupabaseSession';
const DOCX_MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MAX_DOCX_BYTES=15*1024*1024;
const REQUEST_TIMEOUT_MS=30_000;

type StoredSession={access_token?:string};
type RpcErrorBody={message?:string;error?:string;error_description?:string;hint?:string;details?:string};

let uploading=false;
let activePortal:HTMLElement|null=null;

function token(){try{return (JSON.parse(localStorage.getItem(SESSION_KEY)||'null') as StoredSession|null)?.access_token||''}catch{return ''}}
function userId(){
  try{
    const part=token().split('.')[1];if(!part)return '';
    const normalized=part.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(part.length/4)*4,'=');
    return String(JSON.parse(atob(normalized))?.sub||'');
  }catch{return ''}
}
function randomId(){
  if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
  const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
function stateFor(form:HTMLFormElement){return form.querySelector<HTMLElement>('[data-upload-state]')}
function setState(form:HTMLFormElement,text:string,kind:''|'error'|'success'=''){
  const state=stateFor(form);if(!state)return;state.textContent=text;if(kind)state.dataset.state=kind;else delete state.dataset.state;
}
async function responseMessage(response:Response){
  const fallback=`Request failed (${response.status})`;
  try{
    const text=await response.text();if(!text)return fallback;
    try{const body=JSON.parse(text) as RpcErrorBody;return body.message||body.error_description||body.error||body.details||body.hint||fallback}catch{return text.slice(0,240)||fallback}
  }catch{return fallback}
}
async function rpc<T>(name:string,body:Record<string,unknown>):Promise<T>{
  const auth=token();if(!auth)throw new Error('Your ibdplabs sign-in has expired. Sign in again, then retry the upload.');
  const controller=new AbortController();const timeout=window.setTimeout(()=>controller.abort(),REQUEST_TIMEOUT_MS);
  try{
    const response=await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${auth}`},body:JSON.stringify(body),signal:controller.signal});
    if(!response.ok)throw new Error(await responseMessage(response));
    const text=await response.text();return (text?JSON.parse(text):null) as T;
  }catch(error){if(error instanceof DOMException&&error.name==='AbortError')throw new Error('IBDPLabs took too long to respond. Your file was not submitted; please retry.');throw error}
  finally{window.clearTimeout(timeout)}
}
async function looksLikeDocx(file:File){
  if(!file.name.toLowerCase().endsWith('.docx'))return false;
  try{const bytes=new Uint8Array(await file.slice(0,4).arrayBuffer());return bytes.length>=2&&bytes[0]===0x50&&bytes[1]===0x4b}catch{return false}
}

function endPortal(){
  activePortal?.remove();activePortal=null;
  document.documentElement.removeAttribute('data-litlab-docx-upload-session');
}
function ensurePortal(form:HTMLFormElement){
  if(activePortal?.isConnected)return;
  const card=form.closest<HTMLElement>('.ll-workspace-docs');
  const workspace=document.querySelector<HTMLElement>('[data-contributor-workspace]');
  if(!card||!workspace)return;
  const portal=document.createElement('section');
  portal.className='ll-docx-upload-session';portal.dataset.docxUploadSession='true';
  portal.innerHTML='<div class="ll-docx-upload-session-bar"><div><span>WORD DOCUMENT UPLOAD</span><b>Confirm your document and submit it.</b></div><button type="button" data-docx-session-cancel>Cancel upload</button></div>';
  workspace.insertAdjacentElement('afterend',portal);portal.appendChild(card);activePortal=portal;
  document.documentElement.setAttribute('data-litlab-docx-upload-session','true');
  portal.querySelector('[data-docx-session-cancel]')?.addEventListener('click',()=>{if(uploading)return;form.reset();const title=form.querySelector('[data-cas-docx-drop] b');if(title)title.textContent='Choose a Word document';const hint=form.querySelector('[data-cas-docx-drop] small');if(hint)hint.textContent='Or drop your .docx here · Up to 15 MB';setState(form,'');const grid=workspace.querySelector<HTMLElement>('.ll-workspace-grid');if(grid&&!grid.querySelector('.ll-workspace-docs'))grid.appendChild(card);endPortal();window.dispatchEvent(new CustomEvent('litlab:contributor-workspace-updated'))});
  requestAnimationFrame(()=>portal.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));
}

async function cleanup(path:string){
  try{await fetch(`${SUPABASE_URL}/storage/v1/object/contributor-documents/${encodeStoragePath(path)}`,{method:'DELETE',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${token()}`}})}catch{}
}
function friendlyUploadFailure(status:number,message:string){
  const lower=message.toLowerCase();
  if(status===401)return 'Your ibdplabs sign-in expired. Sign in again and retry the Word document.';
  if(status===403||lower.includes('row-level security')||lower.includes('policy'))return 'IBDPLabs blocked this upload. Word submissions are available only for your own student contribution after it is Accepted or marked Needs review.';
  if(status===413)return 'This Word document is too large. The maximum size is 15 MB.';
  if(status>=500)return 'IBDPLabs file storage is temporarily unavailable. Your selected file is still available. Please retry.';
  return message||`Upload failed (${status}). Please retry.`;
}

async function submitDocx(form:HTMLFormElement,applicationId:string){
  if(uploading)return;
  const auth=token();const uid=userId();
  if(!auth||!uid){setState(form,'Your ibdplabs sign-in expired. Sign in again before uploading.','error');return}
  if(!navigator.onLine){setState(form,'You are offline. Reconnect before uploading the Word document.','error');return}
  if(!form.checkValidity()){
    const missingConfirmations=Array.from(form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][required]')).some(box=>!box.checked);
    setState(form,missingConfirmations?'Confirm your work is ready for review.':'Complete the required upload fields before submitting.','error');
    form.reportValidity();return;
  }
  const data=new FormData(form);const file=data.get('docx');
  if(!(file instanceof File)||!file.size){setState(form,'Choose a Microsoft Word .docx file first.','error');return}
  if(file.size>MAX_DOCX_BYTES){setState(form,'The Word document must be 15 MB or smaller.','error');return}
  if(!await looksLikeDocx(file)){setState(form,'That file is not a valid .docx Word document. Please save it as .docx and try again.','error');return}

  ensurePortal(form);
  const button=form.querySelector<HTMLButtonElement>('button[type="submit"]');const cancel=activePortal?.querySelector<HTMLButtonElement>('[data-docx-session-cancel]');
  const path=`${applicationId}/${uid}/${randomId()}.docx`;
  const originalName=normalizeDocxFileName(file.name);
  uploading=true;if(button){button.disabled=true;button.textContent='Uploading Word document…'}if(cancel)cancel.disabled=true;
  setState(form,`Uploading ${originalName} securely…`);
  try{
    const controller=new AbortController();const timeout=window.setTimeout(()=>controller.abort(),REQUEST_TIMEOUT_MS);
    let upload:Response;
    try{
      upload=await fetch(`${SUPABASE_URL}/storage/v1/object/contributor-documents/${encodeStoragePath(path)}`,{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${auth}`,'Content-Type':DOCX_MIME,'x-upsert':'false','Cache-Control':'no-store'},body:file,signal:controller.signal});
    }catch(error){if(error instanceof DOMException&&error.name==='AbortError')throw new Error('The file upload timed out. Please retry on a stable connection.');throw error}
    finally{window.clearTimeout(timeout)}
    if(!upload.ok){const message=await responseMessage(upload);throw new Error(friendlyUploadFailure(upload.status,message))}

    try{
      await rpc('register_my_litlab_contributor_document',{p_application_id:applicationId,p_storage_path:path,p_original_name:originalName,p_file_size:file.size,p_version_label:String(data.get('version')||'Draft'),p_note:String(data.get('note')||'').trim()||null});
    }catch(error){await cleanup(path);throw error}

    setState(form,`${originalName} submitted successfully. Check Feedback for the review decision.`,'success');
    form.reset();
    window.setTimeout(()=>{endPortal();window.dispatchEvent(new CustomEvent('litlab:contributor-workspace-updated'))},650);
  }catch(error){
    console.error('IBDPLabs DOCX upload failed',error);
    const message=error instanceof Error?error.message:'The Word document could not be uploaded. Please retry.';
    setState(form,message,'error');
  }finally{
    uploading=false;if(button?.isConnected){button.disabled=false;button.textContent='Submit for review'}if(cancel?.isConnected)cancel.disabled=false;
  }
}

document.addEventListener('change',event=>{
  const input=event.target instanceof HTMLInputElement?event.target:null;
  if(!input||input.type!=='file'||input.name!=='docx'||!input.files?.length)return;
  const form=input.closest<HTMLFormElement>('form[data-docx-upload]');if(!form)return;
  const file=input.files[0];const safeName=normalizeDocxFileName(file.name);
  const renamed=safeName!==file.name?` Saved filename: ${safeName}.`:'';
  const drop=input.closest<HTMLElement>('[data-cas-docx-drop]');const title=drop?.querySelector('b');if(title)title.textContent=file.name;const hint=drop?.querySelector('small');if(hint)hint.textContent=`${(file.size/1024/1024).toFixed(2)} MB · Choose again to replace`;
  ensurePortal(form);setState(form,`${file.name} selected.${renamed} Ready to submit.`);
},true);

document.addEventListener('dragover',event=>{const zone=event.target instanceof Element?event.target.closest<HTMLElement>('[data-cas-docx-drop]'):null;const input=zone?.querySelector<HTMLInputElement>('input[type=file]');if(zone&&input&&!input.disabled){event.preventDefault();zone.classList.add('is-dragging')}},true);
document.addEventListener('dragleave',event=>{if(event.target instanceof Element)event.target.closest('[data-cas-docx-drop]')?.classList.remove('is-dragging')},true);
document.addEventListener('drop',event=>{const zone=event.target instanceof Element?event.target.closest<HTMLElement>('[data-cas-docx-drop]'):null;if(!zone)return;event.preventDefault();zone.classList.remove('is-dragging');const input=zone.querySelector<HTMLInputElement>('input[type=file]');if(!input||input.disabled||uploading)return;const files=event.dataTransfer?.files;if(!files?.length)return;const form=input.form;if(files.length!==1||!files[0].name.toLowerCase().endsWith('.docx')||files[0].size>MAX_DOCX_BYTES){if(form)setState(form,'Choose one .docx document, no larger than 15 MB.','error');return}const transfer=new DataTransfer();transfer.items.add(files[0]);input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}))},true);

document.addEventListener('submit',event=>{
  const form=event.target instanceof HTMLFormElement?event.target:null;
  const applicationId=form?.dataset.docxUpload||'';
  if(!form||!applicationId)return;
  event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
  void submitDocx(form,applicationId);
},true);

window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#contribute'))endPortal()});
window.addEventListener('storage',event=>{if(event.key===SESSION_KEY&&!token())endPortal()});

export {};
