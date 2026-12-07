import './contributor-program.css';
import './contributor-subject.css';
import {activeContributionSubject, contributionLink, rememberContributionSubject} from './contributor-subject';

const SUPABASE_URL='https://qdqseajcukfdbfikjptu.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_FNjxRB0rtl5TwnC8NtCDGg_RHEpSZLN';
const SESSION_KEY='litlabSupabaseSession';
const SUBMIT_COOLDOWN_KEY='litlabContributorLastSentAt';
const COOLDOWN_MS=30_000;

type StoredSession={access_token?:string};
type ApplicantType='student'|'teacher';

const esc=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]||char));

function accessToken(){
  try{return (JSON.parse(localStorage.getItem(SESSION_KEY)||'null') as StoredSession|null)?.access_token||''}catch{return ''}
}

function headers(){
  const result:Record<string,string>={'Content-Type':'application/json',apikey:SUPABASE_PUBLISHABLE_KEY,Prefer:'return=minimal'};
  const token=accessToken();
  if(token)result.Authorization=`Bearer ${token}`;
  return result;
}

function pageMarkup(){
  const subject = activeContributionSubject();
  const bio = subject === 'biology';
  const lab = bio ? 'BioLab' : 'LitLab';
  return `<main class="ll-contrib-page" data-cas-subject="${bio?'biology':'english'}">
    <header class="ll-contrib-topbar">
      <button type="button" class="ll-contrib-brand" data-contrib-home aria-label="Back to IBDPLabs home"><span class="ll-contrib-mark">CAS</span><b>CAS<span>Lab</span></b></button>
      <nav class="cas-subject-nav" aria-label="Contribution subjects">
        <a href="${contributionLink('english')}"${bio?'':' aria-current="page"'}>LitLab</a>
        <a href="${contributionLink('biology')}"${bio?' aria-current="page"':''}>BioLab</a>
      </nav>
    </header>

    <section class="ll-contrib-hero cas-portal-intro cas-entry-studio">
      <div class="ll-contrib-hero-copy">
        <span class="ll-contrib-kicker">CASLAB · ${bio?'BIOLAB':'LITLAB'}</span>
        <h1>Make a difference through ${bio?'Biology':'English'}.</h1>
        <p>Share an original resource, support other students and build a record of your contribution.</p>
        <div class="ll-contrib-actions"><a href="#contribute-apply" class="ll-contrib-primary">Start your application <span aria-hidden="true">→</span></a><a href="#caslab" class="ll-contrib-secondary">Change subject</a></div>
        <p class="ll-contrib-disclaimer">Your school determines CAS recognition.</p>
      </div>
      <div class="cas-entry-art" aria-hidden="true"><svg viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="35" y="22" width="115" height="115" rx="24" fill="currentColor" opacity=".10"/><rect x="52" y="13" width="110" height="126" rx="14" fill="var(--llc-card)" stroke="currentColor" stroke-width="2"/><path d="M74 44h65M74 57h43M74 74h65M74 87h49" stroke="currentColor" opacity=".35" stroke-width="5" stroke-linecap="round"/><circle cx="147" cy="116" r="29" fill="currentColor"/><path d="m134 116 9 9 17-18" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 99v20m-10-10h20M174 25v16m-8-8h16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></div>
    </section>
    <section class="ll-contrib-section">
      <div class="ll-contrib-section-head"><span>Two ways to help</span><h2>Choose the role that fits you.</h2></div>
      <div class="ll-contrib-role-grid">
        <article><span class="ll-contrib-role-icon">✦</span><h3>DP Student Contributor</h3><p>Create or improve educational content for other IB students. You can focus on writing, research or reviewing existing material.</p><ul><li>DP1 or DP2 students</li><li>Content, research or review</li><li>Optional CAS-focused contribution plan</li><li>Contributor certificate after approved work</li></ul><a href="#contribute-apply" data-select-role="student">Apply as a student</a></article>
        <article><span class="ll-contrib-role-icon">✓</span><h3>Teacher Reviewer / Mentor</h3><p>Teachers can support the project by reviewing academic content, flagging unclear explanations, suggesting improvements or mentoring contributors.</p><ul><li>English and Biology teachers and CAS educators</li><li>Academic review and feedback</li><li>No website-development responsibility</li><li>Optional public acknowledgement</li></ul><a href="#contribute-apply" data-select-role="teacher">Apply as a teacher</a></article>
      </div>
    </section>

    <section class="ll-contrib-section ll-contrib-cas cas-shared-pathway" id="contribute-cas">
      <div class="ll-contrib-section-head"><span>CASLab · ${lab}</span><h2>How contributions work</h2><p>The same three steps for English and Biology.</p></div>
      <div class="ll-contrib-steps cas-shared-steps">
        <article><b>01</b><h3>Start a contribution</h3><p>Tell us what you want to create. If this is for CAS, agree your plan with your school coordinator.</p></article>
        <article><b>02</b><h3>Create and submit</h3><p>Follow your approved project brief and submit your original work. Your uploads and feedback are saved automatically.</p></article>
        <article><b>03</b><h3>Review and complete</h3><p>Respond to reviewer feedback. The IBDPLabs team confirms completion after the required reviews.</p></article>
      </div>
      <details class="cas-pathway-record"><summary>What about CAS evidence and recognition?</summary><p>Your workspace keeps submissions, revisions and reviews. Add personal reflections and actual time worked only when useful for your school record. IBDPLabs can issue a contribution certificate after verified completion.</p><p>Your school decides CAS recognition. An IBDPLabs certificate is not an IB certificate or a guarantee of CAS approval.</p></details>
    </section>

    <section class="ll-contrib-section ll-contrib-certificate">
      <div><span class="ll-contrib-kicker">Contributor recognition</span><h2>Recognition for verified work</h2><p>After final approval, the IBDPLabs team can issue a certificate describing your contribution. Time is included only when it can be verified.</p></div>
      <div class="ll-contrib-cert-preview"><span>IBDPLABS</span><small>Certificate of Contribution</small><h3>Student Name</h3><p>Recognised for supporting IB learners through an IBDPLabs contribution.</p><b>Verified contribution • Date</b></div>
    </section>

    <section class="ll-contrib-section ll-contrib-apply" id="contribute-apply">
      <div class="ll-contrib-section-head"><span>Apply</span><h2>Apply to contribute</h2><p>Tell us your idea. We’ll review it before you start.</p></div>
      <form id="ll-contributor-form" class="ll-contributor-form" hidden>
        <fieldset class="ll-contrib-role-choice"><legend>I am applying as</legend><label><input type="radio" name="applicant_type" value="student" checked/><span><b>DP student</b><small>I want to create, research or review content.</small></span></label><label><input type="radio" name="applicant_type" value="teacher"/><span><b>Teacher</b><small>I want to review or mentor academic content.</small></span></label></fieldset>

        <div class="ll-contrib-grid two"><label><span>Full name</span><input name="full_name" required maxlength="120" autocomplete="name"/></label><label><span>Email</span><input type="email" name="email" required maxlength="254" autocomplete="email"/></label></div>
        

        <div data-student-fields>
          <div class="ll-contrib-grid two"><label><span>DP year</span><select name="dp_year"><option value="dp1">DP1</option><option value="dp2">DP2</option><option value="other">Other / preparing for DP</option></select></label><label><span>Is this for CAS?</span><select name="cas_intent"><option value="yes">Yes</option><option value="maybe" selected>Not sure yet</option><option value="no">No</option></select></label></div>
        </div>

        <div data-teacher-fields hidden><label><span>Subject / role you teach</span><input name="subject_taught" maxlength="160" placeholder="${bio?'e.g. IB Biology SL &amp; HL':'e.g. IB English A'}"/></label></div>

        <input type="hidden" name="contribution_subject" value="${subject}"/>
        <p class="ll-contrib-subject-text"><strong>Contribution subject</strong> · ${lab}</p><label><span>Contribution type</span><select name="contribution_type" required><option value="content">${bio?'Create notes, diagrams or revision guides':'Create book, poetry or skills guides'}</option><option value="research">Research and fact-check resources</option><option value="practice">Create original exam practice</option><option value="review">Improve or proofread a resource</option><option value="promotion">Outreach and awareness</option></select></label>
        <details class="cas-contribution-examples"><summary>Examples of useful contributions</summary><ul>${bio?'<li>A syllabus-aligned explanation or labelled diagram.</li><li>An original data question with marking guidance.</li><li>A correction to an existing resource with scientific sources.</li>':'<li>A book or poetry guide connecting themes, authorial choices and textual evidence.</li><li>A Paper 1 annotation guide or original practice prompt with marking guidance.</li><li>A Paper 2 comparison planner or IO preparation guide, without writing someone’s assessed work.</li><li>A correction to a published resource, supported by a precise textual reference.</li>'}</ul><p>Create original work. Do not submit copied exam material, copyrighted study guides or assessed work prepared for another student.</p></details><label><span>${bio?'Topic or syllabus code':'Literary work, topic or assessment'}</span><textarea name="topics" required maxlength="1200" rows="2" placeholder="${bio?'e.g. A1.1 Water, B2.1 Membranes, SL or HL':'e.g. Paper 1, IO, a literary work'}"></textarea></label>
        <label><span>What will you make, and how will it help students?</span><textarea name="contribution_idea" required minlength="10" maxlength="2500" rows="3" placeholder="${bio?'e.g. A labelled membrane diagram to help SL students understand transport.':'e.g. A poetry guide to help students analyse imagery and authorial choices.'}"></textarea></label>
        <label hidden><span>Motivation</span><textarea name="motivation" maxlength="2500" rows="2"></textarea></label>
        <details class="cas-optional-fields"><summary>Additional details (optional)</summary><div class="ll-contrib-grid two"><label><span>School <small>(optional)</small></span><input name="school" maxlength="160" autocomplete="organization"/></label><label><span>Country <small>(optional)</small></span><input name="country" maxlength="100" autocomplete="country-name"/></label></div><div class="ll-contrib-grid two"><label><span>Relevant strengths / experience <small>(optional)</small></span><textarea name="experience" maxlength="2000" rows="3"></textarea></label><label><span>Availability <small>(optional)</small></span><textarea name="availability" maxlength="500" rows="3" placeholder="For example: around 1–2 hours per week for a month"></textarea></label></div></details>

        <div class="ll-contrib-cas-fields" data-cas-fields>
          <span class="ll-contrib-form-kicker">Your CAS plan</span>
          <p>Three short answers for your school CAS record.</p>
          <label><span>Your CAS goal</span><textarea name="cas_goal" maxlength="1800" rows="2" placeholder="What do you want to create or improve, and what do you want to learn?"></textarea></label>
          <label><span>Who will benefit?</span><textarea name="cas_impact" maxlength="1800" rows="2" placeholder="Describe the students or community your work is intended to support."></textarea></label>
          <label><span>What would success look like?</span><textarea name="cas_success" maxlength="1800" rows="2" placeholder="For example: accurate final resource, revision after feedback, publication on IBDPLabs, useful student response…"></textarea></label>
        </div>

        <fieldset class="ll-contrib-credit"><legend>Publication credit</legend><label><input type="radio" name="credit_preference" value="name" checked/>Use my name</label><label><input type="radio" name="credit_preference" value="anonymous"/>Keep my contribution anonymous</label></fieldset>

        <label class="ll-contrib-check"><input type="checkbox" required/><span>I understand that CASLab reviews work and may request changes or decline publication.</span></label>
        <label class="ll-contrib-check"><input type="checkbox" required/><span>I understand that CAS approval is decided by my school/CAS coordinator, not by CASLab.</span></label>
        <label class="ll-contrib-honeypot" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"/></label>
        <p class="ll-contrib-privacy">Do not include private student information.</p>
        <div class="ll-contrib-submit-row"><p id="ll-contributor-status" role="status" aria-live="polite"></p><button type="submit">Submit application</button></div>
      </form>
    </section>
  </main>`;
}

