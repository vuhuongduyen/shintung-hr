// Paint search matches with native ranges: do not rewrite text nodes, translations or handlers.
function siteSearchFold(text){let folded='',starts=[],ends=[],offset=0;for(const character of String(text)){const value=character.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();for(let i=0;i<value.length;i++){folded+=value[i];starts.push(offset);ends.push(offset+character.length);}if(!value&&ends.length)ends[ends.length-1]=offset+character.length;offset+=character.length;}return {folded,starts,ends};}
function siteSearchMatchOffsets(text,query){const source=siteSearchFold(text),needle=siteSearchFold(String(query).trim()).folded;if(!needle)return [];const matches=[];let start=0,index;while((index=source.folded.indexOf(needle,start))!==-1){matches.push([source.starts[index],source.ends[index+needle.length-1]]);start=index+needle.length;}return matches;}
const siteSearchInputs='#ruleSearch,#hrGuideSearch,#goalPolicySearch,#goalLookupForm input[name="query"],#geSearch,#masterSearch,#hrEvaluationSearch,#search,#assignedSearch,#assessmentSearch,#sharedUsersSearch,#userSearch,#mailHistorySearch,#defectSearch,#participantSearch';
let siteSearchPaintQueued=false;
function siteSearchPaint(){siteSearchPaintQueued=false;if(!globalThis.CSS?.highlights||!globalThis.Highlight)return;const ranges=[];
 for(const host of [document.querySelector('#content'),document.querySelector('dialog[open] #modalBody')].filter(Boolean)){
 const input=[...host.querySelectorAll(siteSearchInputs)].find(e=>!e.closest('[hidden]')&&e.getClientRects().length);if(!input)continue;
 const query=input.closest('#goalLookupForm')&&typeof goalLookup!=='undefined'?goalLookup.query:input.value;if(!String(query).trim())continue;
 const scope=input.id==='ruleSearch'?host.querySelector('#rulesList'):input.id==='goalPolicySearch'?host.querySelector('#goalPolicyList'):input.id==='hrGuideSearch'?host.querySelector('.hr-workflow-guide'):input.id==='participantSearch'?input.closest('.participant-picker'):host;if(!scope)continue;
 const blocks=new Map(),walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);let node;
 while(node=walker.nextNode()){const parent=node.parentElement;if(!parent||parent.closest('script,style,textarea,input,select,button,nav,.rules-tools,.site-pagination,[contenteditable="true"],[hidden]'))continue;const block=parent.closest('td,th,p,li,summary,h1,h2,h3,h4,label')||parent;if(!blocks.has(block))blocks.set(block,[]);blocks.get(block).push(node);}
 for(const nodes of blocks.values()){let value='',parts=[];for(const n of nodes){parts.push({node:n,start:value.length,end:value.length+n.nodeValue.length});value+=n.nodeValue;}for(const [start,end] of siteSearchMatchOffsets(value,query)){const a=parts.find(p=>p.start<=start&&p.end>start),b=parts.find(p=>p.start<end&&p.end>=end);if(!a||!b)continue;const range=document.createRange();range.setStart(a.node,start-a.start);range.setEnd(b.node,end-b.start);ranges.push(range);}}
 }
 CSS.highlights.set('site-search',new Highlight(...ranges));
}
function siteSearchSchedule(){if(siteSearchPaintQueued)return;siteSearchPaintQueued=true;requestAnimationFrame(siteSearchPaint);}
for(const event of ['input','change','submit','click','toggle'])document.addEventListener(event,siteSearchSchedule,true);
new MutationObserver(siteSearchSchedule).observe(document.querySelector('#content'),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open']});
const siteSearchModal=document.querySelector('#modalBody');if(siteSearchModal)new MutationObserver(siteSearchSchedule).observe(siteSearchModal,{childList:true,subtree:true,characterData:true});
window.addEventListener('afterprint',siteSearchSchedule);window.addEventListener('beforeprint',()=>globalThis.CSS?.highlights?.delete('site-search'));siteSearchSchedule();
