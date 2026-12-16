(function(){
  'use strict';
  const core = AncientCore;
  const panel = $('ancientPanel'), out = $('acResults'), status = $('acStatus');
  const form = $('acForm'), input = $('acQuery'), filters = $('acFilters');
  const sections = {
    ...Study.sections,
    ...ScriptLibrary.sections,
    ...HistoryLibrary.sections,
    editions:['版本对照','按所选版本编号排列 · 缺号置后','汉字、小篆、码位或完整版本编号',['水','城','TH-X001','TH-Y001','D-07587']],
    origins:['说文字源','按字读取本地字义和注本摘录','输入一个汉字或小篆字形',['水','山','日','月']],
    seal:['小篆字典','11,328 字 · 按现代字及繁体候选检索','输入汉字、小篆原字或编码',['水','龙','城','发','U+3D000']],
    radicals:['《说文解字》540 部','按原书部序排列 · 选择部首查看所属小篆','输入部首汉字、部首原字或序号',['一','水','木','410']],
    jurchen:['女真文字典','914 字 · 51 部首 · 806 条辞典读音','输入原字、读音、数值、出处或编码',['tumən','10000','U+18E01']],
    unicode:['Unicode 编码查询','Unicode 18.0 · 单字符与码位互查','输入一个字符或 U+、0x 开头的十六进制编码',['水','𠮷','0x6C34','U+3EF5E','U+18E01']]
  };
  const files = {...ScriptLibrary.files,seal:'SealSources', jurchen:'JurchenSources', unicode:'Blocks'};
  const cache = new Map();
  let version = 0, section;

  function load(kind){
    if (!cache.has(kind)) {
      const promise = fetch(`assets/ucd/${files[kind]}.txt`).then(response => {
        if (!response.ok) throw new Error('字表请求失败');
        return response.text();
      }).then(text => {
        if (kind === 'unicode') return core.parseBlocks(text);
        if (ScriptLibrary.files[kind]) return ScriptLibrary.parse(text,kind);
        return core.parseSources(text,kind);
      })
        .catch(error => { cache.delete(kind); throw error; });
      cache.set(kind, promise);
    }
    return cache.get(kind);
  }

  function url(name, options = {}){
    const query = new URLSearchParams(options).toString();
    return '#' + name + (query ? '?' + query : '');
  }
  function link(name, options, label){
    return `<a href="${esc(url(name,options))}">${esc(label)}</a>`;
  }
  function navigate(hash, draft){
    if (location.hash !== hash || draft) {
      history.replaceState({...history.state, libraryY:scrollY}, '');
      history.pushState({draft}, '', hash);
    }
    render();
  }
  document.addEventListener('click', e => {
    document.querySelectorAll('.library-nav details[open]').forEach(d => {
      if (!d.contains(e.target) || e.target.closest('a')) d.open = false;
    });
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('.library-nav a, #ancientPanel a, #studyPanel a, #modal a');
    if (!a || !a.getAttribute('href')?.startsWith('#')) return;
    e.preventDefault();
    const [name,query] = a.hash.slice(1).split('?');
    const options = new URLSearchParams(query);
    const q = options.get('q') || '';
    const inDialog = a.closest('#modal');
    if (inDialog || (!a.closest('.ac-pager') && isDetail(name,q))) {
      return preview(a.hash);
    }
    navigate(a.hash);
  });
  document.addEventListener('keydown', e => {
    const menu = document.querySelector('.library-nav details[open]');
    if (menu && e.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  function isDetail(name,q){
    if (!q || name === 'radicals') return false;
    if (name === 'han') return isHanOne(q);
    if (Object.hasOwn(Study.sections,name)) return name === 'compare';
    return ['origins','unicode','evolution','facsimile'].includes(name) ||
      core.parseCode(q) != null || (name === 'editions' && /^[A-Z]+-/i.test(q));
  }
  function preview(hash){
    const [section,query] = hash.slice(1).split('?');
    const params = new URLSearchParams(query);
    const q = params.get('q') || '';
    document.querySelector('dialog[open]#largeGlyph')?.close();
    if (section === 'han') {
      if (CMAP[q] != null) return openDetail(CMAP[q]);
      return VariantFinder.lookup(q);
    }
    if (section === 'compare' && q) return Study.previewComparison(detailPanel('书体对比'),q,load);
    if (Object.hasOwn(Study.sections,section)) return navigate(hash);
    if (!Object.hasOwn(sections,section)) return;
    const body = detailPanel(sections[section][0] + (q ? ' · '+q : ''));
    body.innerHTML = '<form class="detail-filters"></form><p class="detail-status" role="status"></p><div></div>';
    const [filters,status,out] = body.children;
    filters.onchange = () => {
      const opts = Object.fromEntries(new FormData(filters));
      if (q) opts.q = q;
      preview(url(section,opts));
    };
    return renderContent({section,params,q,filters,status,out,active:()=>body.isConnected,dialog:true});
  }
  function routeInput(q){
    const kind = core.script(core.parseCode(q));
    if (/^(U\+|0x)/i.test(q)) preview(url('unicode',{q}));
    else if (kind) preview(url(kind === 'jurchenRadical' ? 'jurchen' : kind,{q}));
    else return false;
    return true;
  }
  function glyph(cp){
    if (!ScriptLibrary.covered(cp)) return '<small class="glyph-gap">本地字体缺字</small>';
    const kind = core.script(cp);
    return `<span class="ac-glyph ${kind}">${esc(String.fromCodePoint(cp))}</span>`;
  }
  function actions(cp){
    return `<div class="ac-actions"><button class="copy-btn" data-char="${cp}">复制原字</button>
      <button class="copy-btn" data-code="${cp}">复制编码</button>${LibraryStore.button(String.fromCodePoint(cp))}</div>`;
  }
  function detail(row, radicals){
    const {cp, han, fields:f} = row;
    const group = row.radicals.map(id => {
      const rad = radicals[id-1];
      return han ? link('seal',{rad:id},`第 ${id} 部 · ${rad.han}`)
        : link('jurchen',{rad:id},`第 ${id} 部`);
    }).join(' / ');
    const sources = [['藤花榭本','THX'],['陈昌治本','CCZ'],['祁寯藻本','QJZ'],['段玉裁注','DYC']];
    const info = han ? `<h3>对应汉字 ${esc(han)} · ${link('han',{q:han},'查汉字')}</h3>
      <p>说文部首　${group}　${link('editions',{q:han},'版本对照')}　${link('origins',{q:han},'查字源')}　${link('evolution',{q:han},'汉字演变')}</p>
      <div class="ac-sources">${sources.map(([name,key]) =>
        `<span>${name}　${esc(f['kSEAL_'+key+'Src'] || '无编号')}</span>`).join('')}</div>
      <small>版本编号仅供定位，含补充编号。对应汉字依据 Unicode 暂定映射。</small>`
      : `<h3>辞典读音　${esc(row.reading || '暂无记录')}</h3>
        <p>部首　${group}　总笔画　${row.strokes} 画</p>
        <p>文献出处　${esc(f.kJURC_Src)}${row.number ? '　数值　'+esc(row.number) : ''}</p>
        <small>NC 表示《女真文辞典》的页码和条目序号。</small>`;
    return `<article class="ac-detail"><div>${glyph(cp)}${link('unicode',{q:core.code(cp)},core.code(cp))}</div>
      <div>${info}${actions(cp)}</div></article>`;
  }
  function paginate({section,params,out}, items, card, size = 48){
    const pages = Math.ceil(items.length / size);
    const page = Math.min(pages,Math.max(1,parseInt(params.get('page'),10) || 1));
    const start = (page-1)*size;
    const pageLink = (n,label) => link(section,{...Object.fromEntries(params),page:n},label);
    const pager = pages > 1 ? `<div class="ac-pager">
      ${page > 1 ? pageLink(1,'首页') + pageLink(page-1,'上一页') : ''}
      <span>${page} / ${pages}</span>
      ${page < pages ? pageLink(page+1,'下一页') + pageLink(pages,'末页') : ''}
    </div>` : '';
    const grid = items.slice(start,start+size).map(card).join('');
    out.innerHTML = pager + `<div class="ac-grid">${grid}</div>` + pager;
  }

  function select(name, label, values, selected, allowAll = true){
    return `<label>${label}<select name="${name}">${allowAll ? '<option value="">全部</option>' : ''}${values.map(([id,text]) =>
      `<option value="${esc(id)}"${String(id) === selected ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  }
  function dictionary(data,q,{section,params,filters,out,status,paginate,dialog}){
    const {rows,radicals} = data;
    const cp = core.parseCode(q);
    const jur = section === 'jurchen';
    const traditional = c => CH[CMAP[c]]?.f || [];
    let rad = params.get('rad') || '';
    if (section === 'radicals') {
      const ids = new Set(core.sealMatches(rows,q,traditional).map(r => r.cp));
      const list = radicals.filter(r => !q || String(r.id) === q || ids.has(r.cp));
      status.textContent = list.length ? `共 ${list.length} 部` : '未匹配部首，请输入部首字或 1 至 540 的序号。';
      paginate(list, r => `<a href="#seal?rad=${r.id}">${glyph(r.cp)}<b>${esc(r.han)}部</b>
        <small>第 ${r.id} 部 · ${r.count} 字</small></a>`);
      return;
    }
    if (jur && core.script(cp) === 'jurchenRadical') {
      rad = String(cp - 0x191a0 + 1);
      q = '';
      if (!dialog) input.value = '';
    }
    if (rad && !radicals.some(r => String(r.id) === rad)) rad = '';
    const showFilters = !dialog || section !== 'seal';
    if (showFilters) {
      filters.innerHTML = select('rad','部首',radicals.map(r => [r.id,`${r.id} · ${r.han || String.fromCodePoint(r.cp)}`]),rad);
    }
    let list;
    if (jur) {
      const strokes = params.get('strokes') || '', numeric = params.get('numbers') === '1';
      const counts = [...new Set(rows.map(r => r.strokes))].sort((a,b) => a-b);
      filters.innerHTML += select('strokes','总笔画',counts.map(n => [n,n+' 画']),strokes) +
        `<label><input name="numbers" type="checkbox" value="1" ${numeric ? 'checked' : ''}>仅看数字</label>`;
      list = core.jurchenMatches(rows,q,rad,strokes,numeric);
      if (!dialog) ScriptLibrary.keyboard(data);
    } else {
      if (showFilters) filters.innerHTML += link('radicals',{},'浏览 540 部 →');
      list = core.sealMatches(rows,q,traditional).filter(r => !rad || r.radicals.includes(Number(rad)));
    }
    if (showFilters) filters.innerHTML += link(section,{},'重置');
    const via = !jur && cp != null && !core.script(cp)
      ? [...new Set(list.map(r => r.han).filter(h => h.codePointAt(0) !== cp))] : [];
    status.textContent = list.length ? `共 ${list.length} 字${via.length ? ' · 含繁体候选 '+via.join('、') : ''}`
      : '没有匹配的字，请检查输入或重置筛选。';
    if (list.length <= 4) {
      out.innerHTML = list.map(r => detail(r,radicals)).join('');
    } else {
      paginate(list, r => `<a href="${url(section,{q:core.code(r.cp)})}">${glyph(r.cp)}
        <b>${esc(r.han || r.reading || '暂无读音')}</b>
        <small>${core.code(r.cp)}${jur ? ' · '+r.strokes+' 画' : ''}</small>
        ${r.number ? '<small>数值 '+esc(r.number)+'</small>' : ''}</a>`);
    }
  }

  function unicode(blocks,q,{status,out}){
    const cp = core.parseCode(q);
    if (cp == null) {
      status.textContent = '请输入单个字符或有效的 Unicode 标量值，例如 U+6C34。';
      return;
    }
    const ch = String.fromCodePoint(cp);
    const kind = core.script(cp);
    const block = blocks.find(b => cp >= b.first && cp <= b.last);
    const target = kind === 'jurchenRadical' ? 'jurchen' : kind;
    const related = kind ? link(target,{q:ch},sections[target][0]) : isHanOne(ch)
      ? link('han',{q:ch},'查汉字') + '　' + link('seal',{q:ch},'查小篆') : '';
    status.textContent = '区块范围包含保留码位，字形显示取决于字体支持。';
    out.innerHTML = `<article class="ac-detail"><div>${glyph(cp)}${core.code(cp)}</div>
      <div><h3>${esc(block?.name || '未划分区块')}</h3>
      <p>十六进制　${core.code(cp)}　十进制　${cp}</p>${related}${actions(cp)}</div></article>`;
  }

  async function render(){
    const current = ++version;
    const [name,query] = location.hash.slice(1).split('?');
    section = Object.hasOwn(sections,name) ? name : 'han';
    const params = new URLSearchParams(query?.replace(/(\bq=u)\+/i,'$1%2B'));
    const q = (params.get('q') || '').trim().slice(0,64);
    closeDetail();
    document.querySelectorAll('.library-nav a').forEach(a => {
      if (a.hash === '#'+section) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    const study = Object.hasOwn(Study.sections,section);
    panel.hidden = section === 'han' || study;
    $('hanPanel').hidden = section !== 'han';
    $('studyPanel').hidden = !study;
    if (section === 'han') {
      if (q) {
        document.querySelector('[data-mode="smart"]').click();
        $('q').value = q;
        searchSmart(q);
      }
      return;
    }
    ++queryVersion;
    VariantFinder.leave();
    const target = study ? $('studyPanel') : panel;
    if (target.getBoundingClientRect().top < 0) target.scrollIntoView();
    if (study) {
      return Study.render(section,params,load,() => version === current);
    }
    const [title,note,hint,examples] = sections[section];
    $('acTitle').textContent = title;
    $('acNote').textContent = note;
    input.placeholder = hint;
    input.setAttribute('aria-label',title+'查询');
    input.value = q;
    $('acExamples').innerHTML = '试一试　'+examples.map(x => link(section,{q:x},x)).join('') +
      (section === 'radicals' ? link(section,{},'全部部首') : '');
    return renderContent({section,params,q,filters,out,status,active:()=>version === current});
  }

  // 页面与弹窗分别持有自己的筛选、分页和渲染目标。
  async function renderContent(view){
    const {section,params,q,filters,out,status,active} = view;
    const helpers = {...view,select,link,glyph,actions,paginate:paginate.bind(null,view)};
    filters.replaceChildren();
    out.replaceChildren();
    status.textContent = '正在读取本地字表…';
    const kind = ['radicals','editions','origins'].includes(section) ? 'seal' : section;
    try {
      const historical = Object.hasOwn(HistoryLibrary.sections,section);
      const data = historical ? await HistoryLibrary.load(section,load) : await load(kind);
      if (!active()) return;
      if (q || params.has('rad') || params.has('numbers') || params.has('strokes')) {
        const label = q || [params.has('rad') && '第 '+params.get('rad')+' 部',
          params.has('strokes') && params.get('strokes')+' 画',params.has('numbers') && '数字'].filter(Boolean).join(' · ');
        LibraryStore.record(section,label,url(section,params));
      }
      if (historical) HistoryLibrary.render(section,data,q,params,helpers);
      else if (section === 'unicode') unicode(data,q,helpers);
      else if (ScriptLibrary.files[section]) ScriptLibrary.render(section,data,q,params,helpers);
      else if (section === 'editions') Study.editions(data,q,params,helpers);
      else if (section === 'origins') await Study.origins(data,q,helpers);
      else dictionary(data,q,helpers);
    } catch (error) {
      if (!active()) return;
      status.innerHTML = '字表载入失败，请检查本地资源。 <button class="copy-btn">重试</button>';
      status.querySelector('button').onclick = () => renderContent(view);
      return;
    }
    const first = out.querySelector('.ac-glyph');
    const font = first && (ScriptLibrary.fonts[first.classList[1]] ||
      (first.matches('.seal') ? 'SealSans' : first.matches('.jurchen,.jurchenRadical') ? 'AlariJurchen' : null));
    if (font) {
      try { await document.fonts.load('48px '+font,out.querySelector('.ac-glyph').textContent); }
      catch {
        if (active()) status.textContent += ' · 专用字体载入失败，请按编码核对并刷新页面。';
      }
    }
  }

  form.onsubmit = e => {
    e.preventDefault();
    const values = new FormData(form);
    const options = {};
    for (const [key,value] of values) if (value.trim()) options[key] = value.trim();
    const hash = url(section,options);
    if (isDetail(section,options.q)) preview(hash);
    else navigate(hash);
  };
  filters.onchange = () => form.requestSubmit();
  async function copyCharacter(e){
    const btn = e.target.closest('button[data-char],button[data-code]');
    if (!btn) return;
    const cp = Number(btn.dataset.char ?? btn.dataset.code);
    const value = btn.hasAttribute('data-char') ? String.fromCodePoint(cp) : core.code(cp);
    const label = btn.textContent;
    btn.disabled = true;
    try {
      await navigator.clipboard.writeText(value);
      btn.textContent = '已复制';
    } catch {
      btn.textContent = '请手动选中复制';
    }
    setTimeout(() => { btn.disabled = false; btn.textContent = label; },1800);
  }
  out.onclick = copyCharacter;
  $('modal').addEventListener('click',copyCharacter);
  window.AncientFinder = {routeInput,navigate,preview};
  window.addEventListener('hashchange',async () => {
    // 等异步列表恢复高度后再回到原位置。
    const y = history.state?.libraryY;
    const pending = render();
    const current = version;
    await pending;
    if (current === version && y != null) window.scrollTo(0,y);
  });
  render();
})();
