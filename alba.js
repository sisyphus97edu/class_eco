function renderAlba() {
  const period = (state.settings && state.settings['알바_기간']) || '12/7 ~ 12/24';
  const list = state.albaList || [];
  const tagClass = { '매일': 'daily', '주2회': 'biweekly', '주1회': 'weekly', '일괄지급': 'batch' };
  const container = document.getElementById('tab-alba');

  const tableHtml = `
    <table>
      <thead><tr><th>알바명</th><th>지급방식</th><th>회당/최대</th><th>인원</th><th>담당자</th><th>할 일</th>${state.isTeacher ? '<th>관리</th>' : ''}</tr></thead>
      <tbody>
        ${list.map(a => {
          const names = (a['담당자이름'] || '').split(',').map(x => x.trim()).filter(Boolean);
          const nameLinks = names.length
            ? names.map(n => `<span class="clickable-name" onclick="openAlbaStudentLog('${n}')">${n}</span>`).join(', ')
            : '<span style="color:var(--muted)">미배정</span>';
          return `<tr>
            <td style="font-weight:700;">${a['알바명']}</td>
            <td><span class="tag ${tagClass[a['지급방식']] || ''}">${a['지급방식']}</span></td>
            <td>${Number(a['회당금액']).toLocaleString()} / ${Number(a['최대금액']).toLocaleString()}알</td>
            <td>${a['인원']}명</td>
            <td>${nameLinks}</td>
            <td style="text-align:left; font-size:0.84rem;">${a['할일']}</td>
            ${state.isTeacher ? `<td><button class="btn btn-sm btn-outline" onclick='openAlbaModal(${JSON.stringify(a)})'>수정</button></td>` : ''}
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;

  if (state.isTeacher) {
    container.innerHTML = `
      <div class="card">
        <h2><span>📋 알바 배정표 (${period})</span><button class="btn btn-sm" onclick="openAlbaModal()">+ 알바 추가</button></h2>
        ${tableHtml}
      </div>
    `;
    return;
  }

  // 학생용: 나의 알바(체크) + 우리 반 알바 현황 표(친구 이름 클릭 시 활동 내역 확인)
  const myAlba = list.filter(a => String(a['담당자이메일'] || '').includes(currentUser.email) || String(a['담당자이름'] || '').includes(currentUser.name));
  container.innerHTML = `
    <div class="card">
      <h2>⭐ 나의 알바 (${period})</h2>
      <div class="grid-cards">
        ${myAlba.map(a => `
          <div class="item-card">
            <div><span class="tag ${tagClass[a['지급방식']] || ''}">${a['지급방식']}</span><h3 style="margin-top:6px;">${a['알바명']}</h3><p style="font-size:0.84rem; color:var(--muted); margin:6px 0;">${a['할일']}</p></div>
            ${a['지급방식'] !== '일괄지급'
              ? `<button class="btn btn-sm" onclick="handleCheckAlba('${a['ID']}')">오늘 알바 완료! (+${Number(a['회당금액']).toLocaleString()}알)</button>`
              : `<button class="btn btn-sm" disabled>종료일 일괄지급</button>`}
          </div>
        `).join('') || '<p style="color:var(--muted)">현재 배정된 나의 알바가 없습니다.</p>'}
      </div>
    </div>
    <div class="card">
      <h2>👥 우리 반 알바 현황 (이름 클릭 시 활동 내역 확인)</h2>
      ${tableHtml}
    </div>
  `;
}

function openAlbaStudentLog(studentName) {
  const logs = (state.albaLogs || []).filter(l => String(l['학생이름']).trim() === studentName.trim()).reverse();
  const total = logs.reduce((sum, l) => sum + Number(l['지급알'] || 0), 0);
  openCommonModal(`
    <h3>🔎 ${studentName}의 알바 활동 내역</h3>
    <p style="margin-bottom:10px; font-weight:700; color:var(--primary);">이번 회차 누적 수령액: ${total.toLocaleString()}알</p>
    <table><thead><tr><th>날짜</th><th>알바명</th><th>지급알</th></tr></thead>
    <tbody>${logs.map(l => `<tr><td>${l['날짜']}</td><td>${l['알바명']}</td><td>+${Number(l['지급알']).toLocaleString()}알</td></tr>`).join('') || '<tr><td colspan="3" style="color:var(--muted)">아직 완료 기록이 없습니다.</td></tr>'}</tbody></table>
    <div class="modal-actions"><button class="btn" onclick="closeModal('modal-common')">닫기</button></div>
  `);
}

async function handleCheckAlba(id) {
  const res = await api({ action: 'checkAlba', albaId: id });
  alert(res.ok ? `알바 완료! +${res.pay.toLocaleString()}알이 적립되었습니다.` : res.error);
  await loadAllData();
}

function openAlbaModal(a) {
  openCommonModal(`
    <h3>💼 알바 ${a ? '수정' : '추가'}</h3>
    <input type="hidden" id="alba-id" value="${a ? a.ID : ''}" />
    <div class="form-group"><label>알바명</label><input type="text" id="alba-name" value="${a ? a['알바명'] : ''}" /></div>
    <div class="form-group"><label>지급방식</label>
      <select id="alba-type">
        ${['매일','주2회','주1회','일괄지급'].map(t => `<option value="${t}" ${a && a['지급방식']===t?'selected':''}>${t}</option>`).join('')}
      </select>
    </div>
    <div class="form-group"><label>회당 금액 (알)</label><input type="number" id="alba-pay" value="${a ? a['회당금액'] : 350}" /></div>
    <div class="form-group"><label>3주 최대 금액 (알)</label><input type="number" id="alba-max" value="${a ? a['최대금액'] : 5000}" /></div>
    <div class="form-group"><label>인원</label><input type="number" id="alba-count" value="${a ? a['인원'] : 1}" /></div>
    <div class="form-group"><label>담당 학생 이름 (쉼표로 구분)</label><input type="text" id="alba-assign" value="${a ? (a['담당자이름']||'') : ''}" placeholder="예: 김민수, 이영희" /></div>
    <div class="form-group"><label>할 일</label><textarea id="alba-desc" rows="2">${a ? a['할일'] : ''}</textarea></div>
    <div class="modal-actions"><button class="btn btn-outline" onclick="closeModal('modal-common')">취소</button><button class="btn" onclick="submitSaveAlba()">저장</button></div>
  `);
}

async function submitSaveAlba() {
  const alba = {
    ID: document.getElementById('alba-id').value,
    알바명: document.getElementById('alba-name').value.trim(),
    지급방식: document.getElementById('alba-type').value,
    회당금액: Number(document.getElementById('alba-pay').value),
    최대금액: Number(document.getElementById('alba-max').value),
    인원: Number(document.getElementById('alba-count').value),
    담당자이름: document.getElementById('alba-assign').value.trim(),
    할일: document.getElementById('alba-desc').value.trim()
  };
  await api({ action: 'saveAlba', alba });
  closeModal('modal-common');
  await loadAllData();
}
