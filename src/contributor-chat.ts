import {teacherAccess} from './contributor-teacher-access';
import {showStudentWorkspaceTab} from './contributor-student-workspace';
import {contributionsForSubject} from './contributor-subject';
import './contributor-chat.css';

const SUPABASE_URL='https://qdqseajcukfdbfikjptu.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_FNjxRB0rtl5TwnC8NtCDGg_RHEpSZLN';
const SESSION_KEY='litlabSupabaseSession';
const REQUEST_TIMEOUT_MS=12_000;
const CHAT_POLL_MS=3_500;
const CHAT_RETRY_MS=7_500;
const HUB_POLL_MS=20_000;

type StoredSession={access_token?:string};
type ChatMode='user'|'admin';
type Message={id:string;sender_role:'contributor'|'admin';body:string;created_at:string};
type Application={id:string;source_page?:string|null;topics:string;contribution_type:string;status:'new'|'reviewing'|'accepted'|'declined'|'completed';created_at:string};
type UnreadChatMessage={message_id:string;application_id:string};
type ActiveChat={applicationId:string;mode:ChatMode;title:string};

let activeChat:ActiveChat|null=null;
let chatPollTimer=0;
let chatLoadAbort:AbortController|null=null;
let chatLoadSequence=0;
const sendingChatKeys=new Set<string>();
let chatOpener:HTMLElement|null=null;
let chatAccount='';
function accountKey(){const value=token();if(!value)return '';try{const payload=value.split('.')[1];const normalized=payload.replace(/-/g,'+').replace(/_/g,'/');return String(JSON.parse(atob(normalized)).sub||value)}catch{return value}}
let unreadIds=new Set<string>();
let lastSignature:string|null=null;

let hubLoading=false;
let hubLoadedAt=0;
let hubApps:Application[]=[];
let hubUnreadCount=0;
let hubRenderKey='';
let hubMountTimer=0;
let hubMountAttempts=0;
let hubPollTimer=0;
let developerAccess:boolean|null=null;

function token(){
  try{return (JSON.parse(localStorage.getItem(SESSION_KEY)||'null') as StoredSession|null)?.access_token||''}catch{return ''}
}
function route(){return location.hash.replace(/^#/,'').split('#')[0].split('?')[0]||'home'}
function esc(value:unknown){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]||ch))}
function label(value:string){return value.replace(/[-_]/g,' ').replace(/\b\w/g,ch=>ch.toUpperCase())}
function statusLabel(status:Application['status']){return ({new:'Pending',reviewing:'Needs review',accepted:'Approved',declined:'Not approved',completed:'Completed'} as const)[status]}
function fmtTime(value:string){const d=new Date(value);return Number.isNaN(d.getTime())?'':d.toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}
function chatKey(chat:ActiveChat){return `${chat.mode}:${chat.applicationId}`}
function sameChat(a:ActiveChat|null,b:ActiveChat){return Boolean(a&&chatKey(a)===chatKey(b))}
function isAbort(error:unknown){return error instanceof DOMException&&error.name==='AbortError'}

function authHeaders(){
  const access=token();
  return {'Content-Type':'application/json',Accept:'application/json',apikey:SUPABASE_PUBLISHABLE_KEY,...(access?{Authorization:`Bearer ${access}`}:{})};
}

