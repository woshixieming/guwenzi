(function(root){
  'use strict';
  const sections = {
    tangut:['西夏文','6,177 字 · 部件编号与总笔画','输入原字、编码、数值或来源编号',['U+17000','L2008-0008','10000']],
    nushu:['女书','396 字 · 读音与《女书读本》索引','输入原字、编码、读音或页内编号',['na33','36.01','U+1B170']],
    khitan:['契丹小字','476 个码位 · 单字符索引','输入契丹小字或 Unicode 编码',['U+18B00','U+18CDA','U+18CFF']]
  };
  const files = {tangut:'TangutSources',nushu:'NushuSources',khitan:'Scripts'};
  const fonts = {tangut:'NotoTangut',nushu:'NotoNushu',khitan:'NotoKhitan'};
  function covered(cp){
    return !(cp >= 0x187f8 && cp <= 0x187ff || cp >= 0x18d09 && cp <= 0x18d20 ||
      cp >= 0x18cd6 && cp <= 0x18cda || cp === 0x18cff);
  }
  function parse(text,kind){
    const entries = new Map();
    for (const line of text.split(/\r?\n/)) {
      if (kind === 'khitan') {
        const hit = /^([A-F0-9]+)(?:\.\.([A-F0-9]+))?\s*;\s*Khitan_Small_Script\s*# Lo\b/.exec(line);
        if (hit) {
          for (let cp=parseInt(hit[1],16);cp<=parseInt(hit[2] || hit[1],16);cp++) entries.set(cp,{cp});
        }
      } else if (line.startsWith('U+')) {
        const [id,key,value] = line.split('\t');
        const cp = AncientCore.parseCode(id);
        if (AncientCore.script(cp) !== kind || !value) throw new Error('文字属性异常');
        const r = entries.get(cp) || {cp};
        if (key === 'kTGT_RSUnicode') [r.component,r.strokes] = value.split('.').map(Number);
        if (key === 'kTGT_MergedSrc' || key === 'kNSHU_DubenSrc') r.source = value;
        if (key === 'kNSHU_Reading') r.reading = value;
        if (key === 'kTGT_Numeric') r.number = value;
        entries.set(cp,r);
      }
    }
    if (entries.size !== {tangut:6177,nushu:396,khitan:476}[kind]) throw new Error('字表不完整');
    return {rows:[...entries.values()]};
  }
  function matches(rows,q,params){
    const cp = AncientCore.parseCode(q);
    const val = q.toLowerCase();
    return rows.filter(r => (!params.get('component') || r.component === Number(params.get('component'))) &&
      (!params.get('strokes') || r.strokes === Number(params.get('strokes'))) &&
      (!params.has('numbers') || r.number) && (!params.has('missing') || !covered(r.cp)) &&
      (!q || cp === r.cp || r.number === q || r.source?.toLowerCase() === val || r.reading?.toLowerCase().includes(val)));
  }
  function render(kind,{rows},q,params,{select,glyph,link,actions,paginate,filters,status,out}){
    const options = key => [...new Set(rows.map(r=>r[key]))].sort((a,b)=>a-b).map(n=>[n,n]);
    const check = (name,label) => `<label><input type="checkbox" name="${name}" value="1" ${params.has(name)?'checked':''}>${label}</label>`;
    filters.innerHTML = (kind === 'tangut' ? select('component','部件编号',options('component'),params.get('component')) +
      select('strokes','总笔画',options('strokes'),params.get('strokes')) + check('numbers','仅数字') : '') +
      (kind !== 'nushu' ? check('missing','仅本地字体缺字') : '') + link(kind,{},'重置');
    const list = matches(rows,q,params);
    status.textContent = (list.length ? `共 ${list.length} 字` : '未匹配，请检查输入或重置筛选。') +
      (kind === 'khitan' ? ' · 未提供释义和读音。U+18CFF 表示残缺或无法辨认的字。' : '');
    const info = r => kind === 'tangut' ? `部件 ${r.component} · ${r.strokes} 画${r.number?' · 数值 '+r.number:''}` :
      kind === 'nushu' ? '读音 '+r.reading : '契丹小字';
    if (list.length <= 4) {
      out.innerHTML = list.map(r=>`<article class="ac-detail"><div>${glyph(r.cp)}
        ${link('unicode',{q:AncientCore.code(r.cp)},AncientCore.code(r.cp))}</div><div>
        <h3>${esc(info(r))}</h3>${r.source ? '<p>'+(r.reading?'《女书读本》页码与条次':'来源编号')+'　'+esc(r.source)+'</p>' : ''}
        ${r.component ? link(kind,{component:r.component},'查同部件') : ''}${actions(r.cp)}</div></article>`).join('');
    } else paginate(list,r=>`<a href="#${kind}?q=${AncientCore.code(r.cp).replace('+','%2B')}">${glyph(r.cp)}
      <b>${AncientCore.code(r.cp)}</b><small>${esc(info(r))}</small></a>`);
  }

  function keyboard(data){
    const box = document.createElement('details');
    box.className = 'jurchen-keys';
    box.innerHTML = `<summary>女真文选字键盘</summary><label>按部首选字 <select aria-label="键盘部首">
      ${data.radicals.map(r=>`<option value="${r.id}">${r.id} · ${String.fromCodePoint(r.cp)}（${r.count}）</option>`).join('')}
      </select></label><div></div>`;
    const select = box.querySelector('select'), keys = box.querySelector('div');
    function show(){
      keys.innerHTML = data.rows.filter(r=>r.radicals.includes(Number(select.value))).map(r=>
        `<button type="button" title="${AncientCore.code(r.cp)} · ${esc(r.reading)}">${String.fromCodePoint(r.cp)}</button>`).join('');
    }
    select.onchange = show;
    keys.onclick = e => {
      if (e.target.tagName !== 'BUTTON') return;
      AncientFinder.preview('#jurchen?q='+encodeURIComponent(e.target.textContent));
    };
    show();
    $('acExamples').append(box);
  }
  root.ScriptLibrary = {sections,files,fonts,covered,parse,matches,render,keyboard};
})(globalThis);
