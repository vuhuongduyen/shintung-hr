// Reuse the existing filter controls and handlers inside a compact disclosure.
function closeCarLookup(focus=false){const host=$('#carLookup');if(!host)return;host.querySelector('.car-lookup-panel').hidden=true;host.querySelector('.car-lookup-toggle').setAttribute('aria-expanded','false');if(focus)host.querySelector('.car-lookup-toggle').focus();}
function mountCarLookup(){
 if(page!=='cars'||$('#carLookup'))return;
 const actions=$('#content .pagehead .actions'),issue=actions?.querySelector('[onclick="newCar()"]'),filters=$('#content>.filters');if(!actions||!issue||!filters)return;
 const host=document.createElement('div');host.id='carLookup';host.className='car-lookup';host.innerHTML='<button type="button" class="car-lookup-toggle" aria-expanded="false" aria-controls="carLookupPanel"><span>Tra cứu</span><span class="car-lookup-count" hidden></span><span class="car-lookup-chevron" aria-hidden="true"></span></button><div id="carLookupPanel" class="car-lookup-panel" hidden><div class="car-lookup-footer"><button type="button" class="car-lookup-reset">Xóa bộ lọc</button><button type="button" class="car-lookup-done">Xong</button></div></div>';
 issue.after(host);const edit=actions.querySelector('#editCarIssuance');if(edit)issue.after(edit);const panel=host.querySelector('.car-lookup-panel');panel.prepend(filters);
 for(const [selector,title]of [['#search','Từ khóa'],['#typeFilter','Phân loại'],['#stateFilter','Trạng thái']]){const control=filters.querySelector(selector);if(!control)continue;const label=document.createElement('label'),text=document.createElement('span');text.textContent=title;control.before(label);label.append(text,control);}
 const toggle=host.querySelector('.car-lookup-toggle');toggle.onclick=()=>{const open=panel.hidden;panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open)filters.querySelector('#search')?.focus();};
 const count=()=>{const n=['#search','#typeFilter','#stateFilter'].filter(s=>filters.querySelector(s)?.value.trim()).length+(filter!=='all'?1:0),badge=host.querySelector('.car-lookup-count');badge.hidden=!n;badge.textContent=String(n);toggle.classList.toggle('has-filters',n>0);};
 host.addEventListener('input',count);host.addEventListener('change',count);
 host.querySelector('.car-lookup-reset').onclick=()=>{for(const s of ['#search','#typeFilter','#stateFilter'])filters.querySelector(s).value='';filters.querySelector('#search').dispatchEvent(new Event('input',{bubbles:true}));};
 host.querySelector('.car-lookup-done').onclick=()=>closeCarLookup(true);count();
}
const renderBeforeCarLookup=render;
render=function(){renderBeforeCarLookup();mountCarLookup();};
document.addEventListener('pointerdown',e=>{const host=$('#carLookup');if(host&&!host.contains(e.target))closeCarLookup();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#carLookup .car-lookup-toggle')?.getAttribute('aria-expanded')==='true'){e.preventDefault();closeCarLookup(true);}});
if(page==='cars')render();
