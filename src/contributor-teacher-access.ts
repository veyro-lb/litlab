import './contributor-teacher-access.css';

export type TeacherAccess = 'loading' | 'required' | 'pending' | 'approved' | 'closed' | 'unavailable';
type Application = {applicant_type?:string;status?:string};

function accountRoot(){return document.getElementById('ll-contributor-root')}

export function teacherAccess():TeacherAccess{
  return (accountRoot()?.dataset.teacherReviewerAccess as TeacherAccess|undefined)||'loading';
}

export function setTeacherAccess(state:TeacherAccess){
  const root=accountRoot();
  if(root&&root.dataset.teacherReviewerAccess!==state)root.dataset.teacherReviewerAccess=state;
}

export function teacherAccessFromWorkspace(rows:Application[], hasAssignments:boolean):TeacherAccess{
  const statuses=rows.filter(row=>row.applicant_type==='teacher').map(row=>row.status);
  if(hasAssignments||statuses.includes('accepted'))return 'approved';
  if(statuses.some(status=>status==='new'||status==='reviewing'))return 'pending';
  return statuses.length?'closed':'required';
}