function syncRole(form:HTMLFormElement){
  const bio=activeContributionSubject()==='biology';
  const role=(new FormData(form).get('applicant_type')||'student') as ApplicantType;
  const student=form.querySelector<HTMLElement>('[data-student-fields]');
  const teacher=form.querySelector<HTMLElement>('[data-teacher-fields]');
  const cas=form.querySelector<HTMLElement>('[data-cas-fields]');
  if(student)student.hidden=role!=='student';
  if(teacher)teacher.hidden=role!=='teacher';
  if(cas)cas.hidden=role!=='student'||new FormData(form).get('cas_intent')!=='yes';
  const type=form.querySelector<HTMLSelectElement>('select[name="contribution_type"]');
  if(type){
    if(role==='teacher'){
      type.innerHTML='<option value="teacher-review">Teacher review / mentoring</option>';
    }else{
      const previous=type.value;type.innerHTML=`<option value="content">${bio?'Create notes, diagrams or revision guides':'Create book, poetry or skills guides'}</option><option value="research">Research and fact-check resources</option><option value="practice">Create original exam practice</option><option value="review">Improve or proofread a resource</option><option value="promotion">Outreach and awareness</option>`;if(Array.from(type.options).some(option=>option.value===previous))type.value=previous;
    }
  }
}

