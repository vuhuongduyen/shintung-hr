// STC-FR-04-01 register: export only rows visible in the current CAR filter.
function visibleFmeaCars(){return [...document.querySelectorAll('#carTable tbody .idlink')].map(b=>Number(b.getAttribute('onclick')?.match(/detail\((-?\d+)\)/)?.[1])).map(id=>state.cars.find(c=>c.id===id)).filter(Boolean);}
function fmeaRowValues(c){const r=c.report||{},a=c.assessment||{},before=c.hrRisk||a.before||{},after=a.after||{},f=c.fmea||{};const date=d=>d?fmt(d):'';return [
 [code(c),r.itemName||r.partName||c.title].filter(Boolean).join('\n'),
 f.failureMode||r.failureMode||r.what||c.title,
 f.effect||r.failureEffect||'',before.sev??'',r.why||c.cause||'',before.prob??'',
 f.currentControls||r.currentControls||'',before.det??'',before.rpn??c.rpn??'',
 r.preventive||c.action||'',
 [c.owner,date(r.submittedDue||c.due)].filter(Boolean).join('\n'),
 [c.evidence,a.supervisorNote,a.date?'Đánh giá: '+date(a.date):''].filter(Boolean).join('\n'),
 after.sev??'',after.prob??'',after.det??'',after.rpn??c.newRpn??''
 ].map(v=>String(v??''));}
