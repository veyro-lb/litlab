import {useEffect} from 'react';
import {ArrowLeft, FileText, ShieldCheck, BookOpen, Users} from 'lucide-react';
import './legal-pages.css';

const policies = {
 privacy: {
  title: 'Privacy Policy', intro: 'How we use and protect your information across IBDPLabs.',
  sections: [
   ['About this policy', 'This policy applies to IBDPLabs and its study spaces, including LitLab, BioLab and CASLab. The IBDPLabs team is responsible for managing the website and its use of personal information.'],
   ['Information we collect', 'We may collect account details such as your name, email and profile information, saved study activity, preferences and basic website usage information. If you contribute or contact us, we also receive the information, files, reflections and messages you choose to share.'],
   ['How we use information', 'We use this information to operate the website, provide accounts and study tools, save your progress, manage contributions, respond to feedback and improve the platform. We process information to provide requested services, support legitimate website operations, meet legal obligations or with consent where required.'],
   ['Privacy and security', 'We use reasonable measures to protect personal information. Access is limited to people and services that need it to operate the website or review contributions. Published work may be visible publicly with agreed attribution. Information may be processed in other countries or disclosed when legally required. External websites have their own privacy policies.'],
   ['Cookies and website activity', 'We use cookies or similar browser storage for sign-in, preferences, progress and website usage analytics, subject to applicable consent requirements. You can manage browser storage in your settings, although clearing it may remove locally saved progress or sign you out.'],
   ['Student privacy', 'We encourage students to share only information needed to use the platform. Where required by law, students must have permission from a parent or guardian before creating an account or sharing personal information. Do not submit private information about others.'],
   ['Your information and rights', 'We keep information only as needed for website services, contribution records, security and legal obligations. Contact us to request access, correction or deletion, or to ask about how your information is handled. Depending on applicable law, you may also have rights to restrict or object to processing, receive a copy of your data, withdraw consent or complain to a data protection authority.'],
   ['Policy updates', 'We may update this policy as the platform develops and communicate significant changes where required.']
  ]
 },
 terms: {
  title: 'Terms of Service', intro: 'The rules for using IBDPLabs and its educational resources.',
  sections: [
   ['Using IBDPLabs', 'These terms apply to IBDPLabs, LitLab, BioLab and CASLab. The platform provides independent educational resources and study tools. By using the service, you agree to these terms where legally effective. If you are not old enough to enter an agreement under applicable law, obtain permission from a parent or guardian before creating an account or contributing.'],
   ['Your account', 'Provide accurate information, keep your sign-in credentials secure and use only accounts you are authorised to access. Tell us if you suspect unauthorised access. You may stop using the service at any time and request account deletion through the Privacy Policy contact option.'],
   ['Acceptable use', 'Do not harass others, impersonate users, distribute malware, access private workspaces without permission, interfere with the service, evade access controls, spam forms or collect personal information about other users without authorisation. Respect the privacy and rights of students, teachers and contributors.'],
   ['Learning resources and copyright', 'You may use resources for your personal learning and teaching to the extent permitted by the relevant rights holder. Original platform materials remain owned by their respective creators. Third-party works, quotations, images and trademarks remain subject to their owners’ rights. Do not republish, sell or redistribute protected materials without permission or another lawful basis. Any specific licence attached to a resource takes precedence for that resource.'],
   ['Academic integrity', 'Use the platform to understand concepts, practise and develop your own work. Do not submit sample answers or someone else’s work as your own, use leaked examination materials, or use the service to bypass school or IB academic-integrity requirements. Your school’s assessment and citation rules apply.'],
   ['Contributions', 'Contributors must follow the Contributor Agreement and the instructions for their approved project. Submission does not guarantee publication, approval, recognition or CAS credit. The team may request revisions or remove material that does not meet standards or violates rights.'],
   ['Availability and account restrictions', 'We may update, correct, suspend or discontinue features. We may restrict access when reasonably necessary to protect users, rights or the service, including for serious or repeated breaches. Contact the team if you believe a restriction was applied in error. Keep a copy of important study notes and contribution files.'],
   ['Educational limitations and liability', 'Resources are provided for educational support, not as official IB guidance or a guarantee of results. The Educational Disclaimer explains these limitations. To the extent permitted by law, IBDPLabs is not responsible for losses resulting from reliance on inaccurate materials or interruptions. Nothing in these terms excludes rights or liability that cannot lawfully be excluded.'],
   ['Updates and contact', 'We may revise these terms as the service changes and will communicate material changes where required. The date at the top identifies the current version. Contact the team with questions, reports or concerns.']
  ]
 },
 disclaimer: {
  title: 'Educational Disclaimer', intro: 'What our resources are intended to do and how to use them responsibly.',
  sections: [
   ['Independent educational project', 'IBDPLabs, LitLab, BioLab and CASLab are independent student-made educational resources. They are not affiliated with, endorsed by, sponsored by or officially associated with the International Baccalaureate Organization. References to IB courses, syllabus codes and assessment names are for educational identification.'],
   ['Purpose and accuracy', 'Our materials support revision, understanding and exam preparation. We aim for clear explanations and alignment with relevant curriculum guidance, but mistakes, omissions and changes to requirements are possible. Not every resource has undergone independent academic review. Always check official IB guidance and your teacher’s instructions when making assessment decisions.'],
   ['Assessment and outcomes', 'Practice questions, model answers and study strategies are educational examples unless explicitly identified otherwise. They are not official examination papers or mark schemes. Using IBDPLabs does not guarantee particular marks, grades or examination outcomes.'],
   ['Rights and attribution', 'Names, trademarks and third-party works belong to their respective rights holders. Source acknowledgement does not itself grant permission to reproduce protected material. If you believe material infringes your rights, contact us with the page link, relevant material and details of your concern.'],
   ['Help us improve', 'Report inaccuracies, outdated information, technical problems or accessibility concerns using our feedback option. We welcome corrections supported by reliable sources.']
  ]
 },
 'contributor-agreement': {
  title: 'Contributor Agreement', intro: 'Clear expectations for student contributors, teachers and reviewers.',
  sections: [
   ['Participation', 'CASLab supports voluntary educational contributions. Applications are reviewed by the IBDPLabs team; acceptance is not guaranteed. Follow the agreed project brief, communicate respectfully and let the team know if you need to pause or withdraw. No payment or school credit is promised unless separately agreed in writing.'],
   ['Quality and originality', 'Create accurate, clear and relevant resources. Check facts against reliable sources, cite those sources and distinguish your own work from quoted or adapted material. Do not upload copied textbooks, leaked exam papers, unauthorised images or another student’s assessed work. Only submit material you have the right to share.'],
   ['Review and publication', 'The team may review submissions, request changes, correct formatting and decline publication. A completed contribution may still be corrected or withdrawn later. Reviewers should provide constructive, accurate feedback and respect contributor privacy.'],
   ['Ownership and permission', 'You retain ownership of your original work. Before publication, agree with the team on a non-exclusive permission to publish, display, distribute and make reasonable educational or accessibility edits to that work on IBDPLabs. Any broader reuse must be separately agreed. No third-party rights are transferred by this agreement.'],
   ['Attribution and privacy', 'Agree how you will be credited before publication, including whether you prefer public attribution. Do not publish or share private applications, reflections, contact information or reviewer conversations without permission. The Privacy Policy explains how contribution information is handled.'],
   ['CAS recognition', 'IBDPLabs can provide information about participation and completed work, but your school and CAS coordinator determine whether a contribution meets CAS requirements. Obtain school approval when required and keep your own record of activities and reflections.'],
   ['Withdrawal and concerns', 'You may leave the programme by contacting the team. Ask about the status of pending submissions, personal data and previously published work. Removal of published material depends on the agreed publication permission and applicable rights. Report content, privacy or conduct concerns through the feedback option.']
  ]
 }
};
export type LegalRoute = keyof typeof policies;
export const isLegalRoute = (route:string): route is LegalRoute => Object.prototype.hasOwnProperty.call(policies, route);
const routes:LegalRoute[] = ['privacy','terms','disclaimer','contributor-agreement'];
export function LegalLinks({includeContributor=false}:{includeContributor?:boolean}) {
 return <nav className="legal-links" aria-label="Policies">{routes.filter(route=>includeContributor||route!=='contributor-agreement').map(route=><a key={route} href={'#'+route}>{policies[route].title}</a>)}</nav>;
}
export default function LegalPage({route}:{route:LegalRoute}) {
 const policy=policies[route];const Icon=route==='privacy'?ShieldCheck:route==='terms'?FileText:route==='disclaimer'?BookOpen:Users;
 useEffect(()=>{document.title=policy.title+' | IBDPLabs';},[policy.title]);
 return <article className="legal-page">
  <a className="legal-back" href="#home"><ArrowLeft size={16}/> IBDPLabs home</a>
  <header className="legal-page-header"><span className="legal-page-kicker"><Icon size={18}/> IBDPLabs policies</span><h1>{policy.title}</h1><p>{policy.intro}</p><small>Last updated: 11 December 2026 · Applies to all study spaces</small></header>
  <nav className="legal-page-tabs" aria-label="Legal pages">{routes.map(item=><a key={item} href={'#'+item} aria-current={item===route?'page':undefined}>{policies[item].title}</a>)}</nav>
  <div className="legal-page-body"><aside><h2>On this page</h2>{policy.sections.map(([title],i)=><button key={title} type="button" onClick={()=>document.getElementById('policy-section-'+i)?.scrollIntoView({block:'start'})}>{title}</button>)}</aside>
   <div className="legal-page-copy">{policy.sections.map(([title,body],i)=><section key={title} id={'policy-section-'+i}><h2>{title}</h2><p>{body}</p></section>)}<section><h2>Contact IBDPLabs</h2><p>Use the website feedback form to reach the team. For privacy requests, include a way to contact you and describe your request without sharing passwords or sensitive documents.</p><button className="legal-contact" type="button" onClick={event=>window.dispatchEvent(new CustomEvent('litlab:open-feedback',{detail:{mode:'feedback',opener:event.currentTarget}}))}>Contact the team</button></section></div>
  </div>
 </article>
}
