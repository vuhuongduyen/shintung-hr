// Real review signatures go through the authenticated server action, never a demo signer.
function isLiveReviewSigning(r){return r?.deliveryMode==='hr'&&!r.sourceKey&&!r.sample&&!r.testMode;}
const reviewPanelBeforeLive=reviewSigningPanel;
reviewSigningPanel=function(r){
 if(!isLiveReviewSigning(r))return reviewPanelBeforeLive(r);
 const p=reviewCurrentAccount(),pending=reviewPendingSignature(r,p),authenticated=r.resultSignatures?.some(s=>s.role==='Người lập'&&s.accountId&&s.date);
 const signed=s=>r.resultSignatures?.find(x=>x.role===s.role&&x.email?.toLowerCase()===s.email?.toLowerCase()&&x.accountId&&x.date);
 return `<section class="review-signing-panel"><h3>Chữ ký biên bản STC-FR-04-09</h3><p><b>${esc(reviewSigningStatus(r))}</b></p><div class="tablewrap"><table><thead><tr><th>Vai trò</th><th>Họ tên</th><th>Chữ ký / ngày ký</th></tr></thead><tbody>${(r.resultSigners||[]).map(s=>{const sig=signed(s),url='/api/car/review-signature?'+new URLSearchParams({id:r.id,version:r.circulationId||'',email:s.email,role:s.role});return `<tr><td>${esc(s.role)}</td><td>${esc(s.name)}</td><td>${sig?`<img src="${esc(url)}" alt="Chữ ký ${esc(s.name)}" style="max-width:150px;max-height:65px"><br>Đã ký · ${fmt(sig.date)}`:'Chưa ký xác thực'}</td></tr>`;}).join('')}</tbody></table></div>${pending&&authenticated?`<p>Kiểm tra nội dung biên bản trước khi ký. Hệ thống dùng ảnh chữ ký đã lưu trong tài khoản của bạn.</p><button type="button" class="primary" data-review-live-sign="${esc(r.id)}">${pending.role==='TỔNG GIÁM ĐỐC'?'Ký duyệt biên bản':'Ký xác nhận biên bản'}</button>`:!r.signingStage&&carSharedActor?.canReleaseAssessment?`<button class="primary" onclick="sendExistingReviewForSigning('${esc(r.id)}')">HR ký gửi biên bản và giao việc theo kết luận</button>`:!authenticated&&r.signingStage?'<p class="note">Biên bản cũ chưa có chữ ký HR được xác thực. Không dùng nút mô phỏng để ký hồ sơ này.</p>':''}<p class="hint">Email được ghi vào hàng đợi. Chỉ hiển thị Đã gửi khi Gmail xác nhận; nếu thiếu kết nối Gmail HR, HR gửi tiếp tại lịch sử email. Không đổi tài khoản gửi.</p></section>`;
};
const bindReviewBeforeLive=bindReviewSigningPanel;
bindReviewSigningPanel=function(r,holder){bindReviewBeforeLive(r,holder);holder.querySelector('[data-review-live-sign]')?.addEventListener('click',()=>signLiveReview(r.id,r.circulationId));};
async function signLiveReview(id,version){
 if(carSharedActionBusy)return;
 try{
  if(carSharedPending)await carSharedPending;
  if(carSharedChanged)await carSharedFlush();
  if(carSharedError||carSharedChanged)throw Error(carSharedError||'Hãy chờ lưu dữ liệu trước khi ký.');
  carSharedActionBusy=true;carSharedBanner();
  const result=await carSharedRequest('review-sign',{id,version});carSharedApply(result);render();
  const r=state.reviews.find(r=>r.id===id);if(r)reviewPeriodDetail(r.month);
  toast('Đã lưu chữ ký theo tài khoản. Kiểm tra tình trạng gửi mail trong lịch sử email.');
 }catch(error){toast(error.message);}finally{carSharedActionBusy=false;carSharedBanner();}
}
const memberBeforeLive=signReviewMemberDemo;signReviewMemberDemo=function(id,email){const r=state.reviews.find(r=>r.id===id);if(isLiveReviewSigning(r))return signLiveReview(id,r.circulationId);return memberBeforeLive(id,email);};
const directorBeforeLive=approveReviewDemo;approveReviewDemo=function(i){const r=state.reviews[i];if(isLiveReviewSigning(r))return signLiveReview(r.id,r.circulationId);return directorBeforeLive(i);};
Object.assign(carSharedMessages,{CAR_REVIEW_ROSTER:'Kiểm tra danh sách ký: cần người được mời review đang hoạt động và một Tổng giám đốc.',CAR_USE_REVIEW_FORM:'Chữ ký và nội dung đang trình ký được bảo vệ. Mở biên bản và ký bằng tài khoản được phân công.'});

const directReviewBeforeLive=directReview;directReview=function(t){const r=state.reviews.find(r=>r.id===t.id);if(isLiveReviewSigning(r)){activateReviewMailWorkspace();reviewPeriodDetail(r.month);return;}return directReviewBeforeLive(t);};openReviewInboxSigning=directReview;openReviewParticipantSigning=directReview;
// Assessment mail destinations open the assigned form directly, including negative continuation IDs.
const reviewLiveEmailBase=openEmailTask;
openEmailTask=function(t){
 if(t.type!=='car'||!/^assessment-(supervisor|examiner|director|summary)$/.test(t.step))return reviewLiveEmailBase(t);
 const c=state.cars.find(c=>String(c.id)===String(t.id));if(!c)return emailMissingTarget();
 if(t.version&&Number(t.version)!==Number(c.assessment?.version||1)){viewCarAssessment(c.id);toast('Liên kết thuộc phiên bản cũ. Đang mở bản hiện tại để xem.');return;}
 if(t.step==='assessment-summary'){if(carSharedActor?.canSignReward&&c.status===7)return openHrAssessmentSummary(c);return viewCarAssessment(c.id);}
 const stage=t.step.slice('assessment-'.length);
 if(assessmentWorkStage(c)===stage&&assessmentActorCan(c,stage))return assessment(c.id);
 viewCarAssessment(c.id);toast('Phiếu không còn chờ tài khoản này ở bước trong email. Đang mở hồ sơ để xem.');
};
