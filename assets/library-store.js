/* 本地个人记录。存储受限时仍可在本页使用。 */
(function(){
  'use strict';
  const key = 'guwenzi.library.v1';
  const labels = {han:'汉字',seal:'小篆',jurchen:'女真文',unicode:'Unicode',origins:'说文字源',
    evolution:'汉字演变',oracle:'甲骨文',bronze:'金文',warring:'战国文字',facsimile:'古籍对读',
    tangut:'西夏文',nushu:'女书',khitan:'契丹小字',stamp:'篆刻排版',practice:'字帖模板',
    editions:'版本对照',radicals:'说文部首',convert:'汉字转小篆',reverse:'小篆转汉字',compare:'书体对比'};
  let state = {favorites:[],recent:[],enabled:true};
  function warn(){
    $('storageHint').hidden = false;
    $('storageHint').textContent = '浏览器本地存储不可用，本次改动仅在当前页面保留。';
  }
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored) {
      for (const name of ['favorites','recent']) {
        state[name] = stored[name].filter(r => r && Object.hasOwn(labels,r.type) &&
          typeof r.text === 'string' && typeof r.hash === 'string' && r.hash.startsWith('#'+r.type));
      }
      state.enabled = stored.enabled !== false;
    }
  } catch { warn(); }
  function save(){
    try { localStorage.setItem(key,JSON.stringify(state)); }
    catch { warn(); }
  }
  function record(type,text,hash,draft){
    if (!state.enabled || !text.trim()) return;
    hash ||= '#'+type+'?q='+encodeURIComponent(text);
    state.recent = state.recent.filter(r => r.hash !== hash || r.text !== text);
    state.recent.unshift({type,text,hash,draft,time:Date.now()});
    state.recent.length = Math.min(100,state.recent.length);
    save();
  }
  function toggle(item){
    const i = state.favorites.findIndex(r => r.id === item.id);
    if (i < 0) state.favorites.unshift({...item,time:Date.now(),group:''});
    else state.favorites.splice(i,1);
    save();
  }
  function caption(id){
    return state.favorites.some(r => r.id === id) ? '★ 已收藏' : '☆ 收藏';
  }
  function button(ch){
    const cp = ch.codePointAt(0);
    return `<button type="button" class="copy-btn" data-favorite="${cp}">${caption('cp'+cp)}</button>`;
  }
  document.addEventListener('click',e => {
    const btn = e.target.closest('[data-favorite]');
    if (!btn) return;
    const cp = Number(btn.dataset.favorite), ch = String.fromCodePoint(cp);
    const kind = AncientCore.script(cp);
    const type = kind.startsWith('jurchen') ? 'jurchen' : kind || (isHanOne(ch) ? 'han' : 'unicode');
    const q = type === 'han' ? ch : AncientCore.code(cp);
    const id = 'cp'+cp;
    toggle({id,type,text:ch,hash:'#'+type+'?q='+encodeURIComponent(q)});
    document.querySelectorAll(`[data-favorite="${cp}"]`).forEach(b => b.textContent = caption(id));
  });
  function render(root,name){
    const recent = name === 'recent', items = state[name];
    const groups = [...new Set(items.map(r => r.group).filter(Boolean))];
    root.innerHTML = `<section class="search-card">
      <div class="ac-heading"><h2>${recent?'查询历史':'收藏夹'}</h2><span>仅存于当前浏览器${recent?' · 最近 100 条':''}</span></div>
      <div class="study-tools"><input type="search" id="savedQuery" placeholder="搜索文字或编码" aria-label="搜索记录">
      ${recent ? `<label><input id="tracking" type="checkbox" ${state.enabled?'checked':''}>记录历史</label>
        <button class="copy-btn" id="clearHistory">清空历史</button>` :
        `<select id="groupFilter" aria-label="筛选分组"><option value="">全部分组</option>
        ${groups.map(g => `<option>${esc(g)}</option>`).join('')}</select>`}</div>
      <div id="savedRows"></div></section>`;
    const rows = $('savedRows');
    function paint(){
      const query = $('savedQuery').value.trim().toLowerCase(), group = $('groupFilter')?.value;
      rows.innerHTML = items.map((r,i) => {
        const code = [...r.text].length === 1 ? AncientCore.code(r.text.codePointAt(0)) : '';
        if ((group && group !== r.group) || !(r.text+code+labels[r.type]+(r.draft?.result || '')).toLowerCase().includes(query)) return '';
        return `<div class="saved-item"><span>${labels[r.type]}</span>
          <a href="${esc(r.hash)}" data-open="${i}">${esc(r.text)}${r.draft?.result ? ' → '+esc(r.draft.result) : ''}</a>
          <small>${code}　${new Date(r.time).toLocaleDateString('zh-CN')}</small>
          ${recent ? '' : `<button class="copy-btn" data-group="${i}">${esc(r.group || '设置分组')}</button>`}
          <button class="copy-btn" data-remove="${i}">${recent?'删除':'取消收藏'}</button></div>`;
      }).join('') || '<p class="study-empty">暂无匹配记录</p>';
    }
    $('savedQuery').oninput = paint;
    if (recent) {
      $('tracking').onchange = e => { state.enabled = e.target.checked; save(); };
      $('clearHistory').onclick = () => {
        if (items.length && confirm('清空本机全部查询历史？收藏将保留。')) { items.length = 0; save(); paint(); }
      };
    } else $('groupFilter').onchange = paint;
    rows.onclick = e => {
      const b = e.target.closest('a,button');
      if (!b) return;
      if (b.dataset.open != null) {
        const item = items[b.dataset.open];
        if (item.draft) {
          e.preventDefault();
          AncientFinder.navigate(item.hash,item.draft);
        }
        return;
      }
      if (b.dataset.group != null) {
        const r = items[b.dataset.group];
        const group = prompt('输入分组名称，留空可移出分组',r.group);
        if (group == null) return;
        r.group = [...group.trim()].slice(0,24).join('');
        save();
        render(root,name);
      } else {
        items.splice(Number(b.dataset.remove),1);
        save();
        paint();
      }
    };
    paint();
  }
  function characters(){
    return state.favorites.filter(r=>['han','seal'].includes(r.type)).map(r=>r.text);
  }
  window.LibraryStore = {button,record,render,toggle,caption,characters};
})();