async function submitApplication(form:HTMLFormElement){
  const status=form.querySelector<HTMLElement>('#ll-contributor-status');
  const button=form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if(!accessToken()){if(status){status.textContent='Sign in before applying.';status.dataset.state='error'}return}
  const data=new FormData(form);
  if(String(data.get('website')||'').trim())return;
  const subject=activeContributionSubject();
  const cooldownKey=`${SUBMIT_COOLDOWN_KEY}:${subject}`;
  const last=Number(localStorage.getItem(cooldownKey)||0);
  if(Date.now()-last<COOLDOWN_MS){if(status){status.textContent='Your application was already sent. Thank you!';status.dataset.state='success'}return}
  const clean=(key:string)=>String(data.get(key)||'').trim()||null;
  const applicantType=String(data.get('applicant_type')||'student') as ApplicantType;
  const payload={
    applicant_type:applicantType,
    full_name:String(data.get('full_name')||'').trim(),
    email:String(data.get('email')||'').trim(),
    school:clean('school'),country:clean('country'),
    dp_year:applicantType==='student'?clean('dp_year'):null,
    subject_taught:applicantType==='teacher'?clean('subject_taught'):null,
    cas_intent:applicantType==='student'?clean('cas_intent'):null,
    contribution_type:String(data.get('contribution_type')||'content'),
    topics:String(data.get('topics')||'').trim(),
    contribution_idea:String(data.get('contribution_idea')||'').trim(),
    motivation:String(data.get('motivation')||'').trim(),
    experience:clean('experience'),availability:clean('availability'),
    cas_goal:applicantType==='student'?clean('cas_goal'):null,
    cas_impact:applicantType==='student'?clean('cas_impact'):null,
    cas_success:applicantType==='student'?clean('cas_success'):null,
    credit_preference:String(data.get('credit_preference')||'name'),
    source_page:`${location.pathname}${contributionLink(subject)}`.slice(0,220),
    user_id:null
  };
  if(payload.full_name.length<2||!payload.email||payload.topics.length<2||payload.contribution_idea.length<10||payload.motivation.length<10){if(status){status.textContent='Please complete the required fields with a little more detail.';status.dataset.state='error'}return}
  if(button){button.disabled=true;button.textContent='Submitting…'}
  if(status){status.textContent='';status.dataset.state=''}
  try{
    payload.topics=`[${subject==='biology'?'BioLab — Biology':'LitLab — English'}] ${payload.topics}`;
    const response=await fetch(`${SUPABASE_URL}/rest/v1/litlab_contributor_applications`,{method:'POST',headers:headers(),body:JSON.stringify(payload)});
    if(!response.ok)throw new Error(`Contributor application failed (${response.status})`);
    localStorage.setItem(cooldownKey,String(Date.now()));
    form.innerHTML=`<div class="ll-contrib-thanks"><span>✓</span><h3>Application received.</h3><p>Thanks, ${esc(payload.full_name)}. The IBDPLabs team will review your application and the contribution you proposed. If it looks like a good fit, we can contact you using the email you provided.</p><p class="ll-contrib-thanks-note">If you plan to use this as CAS, speak with your CAS coordinator before beginning and keep your own evidence and reflections as you work.</p><button type="button" data-contrib-home>Back to IBDPLabs</button></div>`;
    form.querySelector('[data-contrib-home]')?.addEventListener('click',goHome);
  }catch(error){
    console.error(error);
    if(status){status.textContent='We could not submit your application right now. Please try again.';status.dataset.state='error'}
    if(button){button.disabled=false;button.textContent='Submit application'}
  }
}

