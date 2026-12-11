import {useEffect} from 'react';
import {ArrowLeft, FileText, ShieldCheck, BookOpen, Users} from 'lucide-react';
import './legal-pages.css';

const policies = {
 privacy: {
  title: 'Privacy Policy', intro: 'How we handle your information when you study, sign in or contribute to IBDPLabs.',
  sections: [
   ['Who we are', 'IBDPLabs is an independent student-led educational project, including LitLab, BioLab and CASLab. The IBDPLabs team manages the website and the information collected through it. You can contact the team using the contact option below.'],
   ['Information we collect', 'When you browse, the site can store preferences, study progress, saved resources and a visitor identifier in your browser. We record page visits and session activity to understand use of the website. Hosting and security services may process IP addresses, browser information and request logs. When you sign in with Google or Microsoft, we receive account information such as your identifier, email, name and profile image if supplied by the provider. Your account may also store learning activity and saved study tools.'],
   ['Contributions and feedback', 'If you apply to contribute, we collect the details you provide, such as your name, email, role, educational background, proposed work and CAS plans. Accepted contributors may submit documents, reflections and revisions; we store application status, reviewer feedback and completion records. If you contact us, we receive your message and any contact or technical details you provide. Please do not include private information about other students, confidential school records or sensitive personal information.'],
   ['Why we use information', 'We use information to provide requested features, sign you in, save your work, review contributions, respond to requests, protect the service and improve its reliability. Where applicable, we rely on providing the service you request, legitimate interests in operating and securing the platform, consent when required, and legal obligations. You can browse many study resources without signing in; an account is needed for certain features.'],
   ['Service providers and access', 'Supabase provides authentication, database and file storage; Google and Microsoft provide sign-in; Cloudflare hosts and protects the website. These providers process information needed to deliver their services. Authorised IBDPLabs team members and relevant reviewers may access application or submission information for their responsibilities. Published contributions may be visible to the public with agreed attribution. Information may also be disclosed when legally required. External sites have their own privacy policies.'],
   ['Browser storage and analytics', 'The website uses browser storage for sign-in sessions, preferences, learning progress and other features. It also uses a visitor identifier and page activity for internal usage analytics. You can clear browser storage in your browser settings, which may sign you out and remove local progress; this does not delete information already stored on our servers. Authentication and hosting providers may use cookies or similar technologies.'],
   ['Security, retention and transfers', 'We use account authentication and access controls to protect stored information, but no online service is completely secure. Account data and submitted work may be retained while needed for the service, review or record keeping; technical and activity records may be retained for maintenance and security. Deletion requests are assessed against applicable legal obligations and legitimate record-keeping needs. Service providers may process information in countries other than your own; applicable transfer requirements must be respected.'],
   ['Student privacy', 'IBDPLabs is intended for secondary-school IB students and educators. If you are under the age at which you can consent or enter an agreement under applicable law, ask your parent or guardian before creating an account or submitting information. A parent or guardian can contact us about a young person’s data. Do not share home addresses, passwords, identity documents or other unnecessary personal information.'],
   ['Your choices and rights', 'You can sign out, manage browser storage and choose whether to create an account or submit a contribution. You may contact us to request access, correction or deletion of your personal information, or to ask about retention and sharing. Depending on applicable law, you may also have rights to restrict or object to processing, receive a copy of your data, withdraw consent and complain to a data protection authority. We may need to verify your identity before acting on a request.'],
   ['Changes to this policy', 'We may update this policy as the website develops. The revision date at the top identifies the current version. Material changes will be communicated as required by applicable law.']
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