function fmeaWrap(ctx,text,width,size=9){ctx.font=size+'px "Times New Roman",serif';const lines=[];for(const paragraph of String(text).split('\n')){let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){if(ctx.measureText(word).width>width){if(line){lines.push(line);line='';}let part='';for(const ch of word){if(ctx.measureText(part+ch).width>width&&part){lines.push(part);part='';}part+=ch;}line=part;}else if(ctx.measureText(line?line+' '+word:word).width>width&&line){lines.push(line);line=word;}else line=line?line+' '+word:word;}lines.push(line);}return lines;}
async function buildFmeaListImages(cars,meta){
 await document.fonts.ready;
 const w=1190.55,h=841.89,left=20,right=w-20,top=202,bottom=800,leading=12,size=9;
 const weights=[105,117,116,20,115,20,71,20,34,116,93,96,27,27,27,30],sum=weights.reduce((a,b)=>a+b,0),widths=weights.map(n=>n/sum*(right-left));const xs=[left];widths.forEach(n=>xs.push(xs.at(-1)+n));
 const pages=[];let f,ctx,y;
 const text=(x,yy,t,s=9,bold=false,color='#143eab')=>{ctx.font=(bold?'bold ':'')+s+'px "Times New Roman",serif';ctx.fillStyle=color;ctx.textBaseline='top';ctx.fillText(t,x,yy);};
 const rect=(x,yy,ww,hh)=>{ctx.strokeStyle='#111';ctx.lineWidth=.6;ctx.strokeRect(x,yy,ww,hh);};
 function center(x,yy,width,value,s=9,bold=false){ctx.font=(bold?'bold ':'')+s+'px "Times New Roman",serif';text(x+(width-ctx.measureText(value).width)/2,yy,value,s,bold);}
 function header(){const canvas=document.createElement('canvas');canvas.width=Math.round(w*2);canvas.height=Math.round(h*2);ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);f={canvas,ctx,w,h};
  rect(left,18,330,92);rect(left+330,18,500,92);rect(left+830,18,right-left-830,92);
  center(left,48,330,'CÔNG TY TNHH SHINTUNG',15,true);center(left,68,330,'VIỆT NAM',15,true);
  center(left+330,34,500,'FAILURE MODE AND EFFECTS ANALYSIS',17,true);center(left+330,56,500,'(FMEA)',15,true);center(left+330,78,500,'Project name: '+meta.project,11,true);
  const labels=['FMEA Number','Prepared By','FMEA Date','Revision Date','Page'],values=['STC-FR-04-01','HR / ĐDLĐ (demo)',fmt(meta.date),'',String(pages.length+1)];for(let i=0;i<5;i++){const yy=18+i*18.4;rect(left+830,yy,100,18.4);rect(left+930,yy,right-left-930,18.4);text(left+835,yy+4,labels[i],9);text(left+936,yy+4,values[i],10);}
  text(left,116,'DANH SÁCH CAR · '+meta.filterText,9,false,'#444');
  const labels2=['Item / Function','Potential Failure\nMode(s)','Potential Effect(s)\nof Failure','Sev','Potential Cause(s) /\nMechanism(s) of Failure','Prob','Current Design\nControls','Det','RPN','Recommended\nAction(s)','Responsibility &\nTarget Completion Date','Actions Taken','New Sev','New Occ','New Det','New RPN'];
  for(let i=0;i<16;i++){const yy=i<11?132:152,hh=top-yy;rect(xs[i],yy,widths[i],hh);if([3,5,7,8,12,13,14,15].includes(i)){ctx.save();ctx.translate(xs[i]+widths[i]/2,yy+hh/2);ctx.rotate(-Math.PI/2);center(-hh/2,-4,hh,labels2[i],8.5,true);ctx.restore();}else{const lines=fmeaWrap(ctx,labels2[i],widths[i]-8,9);lines.forEach((line,j)=>center(xs[i],yy+(hh-lines.length*11)/2+j*11,widths[i],line,9,true));}}
  rect(xs[11],132,right-xs[11],20);center(xs[11],137,right-xs[11],'Action Results · Kết quả sau khắc phục',10,true);y=top;
 }
 function finish(){if(!f)return;text(left,814,'BẢN DEMO · STC-FR-04-01 · Dữ liệu đang lưu; ô trống là chưa có thông tin. Không xác nhận phê duyệt thực tế.',8,false,'#444');text(right-90,814,'Trang '+(pages.length+1),8);pages.push(formImage(f));f=null;}
 header();
 for(const c of cars){const values=fmeaRowValues(c),lines=values.map((v,i)=>fmeaWrap(ctx,v,widths[i]-8,size));let offset=0,total=Math.max(...lines.map(a=>a.length)),continued=false;
  while(offset<total){let available=Math.floor((bottom-y-12)/leading);if(available<5){finish();header();available=Math.floor((bottom-y-12)/leading);}const remaining=total-offset,wanted=Math.max(5,remaining);if(wanted>available&&y>top&&remaining<=Math.floor((bottom-top-12)/leading)){finish();header();available=Math.floor((bottom-y-12)/leading);}const take=Math.min(remaining,available),height=Math.max(72,take*leading+12);
   for(let i=0;i<16;i++){rect(xs[i],y,widths[i],height);if(i===0&&continued&&offset>=lines[0].length){text(xs[i]+4,y+4,code(c),8,true);text(xs[i]+4,y+16,'(tiếp theo)',8);}else lines[i].slice(offset,offset+take).forEach((line,j)=>text(xs[i]+4,y+6+j*leading,line,size,[3,5,7,8,12,13,14,15].includes(i)));}
   y+=height;offset+=take;if(offset<total){finish();header();continued=true;}
  }
 }
 finish();return pages;
}
let fmeaListPdfUrl='';
async function previewFmeaList(){const selected=visibleFmeaCars();if(!selected.length){toast('Danh sách đang lọc không có CAR để xuất PDF.');return;}const target=window.open('about:blank','_blank');if(target){target.opener=null;target.document.body.textContent='Đang tạo PDF danh sách CAR…';}const button=$('#fmeaListPdfButton');if(button){button.disabled=true;button.textContent='Đang tạo PDF…';}try{const cars=JSON.parse(JSON.stringify(selected)),type=$('#typeFilter')?.value||'',q=$('#search')?.value||'',status=$('#stateFilter')?.selectedOptions?.[0]?.textContent||'Tất cả trạng thái',meta={date:today(),project:type||'ALL CAR',filterText:[type||'Tất cả phân loại',status,q?'Tìm: '+q:'',cars.length+' CAR'].filter(Boolean).join(' · ')},images=await buildFmeaListImages(cars,meta);const url=URL.createObjectURL(pdfFromRewardImages(images))+'#toolbar=1&view=FitH';if(target&&!target.closed)target.location.replace(url);else window.location.assign(url);}catch(e){if(target&&!target.closed)target.close();toast('Chưa tạo được PDF danh sách: '+e.message);}finally{if(button){button.disabled=false;button.textContent='Mở PDF';}}}
const modalBeforeFmea=modal;
modal=function(title,body){$('#modal').classList.remove('fmea-modal');modalBeforeFmea(title,body);};
const renderBeforeFmea=render;
render=function(){renderBeforeFmea();if(page!=='cars')return;const b=document.createElement('button');b.id='fmeaListPdfButton';b.textContent='Mở PDF';b.onclick=previewFmeaList;$('#content .pagehead .actions .primary').after(b);};
render();