function goHome(){location.hash='home'}

function wirePage(root:HTMLElement){
  root.querySelectorAll('[data-contrib-home]').forEach(element=>element.addEventListener('click',goHome));
  root.querySelectorAll<HTMLElement>('[data-select-role]').forEach(element=>element.addEventListener('click',()=>{
    const role=element.dataset.selectRole as ApplicantType;
    requestAnimationFrame(()=>{
      const form=root.querySelector<HTMLFormElement>('#ll-contributor-form');
      const input=form?.querySelector<HTMLInputElement>(`input[name="applicant_type"][value="${role}"]`);
      if(input){input.checked=true;syncRole(form!)}
    });
  }));
  const form=root.querySelector<HTMLFormElement>('#ll-contributor-form');
  if(form){
    form.addEventListener('change', event => {
      const field = event.target;
      if (field instanceof HTMLInputElement && field.name === 'applicant_type') syncRole(form);
    });
    form.addEventListener('submit',event=>{event.preventDefault();if(document.documentElement.dataset.contributorSubmitOwnerReady==='true')return;const status=form.querySelector<HTMLElement>('#ll-contributor-status');if(status)status.textContent='The application service is not ready. Reload and try again.';});
    syncRole(form);
  }
}

export function renderContributorPage(){
  let root=document.getElementById('ll-contributor-root');
  const active=location.hash.slice(1).split(/[?#]/)[0]==='contribute';
  const app=document.getElementById('root');
  if(!active){
    root?.remove();
    if(app)app.style.display='';
    delete document.documentElement.dataset.casPortalMounted;
    return;
  }
  const subject=activeContributionSubject();
  rememberContributionSubject(subject);
  // Preserve the existing live form, even if a feature-ready or recovery event repeats.
  if(root?.querySelector('.ll-contrib-page')&&root.dataset.casMountedSubject===subject){
    document.documentElement.dataset.casPortalMounted='true';
    if(app)app.style.display='none';
    return;
  }
  // Construct before replacing the visible page; a render exception cannot leave a blank shell.
  const markup=pageMarkup();
  if(!root){root=document.createElement('div');root.id='ll-contributor-root';document.body.appendChild(root)}
  root.innerHTML=markup;
  wirePage(root);
  root.dataset.casMountedSubject=subject;
  document.documentElement.dataset.casPortalMounted='true';
  if(app)app.style.display='none';
  if(location.hash.includes('contribute-apply'))requestAnimationFrame(()=>root?.querySelector('#contribute-apply')?.scrollIntoView({block:'start'}));
  else if(location.hash.includes('contribute-cas'))requestAnimationFrame(()=>root?.querySelector('#contribute-cas')?.scrollIntoView({block:'start'}));
  else scrollTo({top:0,behavior:'instant' as ScrollBehavior});
}

function addEntryPoints(){
  document.querySelectorAll('footer').forEach(footer=>{
    if(footer.querySelector('[data-contributor-entry]'))return;
    const button=document.createElement('button');
    button.type='button';button.dataset.contributorEntry='true';button.className='ll-contributor-entry';button.textContent='Become a Contributor';
    button.addEventListener('click',()=>{location.hash='contribute'});
    const projectHeading=Array.from(footer.querySelectorAll('b')).find(el=>el.textContent?.trim()==='Project');
    projectHeading?.parentElement?.appendChild(button);
  });
}

function start(){renderContributorPage();addEntryPoints();new MutationObserver(()=>addEntryPoints()).observe(document.body,{childList:true,subtree:true})}
window.addEventListener('hashchange',renderContributorPage);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
