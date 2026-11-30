// Shared navigation only; review approvals and reward eligibility remain independent.
let reviewRewardActive='reviews';
const reviewRewardNavEntry=navs.find(n=>n[0]==='reviews');if(reviewRewardNavEntry)reviewRewardNavEntry[2]='Review & Khen thưởng';
function openReviewRewardWorkspace(){go(reviewRewardActive);}
const navBeforeReviewReward=renderWorkspaceNav;
renderWorkspaceNav=function(){return navBeforeReviewReward().replace(/<button\b[^>]*data-nav-route="rewards"[\s\S]*?<\/button>/g,'').replace(/<button\b[^>]*data-nav-route="reviews"[\s\S]*?<\/button>/g,()=>`<button type="button" data-nav-route="reviews" class="${['reviews','rewards'].includes(page)?'active':''}" ${['reviews','rewards'].includes(page)?'aria-current="page"':''} onclick="openReviewRewardWorkspace()"><span class="navicon" aria-hidden="true">▦</span><span>Review & Khen thưởng</span></button>`);};
function mountReviewRewardWorkspace(){
 if(!['reviews','rewards'].includes(page))return;reviewRewardActive=page;
 const header=$('#content .pagehead');if(!header)return;
 const title=header.querySelector('h1'),subtitle=header.querySelector('.subtitle');if(title)title.textContent='Review & Khen thưởng';if(subtitle)subtitle.textContent='Lịch họp, kết quả review và tổng kết khen thưởng CAR.';
 $('#reviewRewardTabs')?.remove();const tabs=document.createElement('div');tabs.id='reviewRewardTabs';tabs.className='review-reward-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Review & Khen thưởng');
 tabs.innerHTML=[['reviews','Review tháng'],['rewards','Khen thưởng']].map(([route,label])=>`<button type="button" data-review-reward-tab="${route}" class="${page===route?'selected':''}" aria-pressed="${page===route}">${label}</button>`).join('');
 tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(page===b.dataset.reviewRewardTab)return;go(b.dataset.reviewRewardTab);$('#reviewRewardTabs [data-review-reward-tab="'+page+'"]').focus();});header.after(tabs);
 $('#nav').innerHTML=renderWorkspaceNav();$('#crumb').textContent='CAR / Review & Khen thưởng';
 if(page==='reviews'&&typeof reviewCurrentAccount==='function'&&!reviewInvitationFull(reviewCurrentAccount()))$('#content .pagehead .actions')?.replaceChildren();
 if(typeof sitePagerSchedule==='function')sitePagerSchedule();
}
const reviewsBeforeSharedWorkspace=reviews;
reviews=function(){reviewsBeforeSharedWorkspace();mountReviewRewardWorkspace();};
const rewardsBeforeSharedWorkspace=rewardPage;
rewardPage=function(){rewardsBeforeSharedWorkspace();mountReviewRewardWorkspace();};
const renderBeforeSharedReviewReward=render;
render=function(){renderBeforeSharedReviewReward();if(['reviews','rewards'].includes(page))$('#crumb').textContent='CAR / Review & Khen thưởng';};
if(['reviews','rewards'].includes(page))mountReviewRewardWorkspace();else $('#nav').innerHTML=renderWorkspaceNav();
