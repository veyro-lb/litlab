export type {Section,Choice,Question,Asset,Lesson} from './lesson-contract';
export {inScope} from './lesson-contract';
// Device-local study state. No account or network writes.
export type FlashcardRating = 'again'|'known';
export interface StudyState {flashcardRatings?:Record<string,FlashcardRating>;answers:Record<string,string>;drafts:Record<string,string>;revealed:Record<string,boolean>;labels:boolean;sectionId:string}
const sessions=new Map<string,StudyState>();
const prefix='ibdplabs:biology:study:v1:';
const empty=():StudyState=>({answers:{},drafts:{},revealed:{},labels:true,sectionId:''});
function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value)}
function strings(value:unknown):Record<string,string>{return record(value)?Object.fromEntries(Object.entries(value).filter((entry):entry is [string,string]=>typeof entry[1]==='string')):{}}
function flags(value:unknown):Record<string,boolean>{return record(value)?Object.fromEntries(Object.entries(value).filter((entry):entry is [string,boolean]=>typeof entry[1]==='boolean')):{}}
export function readStudy(id:string):StudyState {
 const cached=sessions.get(id);if(cached)return cached;
 try{const value:unknown=JSON.parse(localStorage.getItem(prefix+id)||'null');if(record(value)){const state:StudyState={answers:strings(value.answers),drafts:strings(value.drafts),revealed:flags(value.revealed),labels:typeof value.labels==='boolean'?value.labels:true,sectionId:typeof value.sectionId==='string'?value.sectionId:'',flashcardRatings:Object.fromEntries(Object.entries(strings(value.flashcardRatings)).filter((entry):entry is [string,FlashcardRating]=>entry[1]==='again'||entry[1]==='known'))};sessions.set(id,state);return state}}catch{}
 return empty();
}
export function saveStudy(id:string,state:StudyState){sessions.set(id,state);try{localStorage.setItem(prefix+id,JSON.stringify(state))}catch{/* Storage unavailable: retain in-tab state. */}}
export const PRACTICE_RESUME_KEY='ibdplabs:biology:practice-resume:v1';
export function readPracticeResume():{hash:string;level:'SL'|'HL'}|null{try{const v=JSON.parse(localStorage.getItem(PRACTICE_RESUME_KEY)||'null');if(v&&typeof v.hash==='string'&&/^biology\/topic\/[A-D][1-4]\.\d+\/practice(?:\?|$)/.test(v.hash)&&(v.level==='SL'||v.level==='HL'))return v}catch{}return null}
