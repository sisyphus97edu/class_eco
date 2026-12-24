function renderEconomy() {
  const container = document.getElementById('tab-economy');

  if (state.isTeacher) {
    const pendingReqs = (state.requests || []).filter(r => r['상태'] === '대기');
    const pendingCoupons = (state.coupons || []).filter(c => c['상태'] === '승인대기');
    const students = state.students || [];

    container.innerHTML = `
      <div class="card">
        <h2>📥 알 적립 요청 승인함 (${pendingReqs.length})</h2>
        ${pendingReqs.map(r => `
          <div class="todo-item">
            <div><b>${r['학생이름']}</b> (${r['사유']}) — 요청: <b>${r['요청금액']}알</b></div>
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="number" id="appr-${r['요청ID']}" value="${r['요청금액']}" style="width:80px; padding:4px; border:1px solid var(--border); border-radius:6px;">
              <button class="btn btn-sm btn-success" onclick="handleApproveRequest('${r['요청ID']}', false)">승인</button>
              <button class="btn btn-sm btn-danger" onclick="handleApproveRequest('${r['요청ID']}', true)">반려</button>
            </div>
          </div>
        `).join('') || '<p style="color:var(--muted)">대기 중인 요청이 없습니다.</p>'}
      </div>

      <div class="card">
        <h2>🎟️ 쿠폰 사용 요청 승인함 (${pendingCoupons.length})</h2>
        ${pendingCoupons.map(c => `
          <div class="todo-item">
            <span><b>${c['학생이름']}</b> — ${c['상품명']} 사용 요청</span>
            <span style="display:flex; gap:6px;">
              <button class="btn btn-sm btn-success" onclick="handleApproveCoupon('${c['쿠폰ID']}', false)">승인</button>
              <button class="btn btn-sm btn-danger" onclick="handleApproveCoupon('${c['쿠폰ID']}', true)">반려</button>
            </span>
          </div>
        `).join('') || '<p style="color:var(--muted)">대기 중인 쿠폰 요청이 없습니다.</p>'}
      </div>

      <div class="card">
        <h2>👥 우리 반 학생별 보유 알 (이름 클릭 시 상세 내역)</h2>
        <table>
          <thead><tr><th>번호</th><th>이름</th><th>보유 알</th><th>보유 쿠폰</th></tr></thead>
          <tbody>
            ${students.map(st => {
              const cnt = (state.coupons || []).filter(c => String(c['학생이메일']).toLowerCase() === String(st['이메일']).toLowerCase() && c['상태'] === '사용가능').length;
              return `<tr>
                <td>${st['번호']}</td>
                <td><span class="clickable-name" onclick="openStudentDetail('${st['이메일']}', '${st['이름']}')">${st['이름']}</span></td>
                <td style="font-weight:800; color:var(--primary);">${Number(st['보유알']||0).toLocaleString()}알</td>
                <td>${cnt}장</td>
              </tr>`;
            }).join('') || '<tr><td colspan="4" style="color:var(--muted)">아직 로그인한 학생이 없습니다.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
    return;
  }

  // 학생용 화면
  const bal = (state.student && state.student.balance) || 0;
  const myReqs = (state.requests || []).filter(r => String(r['학생이메일']).toLowerCase() === currentUser.email.toLowerCase() && r['알림메시지']);
  const myCoupons = (state.coupons || []).filter(c => String(c['학생이메일']).toLowerCase() === currentUser.email.toLowerCase());
  const myTx = (state.transactions || []).filter(t => String(t['학생이메일']).toLowerCase() === currentUser.email.toLowerCase()).reverse();

  container.innerHTML = `
    <div class="wallet-hero">
      <div><div style="font-size:0.9rem; opacity:0.9;">내 보유 알</div><div class="balance">${bal.toLocaleString()}알</div></div>
      <button class="btn" style="background:var(--accent);" onclick="openRequestModal()">+ 알 적립 요청하기</button>
    </div>
    ${myReqs.slice(-3).reverse().map(r => `<div class="noti-banner">🔔 ${r['알림메시지']} (${r['사유']})</div>`).join('')}
    <div class="card">
      <h2>🎟️ 내 쿠폰함</h2>
      <div class="grid-cards">
        ${myCoupons.map(c => {
          const isUsed = c['상태'] === '사용완료', isPending = c['상태'] === '승인대기';
          return `<div class="coupon-card ${isUsed?'used':(isPending?'pending':'')}">
            <div><span class="tag">${c['상태']}</span><h3 style="margin-top:6px;">${c['상품명']}</h3><div style="font-size:0.8rem; color:var(--muted);">구매일: ${c['구매일']}</div></div>
            ${isUsed ? `<button class="btn btn-sm" disabled>사용 완료</button>` : isPending ? `<button class="btn btn-sm" disabled>승인 대기 중</button>` : `<button class="btn btn-sm" onclick="handleUseCoupon('${c['쿠폰ID']}','${c['상품명']}')">사용하기</button>`}
          </div>`;
        }).join('') || '<p style="color:var(--muted)">보유 중인 쿠폰이 없습니다.</p>'}
      </div>
    </div>
    <div class="card">
      <h2>📋 적립 · 지출 내역</h2>
      <table>
        <thead><tr><th>날짜</th><th>구분</th><th>금액</th><th>사유</th><th>잔액</th></tr></thead>
        <tbody>${myTx.map(t => `<tr><td>${t['날짜']}</td><td>${t['구분']}</td><td style="font-weight:700; color:${Number(t['금액'])>=0?'var(--primary)':'var(--danger)'}">${Number(t['금액'])>0?'+':''}${Number(t['금액']).toLocaleString()}알</td><td>${t['사유']}</td><td>${Number(t['잔액']).toLocaleString()}알</td></tr>`).join('')}</tbody>
      </table>
    </div>
  `;
}

function openStudentDetail(email, name) {
  const e = email.toLowerCase();
  const tx = (state.transactions || []).filter(t => String(t['학생이메일']).toLowerCase() === e).reverse();
  const cp = (state.coupons || []).filter(c => String(c['학생이메일']).toLowerCase() === e);
  openCommonModal(`
    <h3>👤 ${name} 학생 경제 상세</h3>
    <h4 style="margin:10px 0 6px;">🎟️ 보유/사용 쿠폰 (${cp.length})</h4>
    ${cp.map(c => `<div class="todo-item"><span>${c['상품명']}</span><span class="tag">${c['상태']}</span></div>`).join('') || '<p style="color:var(--muted); font-size:0.88rem;">쿠폰 없음</p>'}
    <h4 style="margin:14px 0 6px;">📋 적립 · 지출 내역</h4>
    <table><thead><tr><th>날짜</th><th>금액</th><th>사유</th></tr></thead>
    <tbody>${tx.map(t => `<tr><td>${t['날짜']}</td><td style="font-weight:700; color:${Number(t['금액'])>=0?'var(--primary)':'var(--danger)'}">${Number(t['금액'])>0?'+':''}${Number(t['금액']).toLocaleString()}알</td><td>${t['사유']}</td></tr>`).join('') || '<tr><td colspan="3">내역 없음</td></tr>'}</tbody></table>
    <div class="modal-actions"><button class="btn" onclick="closeModal('modal-common')">닫기</button></div>
  `);
}

function openRequestModal() {
  openCommonModal(`
    <h3>💰 알 적립 요청하기</h3>
    <div class="form-group"><label>요청 금액 (알)</label><input type="number" id="req-amount" /></div>
    <div class="form-group"><label>사유</label><input type="text" id="req-reason" /></div>
    <div class="modal-actions"><button class="btn btn-outline" onclick="closeModal('modal-common')">취소</button><button class="btn" onclick="submitRequestAl()">요청</button></div>
  `);
}
async function submitRequestAl() {
  const amount = Number(document.getElementById('req-amount').value);
  const reason = document.getElementById('req-reason').value.trim();
  if (!amount || !reason) return;
  await api({ action: 'requestAl', amount, reason });
  closeModal('modal-common');
  alert('요청을 보냈습니다!');
  await loadAllData();
}
async function handleApproveRequest(id, reject) {
  await api({ action: 'approveRequest', requestId: id, approvedAmount: Number(document.getElementById('appr-' + id).value), reject });
  await loadAllData();
}
async function handleUseCoupon(id, name) {
  if (!confirm(`[${name}] 쿠폰을 사용하시겠습니까?\n※ 사용 후에는 환불되지 않습니다.`)) return;
  const res = await api({ action: 'useCoupon', couponId: id });
  alert(res.ok ? (res.status === '사용완료' ? '사용 완료되었습니다!' : '승인 요청을 보냈습니다.') : res.error);
  await loadAllData();
}
async function handleApproveCoupon(id, reject) {
  await api({ action: 'approveCoupon', couponId: id, reject });
  await loadAllData();
}
