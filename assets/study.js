(function(){
  'use strict';
  const root = $('studyPanel');
  const sections = {convert:['汉字转小篆'], reverse:['小篆转汉字'], compare:['书体对比'],
    stamp:['篆刻排版'],practice:['书法字帖'],
    favorites:['收藏夹'], recent:['查询历史']};
  const traditional = ch => CH[CMAP[ch]]?.f || [];
  let index;
  function getIndex(data){
    return index ||= StudyCore.index(data.rows);
  }
  function remember(draft){
    history.replaceState({...history.state,draft},'');
  }
  function charLink(section,ch){
    return '#'+section+'?q='+encodeURIComponent(ch);
  }

  function converter(data,name,draft){
    const reverse = name === 'reverse';
    const example = '山川日月，天地人和。\n龙城飞将，发白如霜。';
    const sample = reverse ? StudyCore.convert(data,'山川日月，天地人和。',false,false,{},traditional).map(t=>t.result).join('') : example;
    root.innerHTML = `<section class="search-card">
      <div class="ac-heading"><h2>${sections[name][0]}</h2>
        <a href="#${reverse?'convert':'reverse'}" id="swapText">⇄ 交换输入与结果</a></div>
      <div class="study-tools">
        ${reverse ? '' : '<label>对应方式<select id="mapping"><option value="auto">繁简兼容</option><option value="strict">严格对应</option></select></label>'}
        <label>排版<select id="direction"><option value="horizontal-tb">横排</option><option value="vertical-rl">竖排 · 从右向左</option><option value="vertical-lr">竖排 · 从左向右</option></select></label>
        <label>字号<input id="size" type="range" min="24" max="88" value="48"></label>
        <label>字距<input id="spacing" type="range" min="0" max="30" value="4"></label>
        <label>行距<input id="leading" type="range" min="12" max="30" value="17"></label>
      </div>
      <div class="writing"><div><div class="study-tools"><label for="sourceText">输入原文</label>
        <button class="copy-btn" id="sampleText">试用示例</button><button class="copy-btn" id="eraseText">清空</button></div>
        <textarea id="sourceText" placeholder="在此输入或粘贴${reverse?'小篆原字符':'汉字'}，保留标点与换行"></textarea></div>
        <div><div class="study-tools"><strong>转换预览</strong><button class="copy-btn" id="copyText">复制结果</button>
        <button class="copy-btn" id="saveText"></button></div>
        <div id="converted"></div></div></div>
      <p id="conversionInfo" role="status"></p><div id="pickForms"></div>
      <div class="study-tools"><button class="copy-btn" id="toStamp">排成印章</button><button class="copy-btn" id="toSheet">制作字帖</button></div>
      <p class="study-note">${reverse?'只转换已收录的小篆字符，其他内容保留原文。':'赭色下划线表示繁体候选，红底为缺字，复制时保留原字。多形默认取首项，可逐字改选。'}点击字形可查阅出处。</p>
    </section>`;
    const source = $('sourceText'), preview = $('converted'), save = $('saveText');
    source.value = typeof draft.text === 'string' ? draft.text : '';
    const controls = ['direction','size','spacing','leading'];
    if (!reverse) controls.push('mapping');
    for (const id of controls) {
      if (draft[id] != null) $(id).value = draft[id];
    }
    let choices = {...draft.choices}, tokens, item;
    function log(){
      if (item) LibraryStore.record(name,item.text,item.hash,item.draft);
    }
    function layout(){
      preview.style.writingMode = $('direction').value;
      preview.classList.toggle('vertical',$('direction').value !== 'horizontal-tb');
      preview.classList.toggle('to-seal',!reverse);
      preview.style.fontSize = $('size').value+'px';
      preview.style.letterSpacing = $('spacing').value+'px';
      preview.style.lineHeight = $('leading').value/10;
      const settings = Object.fromEntries(controls.map(id => [id,$(id).value]));
      const text = source.value, result = tokens.map(t=>t.result).join('');
      const snapshot = {...settings,text,result,choices:{...choices}};
      remember(snapshot);
      item = {type:name,hash:'#'+name,text,draft:snapshot,id:JSON.stringify([name,text,result])};
      save.textContent = LibraryStore.caption(item.id);
      save.disabled = $('copyText').disabled = !text.trim();
    }
    function paint(){
      tokens = StudyCore.convert(data,source.value,reverse,$('mapping')?.value === 'strict',choices,traditional);
      preview.innerHTML = tokens.map(t => {
        if (!t.row) return t.missing ? `<mark>${esc(t.ch)}</mark>` : esc(t.ch);
        return `<a href="${charLink('seal',reverse?t.ch:t.result)}" class="${t.inferred?'inferred':''}" title="${esc(t.row.han)} · ${AncientCore.code(t.row.cp)}"><span>${esc(t.result)}</span></a>`;
      }).join('');
      $('pickForms').innerHTML = tokens.map((t,i) => t.options.length < 2 ? '' :
        `<fieldset><legend>第 ${i+1} 字 · ${esc(t.ch)}</legend>${t.options.map(r =>
          `<button data-index="${i}" data-pick="${r.cp}" aria-pressed="${r.cp===t.row.cp}"><span class="ac-glyph seal">${String.fromCodePoint(r.cp)}</span>${esc(r.han)} · ${AncientCore.code(r.cp)}</button>`).join('')}</fieldset>`).join('');
      $('conversionInfo').textContent = `共 ${tokens.length} 个字符　已转换 ${tokens.filter(t=>t.row).length} 字` +
        (reverse?'':`　多形 ${tokens.filter(t=>t.options.length>1).length} 字　缺字 ${tokens.filter(t=>t.missing).length} 个`);
      layout();
    }
    source.oninput = () => { choices = {}; paint(); };
    source.onchange = log;
    $('sampleText').onclick = () => { source.value = sample; choices = {}; paint(); log(); };
    $('eraseText').onclick = () => { source.value = ''; choices = {}; paint(); source.focus(); };
    controls.forEach(id => $(id).oninput = id === 'mapping' ? paint : layout);
    $('pickForms').onclick = e => {
      const b = e.target.closest('[data-pick]');
      if (!b) return;
      choices[b.dataset.index] = Number(b.dataset.pick);
      paint(); log();
    };
    save.onclick = () => { LibraryStore.toggle(item); save.textContent = LibraryStore.caption(item.id); log(); };
    $('toStamp').onclick = () => AncientFinder.navigate('#stamp',{text:item.draft.result});
    $('toSheet').onclick = () => AncientFinder.navigate('#practice',{text:item.draft.result,style:reverse?'kai':'seal'});
    $('copyText').onclick = async e => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(item.draft.result); b.textContent = '已复制'; }
      catch { b.textContent = '请手动选择预览文字复制'; }
      setTimeout(() => b.textContent = '复制结果',1800);
    };
    $('swapText').onclick = e => {
      e.preventDefault();
      log();
      const picks = {};
      if (reverse) tokens.forEach((t,i) => { if (t.row) picks[i] = t.row.cp; });
      AncientFinder.navigate(reverse?'#convert':'#reverse',{...item.draft,text:item.draft.result,choices:picks});
    };
    paint();
    document.fonts.load('48px SealSans',String.fromCodePoint(0x3d000)).catch(() => {
      if (source.isConnected) $('conversionInfo').after('小篆字体载入失败，请刷新后核对。');
    });
  }

  function compare(data,variants,draft,target = root){
    const $ = id => target.querySelector('#'+id);
    const styles = [...STYLES,['unicode-seal','Unicode 小篆','Seal Sans',true,'SealSans']];
    const selected = draft.styles || styles.map(s=>s[0]);
    target.innerHTML = `<section class="search-card">
      <div class="ac-heading"><h2>书体对比</h2><span>字形来自书法字体，历史演变请另查文献。</span></div>
      <form id="compareForm" class="search-row"><input id="compareText" aria-label="对比汉字" placeholder="输入一个或多个汉字，如山水日月" value="${esc(draft.text ?? '山水日月')}"><button class="btn">对比</button></form>
      <div class="study-tools" id="styleList">${styles.map(([cls,name]) =>
        `<label><input type="checkbox" value="${cls}" ${selected.includes(cls)?'checked':''}>${name}</label>`).join('')}</div>
      <div class="study-tools" id="matrixOptions">
        <label>排列<select id="axis"><option value="style">每行一种书体</option><option value="char">每行一个字</option></select></label>
        <label><input type="checkbox" id="pronounce" checked>拼音</label>
        <label><input type="checkbox" id="relations" checked>繁简异体</label>
        <label>字号<input type="range" min="32" max="128" value="60" id="zoom"></label>
      </div></section>
      <p class="study-note" id="compareInfo" role="status"></p><div id="matrix"></div>
      <dialog id="largeGlyph"><form method="dialog"><button class="copy-btn">关闭</button></form><div></div></dialog>`;
    const input = $('compareText'), matrix = $('matrix');
    $('axis').value = draft.axis || 'style';
    $('pronounce').checked = draft.py !== false;
    $('relations').checked = draft.related !== false;
    $('zoom').value = draft.zoom || 60;
    function cell(ch,[cls,name,src,hot,family,bit]){
      const r = CH[CMAP[ch]] || {c:ch};
      let text = ch;
      if (cls === 'unicode-seal') {
        const candidates = StudyCore.candidates(data,ch,traditional(ch));
        text = candidates.map(x=>String.fromCodePoint(x.cp)).join('');
        if (candidates.some(x=>x.han!==ch)) src += ' · 含繁体候选';
      } else {
        if (cls === 'g-song') text = r.t || ch;
        if (cls === 'g-li') text = lishuGlyph(r);
        if (cls === 'g-zhuan') {
          const source = zhuanSource(ch);
          if (source) { family = source.family; src = source.src; }
        }
        if (lacksStyle(r,bit) || (cls === 'g-seal' && !ZHUAN_SOURCES[1].coverage.has(ch))) text = '';
        if (cls === 'g-orac' && !r.p) return '<td>覆盖待核</td>';
      }
      if (!text) return '<td>未收录</td>';
      return `<td><button class="compare-cell" data-family="${esc(family)}" data-char="${esc(ch)}" title="放大${esc(name)}">
        <span style="font-family:'${esc(family)}'">${esc(text)}</span><small>${esc(src)}</small></button></td>`;
    }
    function paint(log){
      const chars = [...input.value].filter(isHanOne);
      const chosen = styles.filter(([cls]) => $('styleList').querySelector(`[value="${cls}"]`).checked);
      const current = {text:input.value,styles:chosen.map(s=>s[0]),py:$('pronounce').checked,
        related:$('relations').checked,axis:$('axis').value,zoom:$('zoom').value};
      if (target === root) remember(current);
      if (log && chars.length) LibraryStore.record('compare',current.text,'#compare',current);
      matrix.style.setProperty('--compare-size',current.zoom+'px');
      $('compareInfo').textContent = !chars.length ? '请输入汉字。' : !chosen.length ? '请至少选择一种书体。' :
        `共 ${chars.length} 字 · ${chosen.length} 种书体　点击字形放大，点击原字查字典。`;
      if (!chars.length || !chosen.length) { matrix.replaceChildren(); return; }
      const headings = chars.map(ch => {
        const record = CH[CMAP[ch]];
        const py = record?.p || variants.chars[ch]?.p || [];
        const related = new Set([...(record?.f || []).flatMap(v=>v.split('、')),...(record?.y || []),
          ...VariantCore.matches(variants,ch).filter(x=>!x.reference).map(x=>x.character)]);
        related.delete(ch);
        return `<th><a href="${charLink('han',ch)}">${esc(ch)}</a>
          ${current.py ? '<small>'+esc(py.join(' / '))+'</small>' : ''}
          ${current.related && related.size ? '<small>繁简异体 · '+esc([...related].join('、'))+'</small>' : ''}
          ${LibraryStore.button(ch)}</th>`;
      });
      const labels = chosen.map(s=>`<th>${s[1]}</th>`);
      const flipped = current.axis === 'char';
      const rows = flipped ? chars.map((ch,i)=> headings[i]+chosen.map(s=>cell(ch,s)).join(''))
        : chosen.map((s,i)=> labels[i]+chars.map(ch=>cell(ch,s)).join(''));
      matrix.innerHTML = `<table><thead><tr><th>书体对比</th>${(flipped?labels:headings).join('')}</tr></thead>
        <tbody>${rows.map(s=>'<tr>'+s+'</tr>').join('')}</tbody></table>`;
      matrix.querySelectorAll('.compare-cell').forEach(async b => {
        const spec = `60px "${b.dataset.family}"`;
        const glyph = b.querySelector('span');
        try {
          const faces = await document.fonts.load(spec,glyph.textContent);
          if (!faces.length) glyph.textContent = '未收录';
          else return;
        } catch { glyph.textContent = '字体加载失败'; }
        glyph.className = 'font-error';
        b.disabled = true;
      });
    }
    $('compareForm').onsubmit = e => { e.preventDefault(); paint(true); };
    $('matrixOptions').onchange = $('styleList').onchange = () => paint(false);
    $('zoom').oninput = e => matrix.style.setProperty('--compare-size',e.target.value+'px');
    matrix.onclick = e => {
      const cell = e.target.closest('.compare-cell');
      if (!cell) return;
      const dialog = $('largeGlyph');
      dialog.querySelector('div').innerHTML = cell.innerHTML +
        `<a href="${charLink('han',cell.dataset.char)}">查看「${esc(cell.dataset.char)}」详情</a>`;
      dialog.showModal();
    };
    paint(false);
  }

  function editions(data,q,params,{select,paginate,link,glyph,filters,status,out}){
    const books = Object.entries(StudyCore.editions);
    const edition = Object.hasOwn(StudyCore.editions,params.get('edition')) ? params.get('edition') : 'THX';
    const filter = params.get('filter'), rad = params.get('rad');
    filters.innerHTML = select('edition','排序版本',books,edition,false) +
      select('filter','范围',[['present','本版有号'],['missing','本版缺号'],['different','任一版缺号'],['multi','同字多形']],filter) +
      select('rad','部首',data.radicals.map(r=>[r.id,r.id+' · '+r.han]),rad) + link('editions',{},'重置');
    const lookup = getIndex(data);
    const list = StudyCore.versionRows(data.rows,lookup,{edition,filter,q,rad},traditional);
    status.textContent = `共 ${list.length} 条 · 编号用于定位，含补号。缺号仅表示该字段无记录。同字多形是重文候选，需核对原书。`;
    paginate(list,r => `<article class="edition-row"><a href="${charLink('seal',AncientCore.code(r.cp))}">${glyph(r.cp)}
      ${esc(r.han)} · ${AncientCore.code(r.cp)}</a><div>${books.map(([k,label]) =>
        `<p class="${k===edition?'selected':''}">${label} <b>${esc(r.fields['kSEAL_'+k+'Src'] || '—')}</b></p>`).join('')}
      ${link('origins',{q:r.han},'查字源')}　${link('facsimile',{q:AncientCore.code(r.cp)},'对读')}　${lookup.byHan.get(r.han).length>1?link('editions',{q:r.han},'同字多形'):''}</div></article>`);
    out.querySelector('.ac-grid').classList.add('edition-grid');
  }

  async function origins(data,q,{link,active,status,out}){
    const cp = AncientCore.parseCode(q);
    const ch = cp == null ? '' : String.fromCodePoint(cp);
    const han = getIndex(data).bySeal.get(ch)?.han || ch;
    if (!isHanOne(han)) {
      status.textContent = '输入单字或选择示例，查阅本地《说文解字》与注本摘录。';
      return;
    }
    const forms = new Set([han,...traditional(han).flatMap(s=>s.split('、'))]);
    for (const [i] of VI[han] || []) forms.add(CH[i].c);
    const loaded = await Promise.all([...forms].map(c=>loadDefShard(defShardOf(c))));
    if (!active()) return;
    if (loaded.includes(-1)) throw new Error('字义分片载入失败');
    const list = [...forms].filter(c=>defOf(c)?.sw?.length);
    status.textContent = list.length ? '本地摘录按原字分列，繁简异体候选需结合上下文核对。' : '本地字库暂未收录该字的说文摘录。';
    out.innerHTML = link('editions',{q:han},'查看版本对照') + '　' + link('facsimile',{q:han},'古籍对读') + '　' + link('evolution',{q:han},'汉字演变') +
      list.map(c=>`<article class="search-card"><h3>${esc(c)}　${link('han',{q:c},'查汉字')}　${LibraryStore.button(c)}</h3>
      ${defOf(c).sw.map(([book,text])=>`<p class="sw-item"><span class="sw-bk">${esc(book)}</span>${esc(text)}</p>`).join('')}</article>`).join('');
  }

  async function render(name,params,load,active){
    if (name === 'favorites' || name === 'recent') return LibraryStore.render(root,name);
    root.textContent = '正在读取本地字库…';
    try {
      const [seal,variants] = await Promise.all([load('seal'),name === 'compare' ? VariantFinder.ensure() : null]);
      if (!active()) return;
      const draft = history.state?.draft || (params.has('q') ? {text:params.get('q')} : {});
      if (name === 'compare') compare(getIndex(seal),variants,draft);
      else if (name === 'stamp' || name === 'practice') Workshop.render(root,name,getIndex(seal),draft);
      else converter(getIndex(seal),name,draft);
    } catch (error) {
      if (!active()) return;
      console.error(error);
      root.innerHTML = '工具载入失败。<button class="copy-btn">重试</button>';
      root.querySelector('button').onclick = () => render(name,params,load,active);
    }
  }
  async function previewComparison(body,text,load){
    body.textContent = '正在读取字库…';
    try {
      const [seal,variants] = await Promise.all([load('seal'),VariantFinder.ensure()]);
      if (body.isConnected) compare(getIndex(seal),variants,{text},body);
    } catch {
      if (body.isConnected) body.textContent = '字库加载失败，请关闭后重试。';
    }
  }
  window.Study = {sections,render,editions,origins,previewComparison};
})();
