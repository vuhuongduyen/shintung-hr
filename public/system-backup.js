async function adminSystemBackup(){
 const panel=document.querySelector('#adminPanel');
 panel.textContent='Đang kiểm tra / 查詢中…';
 try{
  const response=await fetch('/api/system-backup',{cache:'no-store'});
  if(!response.ok)throw Error(response.status===403?'Chỉ chủ hệ thống có quyền xem bản sao. / 僅系統擁有者可檢視備份。':'Không đọc được trạng thái. / 無法讀取狀態。');
  const s=await response.json();
  if(!panel.isConnected)return;
  panel.innerHTML='<section class="panel"><div class="panelbody"><h2>Dữ liệu và tệp / 資料與附件</h2><p>Máy chủ ghi lại từng thay đổi và chuyển nhật ký sang kho tệp R2. Tác vụ kiểm tra mỗi giờ và chuyển bản mới sang Drive khi dữ liệu, tệp hoặc mã nguồn thay đổi. / 伺服器逐筆記錄異動並將記錄備份至 R2。排程每小時檢查並將有變更的資料、附件或程式備份至雲端硬碟。</p><p>'+ (s.enabled?'Ghi nhận thay đổi đã bật / 已啟用異動記錄':'Chưa bật ghi nhận thay đổi / 尚未啟用異動記錄')+'</p>'+(s.at?'<p>Thay đổi gần nhất / 最近異動：'+esc(new Date(s.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}))+' (VN)</p>':'')+'<div class="actions">'+(s.enabled?'<a class="btn" href="/api/system-backup?view=export">Tải dữ liệu và tệp / 下載資料與附件</a>':'<button type="button" id="activateSystemBackup">Bật ghi nhận thay đổi / 啟用異動記錄</button>')+(s.enabled?'<button type="button" id="prepareBackup">Tạo bản sao toàn bộ dữ liệu / 建立完整資料備份</button>':'')+' <a class="btn" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/1e1RUfAQVcNu_t8Ngcc7HhT8LQXQgw0KS">Mở thư mục sao lưu / 開啟備份資料夾</a></div></div></section>';
  if(s.latest){const p=document.createElement('p');p.textContent='Bản dữ liệu trên máy chủ / 伺服器資料備份：'+new Date(s.latest.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});panel.querySelector('.panelbody').append(p);}
  const prepare=panel.querySelector('#prepareBackup');
  if(prepare)prepare.onclick=async()=>{prepare.disabled=true;try{const r=await fetch('/api/system-backup?action=prepare',{method:'POST'});if(!r.ok)throw Error();await adminSystemBackup();}catch{prepare.disabled=false;toast('Không tạo được bản sao, hãy thử lại / 備份失敗，請重試');}};
  const button=panel.querySelector('#activateSystemBackup');
  if(button)button.onclick=async()=>{button.disabled=true;try{const r=await fetch('/api/system-backup',{method:'POST'});if(!r.ok)throw Error();await adminSystemBackup();}catch{button.disabled=false;toast('Không bật được / 啟用失敗');}};
 }catch(e){panel.textContent=e.message;}
}
rulePages.push({id:'system-backup',title:'Sao lưu toàn web / 全站備份',summary:'Dữ liệu, tệp và phiên bản mã nguồn / 資料、附件與程式版本',body:()=>'<p>Chủ hệ thống mở QUẢN TRỊ → Sao lưu để bật ghi nhận và tải dữ liệu. Sau khi bật, mỗi lần ghi thành công vào các bảng nghiệp vụ đều lưu một bản ghi thay đổi. Tệp xuất gồm các bảng, nhật ký và nội dung tệp đính kèm. Tác vụ kiểm tra mỗi giờ và chuyển bản mới khi có thay đổi. Kiểm tra bản đã chuyển và phiên bản mã nguồn trong thư mục Drive riêng. Nếu xuất lỗi do dữ liệu đang thay đổi, hãy thử lại.</p><p>系統擁有者可從「管理 → 備份」啟用異動記錄並下載資料。每次成功寫入業務資料表時皆會記錄異動。匯出檔包含資料表、異動記錄與附件內容。排程每小時檢查異動後備份。請在私人雲端資料夾確認備份與程式版本。若匯出期間資料異動，請重試。</p>'});
