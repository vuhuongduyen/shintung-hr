const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[ch]);

// The outbox is the source for both old queued mail and new notifications.
export function notificationPayload(mail) {
  const key = String(mail.case_id || mail.caseId || mail.id || '');
  const director=key.startsWith('car-director:')||(key.startsWith('car-')&&mail.body.startsWith('總經理您好：'));
  const sign = key.startsWith('car-sign:');
  const goal = key.startsWith('goal');
  const salary = key.startsWith('salary') || /Nhắc xét tăng bậc/.test(mail.subject);
  const car = key.startsWith('car-');
  const family = car ? "'Times New Roman',Times,'Noto Serif CJK TC',serif" : "Georgia,'Times New Roman',serif";
  const fontStyle = 'font-family:' + family + ';';
  const bilingual = /[\u3400-\u9fff]/.test(mail.subject);
  const lines = mail.body.split(/\r?\n/);
  let title = mail.subject.replace(/^\[[^\]]+\]\s*/, '');
  const header = director ? '人事部' : car ? (sign ? 'NGƯỜI GIÁM SÁT CAR' : 'QUẢN LÝ CAR') : goal ? 'QUẢN LÝ MỤC TIÊU / 目標管理' : 'PHÒNG NHÂN SỰ' + (bilingual ? ' / 人事部' : '');
  const button = director ? (key.startsWith('car-director:')?'開啟報告並簽核':'開啟案件辦理') : sign ? 'MỞ PHIẾU CAR ĐỂ KÝ' : key.startsWith('car-hr-review:') ? 'MỞ PHIẾU CAR ĐỂ TRÌNH TỔNG GIÁM ĐỐC KÝ DUYỆT' : car ? (key.startsWith('car-branch:') ? 'MỞ PHIẾU CAR NHÁNH' : key.startsWith('car-stage:')&&mail.subject.startsWith('Phương án CAR')?'MỞ PHIẾU CAR':'MỞ PHIẾU ĐÁNH GIÁ CAR') : goal ? 'MỞ HỒ SƠ MỤC TIÊU / 開啟目標' : salary ? 'MỞ DANH SÁCH NHÂN VIÊN / 開啟員工名單' : 'MỞ PHIẾU ĐÁNH GIÁ' + (bilingual ? ' / 開啟評估表' : '');
  if (!car && !goal && !salary && lines[0]?.startsWith('PHÒNG NHÂN SỰ') && lines[1]) {
    lines.shift();
    title = lines.shift();
  } else if (salary && lines[0]?.startsWith('PHÒNG NHÂN SỰ')) {
    lines.shift();
  }
  // The workflow writes the destination at the end (before the HR login note).
  const index = lines.at(-1)?.startsWith('Đăng nhập bằng email được phân công.') ? lines.length - 2 : lines.length - 1;
  const destination = lines[index]?.match(/^(?:Mở [^\n]*?:\s*)?(https?:\/\/[^\s]+)$/i);
  let url;
  if (destination) {
    try {
      const parsed = new URL(destination[1]);
      if (!parsed.username && !parsed.password && parsed.pathname === '/') {
        url = parsed.href;
        lines.splice(index, 1);
      }
    } catch {}
  }
  let name = director ? '' : mail.recipient || mail.to || '';
  if (lines[0]?.startsWith('Kính gửi ')) name = lines.shift().slice(9).replace(/,$/, '');
  const paragraph = line => '<p style="' + fontStyle + 'margin:0 0 14px">' + escape(line) + '</p>';
  const copy = [];
  let rows = [];
  function flush() {
    if (!rows.length) return;
    copy.push('<table width="100%" cellpadding="10" cellspacing="0" style="' + fontStyle + 'border-collapse:collapse;margin:16px 0;font-size:16px">' + rows.join('') + '</table>');
    rows = [];
  }
  function field(label, value) {
    rows.push('<tr><th scope="row" align="left" valign="top" width="36%" style="' + fontStyle + 'border:1px solid #b7cdaa;background:#f2f6ec">' + escape(label) + '</th><td style="' + fontStyle + 'border:1px solid #b7cdaa;overflow-wrap:anywhere">' + escape(value) + '</td></tr>');
  }
  for (const line of lines) {
    if (!line.trim()) continue;
    if (url && sign && line === 'Mở phiếu và đăng nhập bằng tài khoản được phân công:') continue;
    const pair = director ? line.match(/^(案件編號|送審版本|人事部簽署人|考核人員)：(.+)$/) : line.match(/^([^:]{1,75}):\s+(.+)$/);
    if (pair) field(pair[1], pair[2]);
    else { flush(); copy.push(paragraph(line)); }
  }
  flush();
  const html = `<div ${director?'lang="zh-Hant" ':''}style="${fontStyle}padding:16px 6px;background:#f3f6ef;font-size:16px;line-height:1.55;color:#233a25">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" align="center" style="${fontStyle}max-width:700px;margin:auto;background:white;border:1px solid #b7cdaa">
<tr><td bgcolor="#295e2e" style="${fontStyle}padding:20px 24px;color:white"><strong>${escape(header)}</strong><br><strong style="${fontStyle}font-size:24px">${director?'越南 SHIN TUNG':'SHIN TUNG VIỆT NAM'}</strong></td></tr>
<tr><td bgcolor="#fbe3c4" style="${fontStyle}padding:14px 24px;color:#533a19;font-size:19px"><strong>${escape(title)}</strong></td></tr>
<tr><td style="${fontStyle}padding:22px 24px;overflow-wrap:anywhere">${name ? '<p style="' + fontStyle + 'margin:0 0 16px">Kính gửi <strong>' + escape(name) + '</strong>,</p>' : ''}${copy.join('')}
${url ? '<table role="presentation" align="center" cellspacing="0" cellpadding="0" style="' + fontStyle + 'margin:22px auto"><tr><td bgcolor="#295e2e" style="' + fontStyle + 'border-radius:5px"><a href="' + escape(url) + '" style="' + fontStyle + 'display:inline-block;padding:14px 20px;color:white;text-decoration:none;font-weight:bold">' + button + '</a></td></tr></table>' : ''}
${sign && !director ? paragraph('Vui lòng đăng nhập bằng tài khoản được phân công để xem nội dung và ký phiếu.') : ''}</td></tr></table></div>`;
  return {mime_type:'text/html', charset:'UTF-8', body:{content:html}};
}
