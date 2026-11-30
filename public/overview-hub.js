// Navigation grouping only. Mail records, filters and rule content keep their routes.
const overviewHubRoutes=['overview','mail','rules'];
function openOverviewHub(){go('overview');}
const navBeforeOverviewHub=renderWorkspaceNav;
renderWorkspaceNav=function(){return navBeforeOverviewHub().replace(/<button\b[^>]*data-nav-route="(?:mail|rules)"[\s\S]*?<\/button>/g,'').replace(/<button\b[^>]*data-nav-route="overview"[\s\S]*?<\/button>/g,()=>`<button type="button" data-nav-route="overview" class="${overviewHubRoutes.includes(page)?'active':''}" ${overviewHubRoutes.includes(page)?'aria-current="page"':''} onclick="openOverviewHub()"><span class="navicon" aria-hidden="true">◫</span><span>Tổng quan</span></button>`);};
function mountOverviewHub(){if(!overviewHubRoutes.includes(page))return;const header=$('#content .pagehead');if(!header)return;header.querySelector('h1').textContent='Tổng quan';$('#overviewHubTabs')?.remove();const tabs=document.createElement('div');tabs.id='overviewHubTabs';tabs.className='overview-hub-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Các mục Tổng quan');tabs.innerHTML=[['overview','Bảng tổng quan'],['mail','Email & lịch sử'],['rules','Quy định & cách hoạt động']].map(([route,label])=>`<button type="button" data-overview-tab="${route}" class="${page===route?'selected':''}" aria-pressed="${page===route}">${label}</button>`).join('');tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(page!==b.dataset.overviewTab)go(b.dataset.overviewTab);});header.after(tabs);$('#nav').innerHTML=renderWorkspaceNav();$('#crumb').textContent='CAR / Tổng quan'+(page==='mail'?' / Email & lịch sử':page==='rules'?' / Quy định & cách hoạt động':'');if(typeof sitePagerSchedule==='function')sitePagerSchedule();}
const overviewBeforeHub=overview;overview=function(){overviewBeforeHub();mountOverviewHub();};
const mailBeforeHub=mailPage;mailPage=function(){mailBeforeHub();mountOverviewHub();};
const rulesBeforeHub=rules;rules=function(){rulesBeforeHub();mountOverviewHub();};
const renderBeforeOverviewHub=render;render=function(){renderBeforeOverviewHub();mountOverviewHub();};
$('#nav').innerHTML=renderWorkspaceNav();mountOverviewHub();
function mountCarProcessFooter(){const label=$('main>footer>span:last-child');if(label)label.textContent=carWorkspaceRoutes.includes(page)?'QUY TRÌNH HÀNH ĐỘNG KHẮC PHỤC VÀ PHÒNG NGỪA':'Hệ thống Quản lý Nhân sự';}
const renderBeforeProcessFooter=render;render=function(){renderBeforeProcessFooter();mountCarProcessFooter();};
if(typeof directPage==='function'){const pageBeforeProcessFooter=directPage;directPage=function(title,subtitle){pageBeforeProcessFooter(title,subtitle);mountCarProcessFooter();};}
mountCarProcessFooter();
