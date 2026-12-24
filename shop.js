function renderShop() {
  const items = state.shopItems || [];
  const renderGroup = (list) => list.map(i => `
    <div class="item-card">
      <div><h3>${i['상품명']}</h3><p style="font-size:0.84rem; color:var(--muted); margin:6px 0;">${i['설명'] || ''}</p></div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong style="color:var(--primary);">${Number(i['가격']).toLocaleString()}알</strong>
        ${!state.isTeacher ? `<button class="btn btn-sm" onclick="handleBuyItem('${i['ID']}','${i['상품명']}',${i['가격']})">구매</button>` : ''}
      </div>
    </div>
  `).join('');

  document.getElementById('tab-shop').innerHTML = `
    <div class="card"><h2>🍭 천국의 아이들 마트 (간식)</h2><div class="grid-cards">${renderGroup(items.filter(x => x['카테고리'] === '간식'))}</div></div>
    <div class="card"><h2>🎟️ 천국의 아이들 마트 (쿠폰)</h2><div class="grid-cards">${renderGroup(items.filter(x => x['카테고리'] === '쿠폰'))}</div></div>
  `;
}

async function handleBuyItem(id, name, price) {
  if (!confirm(`[${name}]을(를) ${Number(price).toLocaleString()}알에 구매하시겠습니까?`)) return;
  const res = await api({ action: 'buyItem', itemId: id });
  alert(res.ok ? '구매 완료! 쿠폰은 [학급 경제 → 내 쿠폰함]에서 확인할 수 있습니다.' : res.error);
  await loadAllData();
}
