function renderBoard() {
  const s = state.settings || {};
  const todos = JSON.parse(s['오늘의할일'] || '[]');
  const dayNames = ['일','월','화','수','목','금','토'];
  const todayChar = dayNames[new Date().getDay()];
  const todayRow = (state.timetable || []).find(r => r['요일'] === todayChar);

  let ttHtml = todayRow
    ? `<table><thead><tr><th>교시</th><th>${todayChar}요일</th></tr></thead><tbody>` +
      [1,2,3,4,5,6].map(p => `<tr><th>${p}</th><td>${todayRow[p+'교시'] || '-'}</td></tr>`).join('') +
      `</tbody></table>`
    : `<p style="color:var(--muted); text-align:center; padding:20px 0;">오늘은 수업이 없습니다.</p>`;

  const mList = state.missions || [];
  document.getElementById('tab-board').innerHTML = `
    <div class="board-grid">
      <div class="card">
        <h2><span>📌 오늘의 할 일</span><button class="btn btn-sm teacher-only" onclick="addTodo()">+ 추가</button></h2>
        ${todos.map((t, i) => `
          <div class="todo-item ${t.highlight ? 'highlight' : ''}">
            <span>${t.text}</span>
            ${state.isTeacher ? `<span style="display:flex; gap:4px;">
              <button class="btn btn-sm btn-outline" onclick="toggleTodoHighlight(${i})">강조</button>
              <button class="btn btn-sm btn-danger" onclick="deleteTodo(${i})">삭제</button>
            </span>` : ''}
          </div>
        `).join('')}
      </div>

      <div class="card">
        <h2>📢 공지사항</h2>
        <div class="form-group">
          <label>오늘 공지</label>
          ${state.isTeacher
            ? `<textarea id="notice-today-edit" class="notice-box">${s['공지_오늘'] || ''}</textarea>`
            : `<div class="notice-text">${s['공지_오늘'] || '등록된 공지가 없습니다.'}</div>`}
        </div>
        <div class="form-group">
          <label>내일 공지</label>
          ${state.isTeacher
            ? `<textarea id="notice-tomorrow-edit" class="notice-box">${s['공지_내일'] || ''}</textarea>`
            : `<div class="notice-text">${s['공지_내일'] || '등록된 공지가 없습니다.'}</div>`}
        </div>
        ${state.isTeacher ? `<button class="btn btn-sm" onclick="saveNotices()">공지 저장</button>` : ''}
      </div>

      <div class="card">
        <h2>📅 오늘 시간표</h2>
        ${ttHtml}
      </div>
    </div>

    <div class="card">
      <h2><span>🎯 오늘의 미션</span><button class="btn btn-sm teacher-only" onclick="openMissionModal()">+ 미션 추가</button></h2>
      <div class="grid-cards">
        ${mList.map(m => `
          <div class="item-card">
            <div><span class="tag daily">미션</span><h3 style="margin-top:6px;">${m['제목']}</h3></div>
            <div style="font-weight:800; color:var(--primary);">보상: ${Number(m['보상알']).toLocaleString()}알</div>
          </div>
        `).join('') || '<p style="color:var(--muted)">등록된 미션이 없습니다.</p>'}
      </div>
    </div>
  `;

  const school = (state.meal && state.meal.schoolName) || s['학교명'] || '우리학교';
  document.getElementById('meal-school-title').textContent = `🍽️ 오늘의 학교급식 (${school})`;
  document.getElementById('meal-menu').textContent = (state.meal && state.meal.menu) || '급식 정보 없음';
}

async function addTodo() {
  const text = prompt('할 일을 입력하세요:');
  if (!text) return;
  const todos = JSON.parse(state.settings['오늘의할일'] || '[]');
  todos.push({ text, highlight: false });
  await api({ action: 'saveBoard', key: '오늘의할일', value: todos });
  await loadAllData();
}
async function toggleTodoHighlight(i) {
  const todos = JSON.parse(state.settings['오늘의할일'] || '[]');
  todos[i].highlight = !todos[i].highlight;
  await api({ action: 'saveBoard', key: '오늘의할일', value: todos });
  await loadAllData();
}
async function deleteTodo(i) {
  const todos = JSON.parse(state.settings['오늘의할일'] || '[]');
  todos.splice(i, 1);
  await api({ action: 'saveBoard', key: '오늘의할일', value: todos });
  await loadAllData();
}
async function saveNotices() {
  await api({ action: 'saveBoard', key: '공지_오늘', value: document.getElementById('notice-today-edit').value });
  await api({ action: 'saveBoard', key: '공지_내일', value: document.getElementById('notice-tomorrow-edit').value });
  alert('공지가 저장되었습니다.');
  await loadAllData();
}
function openMissionModal() {
  openCommonModal(`
    <h3>🎯 새 미션 등록</h3>
    <div class="form-group"><label>미션 내용</label><input type="text" id="mission-title" placeholder="예: 교실 청소 깨끗하게 하기" /></div>
    <div class="form-group"><label>보상 알</label><input type="number" id="mission-reward" placeholder="예: 100" /></div>
    <div class="modal-actions">
      <button class="btn btn-outline" onclick="closeModal('modal-common')">취소</button>
      <button class="btn" onclick="submitAddMission()">등록</button>
    </div>
  `);
}
async function submitAddMission() {
  const title = document.getElementById('mission-title').value.trim();
  const reward = Number(document.getElementById('mission-reward').value);
  if (!title || !reward) return;
  await api({ action: 'addMission', title, reward });
  closeModal('modal-common');
  await loadAllData();
}
