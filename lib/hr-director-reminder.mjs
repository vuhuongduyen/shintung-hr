import {isGoalHoliday} from './goal-working-days.mjs';

const localDate=date=>new Date(date.getTime()+7*3600000).toISOString().slice(0,10);
export function directorReminder(c,now,holidays=[]){
 if(c?.state!=='ceo_review'||c.testMode||c.uiSample||!c.hrSignature?.signedAt||!c.ceoEmail)return null;
 const submitted=new Date(c.hrSignature.signedAt);
 if(!Number.isFinite(submitted.getTime()))return null;
 const today=localDate(now),cursor=new Date(localDate(submitted)+'T00:00:00Z');
 const workday=day=>new Date(day+'T00:00:00Z').getUTCDay()!==0&&!isGoalHoliday(day)&&!holidays.includes(day);
 let count=0;
 while(count<5){cursor.setUTCDate(cursor.getUTCDate()+1);if(workday(cursor.toISOString().slice(0,10)))count++;}
 const due=cursor.toISOString().slice(0,10);
 if(today<due||!workday(today)||(now.getUTCHours()+7)%24!==10)return null;
 return {recipient:c.ceoEmail.trim().toLowerCase(),submitted:c.hrSignature.signedAt,due,version:c.summaryVersion||1};
}