async function rpc<T>(name:string,body:Record<string,unknown>={},externalSignal?:AbortSignal):Promise<T>{
  if(!navigator.onLine)throw new Error('offline');
  const controller=new AbortController();
  const abortFromExternal=()=>controller.abort();
  if(externalSignal){
    if(externalSignal.aborted)controller.abort();
    else externalSignal.addEventListener('abort',abortFromExternal,{once:true});
  }
  const timeout=window.setTimeout(()=>controller.abort(),REQUEST_TIMEOUT_MS);
  try{
    const response=await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`,{
      method:'POST',headers:authHeaders(),body:JSON.stringify(body),signal:controller.signal
    });
    if(!response.ok)throw Object.assign(new Error(`Request failed (${response.status})`),{status:response.status});
    const text=await response.text();
    return (text?JSON.parse(text):null) as T;
  }finally{
    window.clearTimeout(timeout);
    externalSignal?.removeEventListener('abort',abortFromExternal);
  }
}

function clearChatPoll(){window.clearTimeout(chatPollTimer);chatPollTimer=0}
function clearHubPoll(){window.clearTimeout(hubPollTimer);hubPollTimer=0}
function clearMountRetry(){window.clearTimeout(hubMountTimer);hubMountTimer=0}
function cancelChatLoad(){chatLoadSequence+=1;chatLoadAbort?.abort();chatLoadAbort=null}

function closeChat(){
  activeChat=null;
  chatAccount='';
  const opener=chatOpener;chatOpener=null;
  if(opener?.isConnected)opener.focus({preventScroll:true});
  lastSignature=null;
  clearChatPoll();
  cancelChatLoad();
  const modal=document.getElementById('ll-contributor-chat-modal');
  if(!modal)return;
  modal.classList.add('is-closing');
  window.setTimeout(()=>modal.remove(),220);
}

function chatShell(chat:ActiveChat){
  document.getElementById('ll-contributor-chat-modal')?.remove();
  const overlay=document.createElement('div');
  overlay.id='ll-contributor-chat-modal';
  overlay.className='ll-contributor-chat-overlay';
  overlay.innerHTML=`<section class="ll-contributor-chat" role="dialog" aria-modal="true" aria-label="Contributor live chat">
    <header class="ll-contributor-chat-head">
      <div class="ll-contributor-chat-brand"><span>IB</span><div><small>${chat.mode==='admin'?'CONTRIBUTOR CHAT':'IBDPLABS MESSAGES'}</small><h2>${esc(chat.title)}</h2></div></div>
      <div class="ll-contributor-chat-head-actions"><span class="ll-chat-live" data-chat-live><i></i><span>Live</span></span><button type="button" data-chat-close aria-label="Close chat">×</button></div>
    </header>
    <p class="ll-contributor-chat-private">${chat.mode==='admin'?'Private thread with this contributor.':'Private thread between you and the IBDPLabs team.'} Messages refresh automatically and stay attached to this contribution.</p>
    <div class="ll-contributor-chat-messages" data-chat-messages><div class="ll-chat-loading"><span></span>Loading conversation…</div></div>
    <form class="ll-contributor-chat-compose" data-chat-form>
      <textarea name="message" maxlength="4000" rows="3" disabled placeholder="Write a message…" aria-label="Chat message"></textarea>
      <div><small>Ctrl/⌘ + Enter to send</small><button type="submit" disabled>Send message</button></div>
    </form>
    <p class="ll-contributor-chat-error" data-chat-error role="status" aria-live="polite"></p>
  </section>`;
  document.body.appendChild(overlay);
  updateConnectionState();
  requestAnimationFrame(()=>overlay.classList.add('is-open'));

  overlay.addEventListener('click',event=>{if(event.target===overlay)closeChat()});
  overlay.querySelector<HTMLButtonElement>('[data-chat-close]')?.addEventListener('click',closeChat);
  const form=overlay.querySelector<HTMLFormElement>('[data-chat-form]');
  form?.addEventListener('submit',event=>{event.preventDefault();void sendMessage()});
  const textarea=form?.querySelector<HTMLTextAreaElement>('textarea');
  textarea?.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){
      event.preventDefault();
      void sendMessage();
    }
  });
  overlay.querySelector<HTMLButtonElement>('[data-chat-close]')?.focus();
}

function updateConnectionState(){
  const live=document.querySelector<HTMLElement>('#ll-contributor-chat-modal [data-chat-live]');
  if(!live)return;
  live.classList.toggle('is-offline',!navigator.onLine);
  const text=live.querySelector('span');
  if(text)text.textContent=navigator.onLine?'Live':'Offline';
}

function renderMessages(messages:Message[],chat:ActiveChat){
  if(!sameChat(activeChat,chat))return;
  const container=document.querySelector<HTMLElement>('#ll-contributor-chat-modal [data-chat-messages]');
  if(!container)return;
  const signature=messages.map(message=>`${message.id}:${message.created_at}:${message.body}`).join('|');
  if(signature===lastSignature)return;
  const wasNearBottom=container.scrollHeight-container.scrollTop-container.clientHeight<90||!lastSignature;
  lastSignature=signature;
  const myRole=chat.mode==='admin'?'admin':'contributor';
  container.innerHTML=messages.length?messages.map(message=>{
    const mine=message.sender_role===myRole;
    return `<article class="ll-chat-bubble ${mine?'mine':'theirs'}"><span>${esc(mine?'You':message.sender_role==='admin'?'IBDPLabs team':'Contributor')}</span><p>${esc(message.body)}</p><time>${esc(fmtTime(message.created_at))}</time></article>`;
  }).join(''):`<div class="ll-chat-empty"><span>✦</span><h3>No messages yet.</h3><p>Start the conversation here. Replies will appear automatically while this chat is open.</p></div>`;
  if(wasNearBottom)requestAnimationFrame(()=>{if(container.isConnected)container.scrollTop=container.scrollHeight});
}

function scheduleChatPoll(delay=CHAT_POLL_MS){
  clearChatPoll();
  const chat=activeChat;
  if(!chat)return;
  chatPollTimer=window.setTimeout(async()=>{
    let nextDelay=CHAT_POLL_MS;
    if(activeChat&&sameChat(activeChat,chat)&&!document.hidden&&navigator.onLine){
      const ok=await loadMessages();
      if(!ok)nextDelay=CHAT_RETRY_MS;
    }
    if(activeChat&&sameChat(activeChat,chat))scheduleChatPoll(nextDelay);
  },delay);
}

async function loadMessages(force=false){
  const chat=activeChat;
  if(!chat)return false;
  if(!token()||accountKey()!==chatAccount){closeChat();return false;}

  if(force)cancelChatLoad();
  else if(chatLoadAbort)return true;

  const sequence=++chatLoadSequence;
  const controller=new AbortController();
  chatLoadAbort=controller;
  const error=document.querySelector<HTMLElement>('#ll-contributor-chat-modal [data-chat-error]');
  if(force&&error&&error.dataset.sendFailed!=='true')error.textContent='';

  try{
    const name=chat.mode==='admin'?'admin_get_litlab_contributor_messages':'get_my_litlab_contributor_messages';
    const rows=await rpc<Message[]>(name,{p_application_id:chat.applicationId},controller.signal);
    if(sequence!==chatLoadSequence||!sameChat(activeChat,chat)||accountKey()!==chatAccount)return true;
    renderMessages(Array.isArray(rows)?rows:[],chat);
    if(error?.isConnected&&error.dataset.sendFailed!=='true')error.textContent='';
    const compose=document.querySelector<HTMLFormElement>('#ll-contributor-chat-modal [data-chat-form]');if(compose){compose.querySelector<HTMLTextAreaElement>('textarea')!.disabled=false;const send=compose.querySelector<HTMLButtonElement>('button[type=submit]');if(send&&!sendingChatKeys.has(chatKey(chat)))send.disabled=false;}
    if(chat.mode==='user'){unreadIds.delete(chat.applicationId);window.dispatchEvent(new CustomEvent('caslab:chat-unread',{detail:{ids:[...unreadIds]}}));}
    return true;
  }catch(err){
    if(isAbort(err)||sequence!==chatLoadSequence||!sameChat(activeChat,chat))return true;
    console.error(err);
    const code=(err as {status?:number})?.status;
    if(code===401||code===403){const compose=document.querySelector<HTMLFormElement>('#ll-contributor-chat-modal [data-chat-form]');if(compose){compose.querySelectorAll<HTMLTextAreaElement|HTMLButtonElement>('textarea,button').forEach(el=>el.disabled=true)}const messages=document.querySelector('[data-chat-messages]');if(messages)messages.textContent='Conversation unavailable.';lastSignature=null;if(error?.isConnected)error.textContent='You do not have access to this conversation, or your sign-in expired.';return false;}
    if(error?.isConnected&&error.dataset.sendFailed!=='true')error.textContent=navigator.onLine?'Could not refresh this chat. It will retry automatically.':'You are offline. Messages will refresh automatically when your connection returns.';
    return false;
  }finally{
    if(sequence===chatLoadSequence)chatLoadAbort=null;
  }
}

async function sendMessage(){
  const chat=activeChat;
  if(!chat)return;
  const key=chatKey(chat);
  if(sendingChatKeys.has(key))return;
  if(!token()||accountKey()!==chatAccount){closeChat();return;}

  const form=document.querySelector<HTMLFormElement>('#ll-contributor-chat-modal [data-chat-form]');
  const textarea=form?.querySelector<HTMLTextAreaElement>('textarea');
  const button=form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  const error=document.querySelector<HTMLElement>('#ll-contributor-chat-modal [data-chat-error]');
  const body=textarea?.value.trim()||'';
  if(!textarea||textarea.disabled)return;
  if(!body){textarea.focus();return}
  if(!navigator.onLine){if(error)error.textContent='You are offline. Reconnect before sending.';return}

  sendingChatKeys.add(key);
  if(button){button.disabled=true;button.textContent='Sending…'}
  if(error){error.textContent='';delete error.dataset.sendFailed;}
  try{
    const name=chat.mode==='admin'?'admin_send_litlab_contributor_message':'send_my_litlab_contributor_message';
    await rpc<Message>(name,{p_application_id:chat.applicationId,p_body:body});
    if(activeChat!==chat||accountKey()!==chatAccount)return;
    if(textarea&&textarea.value.trim()===body)textarea.value='';
    lastSignature=null;
    await loadMessages(true);
    textarea?.focus();
    scheduleChatPoll();
  }catch(err){
    console.error(err);
    if(error?.isConnected&&activeChat===chat){error.dataset.sendFailed='true';error.textContent=navigator.onLine?'Message could not be sent. Your draft is still here. Please try again.':'You are offline. Reconnect before sending.';}
  }finally{
    sendingChatKeys.delete(key);
    if(button?.isConnected&&activeChat===chat){button.disabled=false;button.textContent='Send message'}
  }
}

function scrollToApplication(){
  document.querySelector<HTMLElement>('#contribute-apply')?.scrollIntoView({behavior:'smooth',block:'start'});
}

function openChat(applicationId:string,mode:ChatMode,title:string){
  if(!token())return;
  // Application access is enforced by the authenticated RPC. Do not block a valid
  // workspace button because the separate conversation list has not loaded yet.
  if(!applicationId)return;
  if(activeChat&&sameChat(activeChat,{applicationId,mode,title})&&document.getElementById('ll-contributor-chat-modal'))return;
  chatOpener=document.activeElement instanceof HTMLElement?document.activeElement:null;
  chatAccount=accountKey();
  clearChatPoll();
  cancelChatLoad();
  activeChat={applicationId,mode,title:title||'Contributor conversation'};
  lastSignature=null;
  chatShell(activeChat);
  void loadMessages(true).finally(()=>{
    scheduleChatPoll();
    if(mode==='user')window.setTimeout(()=>void loadUserHub(true,true),120);
  });
}

function userHubRoot(){return document.querySelector<HTMLElement>('[data-contributor-chat-hub]')}
function shortcutRoot(){return document.querySelector<HTMLButtonElement>('[data-contributor-shortcut]')}
function removeUserUi(){
  userHubRoot()?.remove();
  shortcutRoot()?.remove();
  hubRenderKey='';
  hubApps=[];
  hubUnreadCount=0;
}

async function resolveDeveloperAccess(){
  if(!token()){developerAccess=null;return null}
  if(developerAccess!==null)return developerAccess;
  try{
    developerAccess=Boolean(await rpc<boolean>('is_litlab_admin'));
    return developerAccess;
  }catch(error){
    console.debug('Contributor account type could not be verified',error);
    return null;
  }
}

function mountShortcut(){
  if(route()!=='contribute'||!token()||developerAccess!==false)return null;
  const topbar=document.querySelector<HTMLElement>('.ll-contrib-topbar');
  if(!topbar)return null;
  let button=shortcutRoot();
  if(button)return button;
  button=document.createElement('button');
  button.type='button';
  button.className='ll-contrib-shortcut';
  button.dataset.contributorShortcut='true';
  button.addEventListener('click',()=>{
    if(showStudentWorkspaceTab('work',true))return;
    const workspace=document.querySelector<HTMLElement>('#ll-contributor-root[data-contributor-account-role="teacher"] [data-contributor-workspace]');
    if(workspace){workspace.scrollIntoView({behavior:'instant',block:'start'});return}
    const target=hubApps.length?(userHubRoot()||document.querySelector<HTMLElement>('[data-my-contributions]')):document.querySelector<HTMLElement>('#contribute-apply');
    target?.scrollIntoView({behavior:'smooth',block:'start'});
  });
  const back=topbar.querySelector('.ll-contrib-back');
  if(back)topbar.insertBefore(button,back);else topbar.appendChild(button);
  return button;
}

function latestApplication(){
  return hubApps.slice().sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))[0]||null;
}

function renderShortcut(){
  const button=mountShortcut();
  if(!button)return;
  const latest=latestApplication();
  const hasApplication=Boolean(latest);
  const hasUnread=hubUnreadCount>0;
  const teacher=document.getElementById('ll-contributor-root')?.dataset.contributorAccountRole==='teacher';
  const access=teacherAccess();
  const subtitle=teacher?({loading:'Loading',required:'Setup required',approved:'Approved',pending:'Pending approval',closed:'Request closed',unavailable:'Access unavailable'}[access]):!latest?'Apply first to unlock live chat':`${statusLabel(latest.status)}${hasUnread?` • ${hubUnreadCount} unread`:''}`;
  button.classList.toggle('has-unread',hasUnread);
  button.classList.toggle('is-locked',!hasApplication);
  const label=teacher?'Teacher workspace':hasApplication&&document.getElementById('ll-contributor-root')?.dataset.contributorAccountRole==='student'?'My workspace':'My contributions';
  button.setAttribute('aria-label',hasUnread?`${label}, ${hubUnreadCount} unread message${hubUnreadCount===1?'':'s'}`:label);
  button.innerHTML=`<span class="ll-contrib-shortcut-icon">${hasUnread?'●':hasApplication?'✦':'🔒'}</span><span class="ll-contrib-shortcut-copy"><b>${label}</b><small>${esc(subtitle)}</small></span>${hasUnread?`<span class="ll-contrib-shortcut-badge">${hubUnreadCount}</span>`:''}`;
}

function mountUserHub(){
  if(route()!=='contribute'||developerAccess===true)return null;
  let hub=userHubRoot();
  if(hub)return hub;
  const page=document.querySelector<HTMLElement>('.ll-contrib-page');
  const history=document.querySelector<HTMLElement>('[data-my-contributions]');
  const apply=page?.querySelector<HTMLElement>('#contribute-apply');
  if(!page||!apply)return null;
  hub=document.createElement('section');
  hub.className='ll-contrib-section ll-contributor-chat-hub';
  hub.dataset.contributorChatHub='true';
  if(history?.nextSibling)history.parentElement?.insertBefore(hub,history.nextSibling);
  else apply.before(hub);
  return hub;
}

function setHubMarkup(key:string,markup:string){
  const hub=mountUserHub();
  if(!hub)return;
  if(hubRenderKey===key&&hub.dataset.renderKey===key)return;
  hubRenderKey=key;
  hub.dataset.renderKey=key;
  hub.innerHTML=markup;
}

function renderUserHub(){
  if(developerAccess===true){removeUserUi();return}
  if(!token()){
    shortcutRoot()?.remove();
    setHubMarkup('signed-out','<div class="ll-contrib-section-head"><span>Private messages</span><h2>Messages with IBDPLabs</h2><p>Sign in and submit a contributor application before live chat becomes available.</p></div><div class="ll-chat-hub-empty ll-chat-hub-locked"><span>🔒</span><div><b>Live chat is locked.</b><p>You need a signed-in ibdplabs account and at least one submitted contributor application before you can message the IBDPLabs team here.</p></div></div>');
    return;
  }
  const signature=hubApps.map(app=>`${app.id}:${app.status}:${app.topics}:${app.contribution_type}`).join('|');
  renderShortcut();
  setHubMarkup(`apps:${signature}:unread:${hubUnreadCount}`,`<div class="ll-contrib-section-head"><span>Private messages</span><h2>Messages with IBDPLabs</h2><p>${hubApps.length?'Ask questions, receive feedback and discuss revisions with the IBDPLabs team. Chats refresh automatically.':'Live chat unlocks only after you submit your first contributor application.'}</p></div>
    ${hubApps.length?`<div class="ll-chat-thread-list">${hubApps.map(app=>`<button type="button" class="ll-chat-thread" data-chat-open data-chat-mode="user" data-application-id="${esc(app.id)}" data-chat-title="${esc(app.topics||'Contributor conversation')}"><div><span>${esc(label(app.contribution_type))}</span><b>${esc(app.topics||'Untitled contribution')}</b><small>${esc(statusLabel(app.status))}</small></div><i>Message the IBDPLabs team →</i></button>`).join('')}</div>`:`<div class="ll-chat-hub-empty ll-chat-hub-locked"><span>🔒</span><div><b>Submit an application to unlock live chat.</b><p>Once your first application is submitted, this private chat becomes available for questions, review feedback, revision requests, approval details and next steps.</p><button type="button" data-chat-locked-apply>Go to application form</button></div></div>`}`);
}

function scheduleHubMountRetry(force:boolean){
  if(route()!=='contribute'||hubMountAttempts>=20)return;
  clearMountRetry();
  hubMountAttempts+=1;
  hubMountTimer=window.setTimeout(()=>void loadUserHub(force,true),120);
}

function scheduleHubPoll(delay=HUB_POLL_MS){
  clearHubPoll();
  if(route()!=='contribute')return;
  hubPollTimer=window.setTimeout(async()=>{
    if(route()==='contribute'&&!document.hidden&&navigator.onLine)await loadUserHub(true,true);
    if(route()==='contribute')scheduleHubPoll();
  },delay);
}

async function loadUserHub(force=false,quiet=false){
  if(route()!=='contribute')return;
  const page=document.querySelector<HTMLElement>('.ll-contrib-page');
  if(!page){scheduleHubMountRetry(force);return}
  if(!token()){
    developerAccess=null;
    hubApps=[];hubUnreadCount=0;hubLoadedAt=0;
    renderUserHub();
    return;
  }
  if(hubLoading)return;
  if(!force&&hubLoadedAt&&Date.now()-hubLoadedAt<12_000){renderUserHub();return}
  hubLoading=true;
  try{
    const isDeveloper=await resolveDeveloperAccess();
    if(isDeveloper===true){removeUserUi();hubLoadedAt=Date.now();return}
    if(isDeveloper===null){
      if(!quiet)setHubMarkup('verify-error','<div class="ll-contrib-section-head"><span>Private messages</span><h2>Messages with IBDPLabs</h2></div><div class="ll-chat-hub-empty">We could not verify your contributor account right now. This section will retry automatically.</div>');
      return;
    }
    if(!mountUserHub()){scheduleHubMountRetry(force);return}
    hubMountAttempts=0;
    clearMountRetry();
    if(!quiet&&!hubLoadedAt)setHubMarkup('loading','<div class="ll-contrib-section-head"><span>Private messages</span><h2>Messages with IBDPLabs</h2></div><div class="ll-chat-hub-empty">Loading your contributor area…</div>');
    const [rows,unread]=await Promise.all([
      rpc<Application[]>('get_my_litlab_contributor_applications'),
      rpc<UnreadChatMessage[]>('get_my_litlab_contributor_unread_messages')
    ]);
    if(route()!=='contribute')return;
    hubApps=contributionsForSubject(Array.isArray(rows)?rows:[]);
    const ids=new Set(hubApps.map(app=>app.id));
    const relevant=Array.isArray(unread)?unread.filter(message=>ids.has(message.application_id)):[];
    hubUnreadCount=relevant.length;unreadIds=new Set(relevant.map(message=>message.application_id));window.dispatchEvent(new CustomEvent('caslab:chat-unread',{detail:{ids:[...unreadIds]}}));
    hubLoadedAt=Date.now();
    renderUserHub();
  }catch(err){
    console.error(err);
    if(!quiet||!hubLoadedAt)setHubMarkup('error',`<div class="ll-contrib-section-head"><span>Private messages</span><h2>Messages with IBDPLabs</h2></div><div class="ll-chat-hub-empty">${navigator.onLine?'Contributor chat could not load right now. It will retry automatically.':'You are offline. Contributor chat will reconnect automatically.'}</div>`);
    renderShortcut();
  }finally{
    hubLoading=false;
  }
}

function scheduleRouteWork(){
  clearMountRetry();
  clearHubPoll();
  hubMountAttempts=0;
  if(route()==='contribute'){
    hubLoadedAt=0;
    hubRenderKey='';
    window.setTimeout(()=>void loadUserHub(true),60);
    scheduleHubPoll();
  }else{
    shortcutRoot()?.remove();
  }
}

document.addEventListener('click',event=>{
  const apply=event.target instanceof Element?event.target.closest<HTMLElement>('[data-chat-locked-apply]'):null;
  if(apply){event.preventDefault();scrollToApplication();return}
  const target=event.target instanceof Element?event.target.closest<HTMLElement>('[data-chat-open]'):null;
  if(!target)return;
  event.preventDefault();
  event.stopPropagation();
  const applicationId=target.dataset.applicationId||'';
  const mode=(target.dataset.chatMode==='admin'?'admin':'user') as ChatMode;
  if(applicationId)openChat(applicationId,mode,target.dataset.chatTitle||'Contributor conversation');
},true);

let lastRouteHash=location.hash;
window.addEventListener('hashchange',()=>{if(lastRouteHash!==location.hash){lastRouteHash=location.hash;closeChat();hubApps=[];unreadIds.clear();}scheduleRouteWork()});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&activeChat){event.preventDefault();closeChat();}});
window.addEventListener('caslab:open-messages',()=>{const button=document.querySelector<HTMLButtonElement>('[data-contributor-compact-chat][data-chat-open]');if(button?.dataset.applicationId)openChat(button.dataset.applicationId,'user',button.dataset.chatTitle||'Contribution messages');});
window.addEventListener('focus',()=>{
  if(activeChat){void loadMessages(true).finally(()=>scheduleChatPoll())}
  if(route()==='contribute'){void loadUserHub(true,true);scheduleHubPoll()}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearChatPoll();clearHubPoll();return}
  if(activeChat){void loadMessages(true).finally(()=>scheduleChatPoll())}
  if(route()==='contribute'){void loadUserHub(true,true);scheduleHubPoll()}
});
window.addEventListener('online',()=>{
  updateConnectionState();
  if(activeChat){void loadMessages(true).finally(()=>scheduleChatPoll(500))}
  if(route()==='contribute'){void loadUserHub(true,true);scheduleHubPoll()}
});
window.addEventListener('offline',()=>{
  updateConnectionState();
  clearChatPoll();
  clearHubPoll();
});
window.addEventListener('litlab:contributor-submitted',()=>{
  hubLoadedAt=0;hubRenderKey='';
  setTimeout(()=>void loadUserHub(true),300);
});
window.addEventListener('storage',event=>{
  if(event.key!==SESSION_KEY)return;
  closeChat();
  developerAccess=null;
  hubApps=[];hubUnreadCount=0;hubLoadedAt=0;hubRenderKey='';
  removeUserUi();
  scheduleRouteWork();
});

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scheduleRouteWork,{once:true});else scheduleRouteWork();
