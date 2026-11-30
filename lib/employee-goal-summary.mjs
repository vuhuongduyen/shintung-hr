import {rosterContext,awards,cycleSummary,activeReassessment,reviewEligibility} from './goals-domain.mjs';
// Read-only projection of the same cycle and earned awards used by Goals.
export function employeeGoalSummaries(employees,rawProfiles,projects,roster){
 const office=employees.filter(e=>e.workBlock==='office');
 const {profiles}=rosterContext(employees,rawProfiles,{...(roster||{programStart:'2027-01-01',initialDayPolicy:'exempt'}),rows:office.map(e=>({...e,nextReview:e.salaryNextReview}))});
 const points=projects.flatMap(p=>awards(p));
 return new Map(employees.map(e=>{
  if(e.workBlock!=='office')return [e.id,{status:'notApplicable',earned:null,missing:null}];
  const p=profiles.find(p=>p.id===e.id),summary=cycleSummary(p||{},points.filter(x=>x.employeeId===e.id));
  const status=p?.cycle?.initialDayPolicy==='exempt'?'exempt':summary.target==null?'unset':'ready';
  return [e.id,{status,revision:p?.revision||0,reassessment:activeReassessment(p),reviewCheck:reviewEligibility(p,points.filter(x=>x.employeeId===e.id),undefined,projects.filter(x=>x.members.some(m=>m.employeeId===e.id))),earned:summary.earned,missing:status==='ready'?summary.missing:null,target:summary.target,start:p?.cycle?.start||null,end:p?.cycle?.end||null}];
 }));
}
