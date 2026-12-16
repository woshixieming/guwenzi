/* 释读字头与摹形分开。不能因过滤缺出处记录而改变字体的 ss01–ss08 序号。 */
(function(root){
  'use strict';
  const sections = {
    oracle:['甲骨文字典','商代甲骨 · 有著录的摹形','输入汉字、码位或著录号',['日','水','甲903','合6057']],
    bronze:['金文字典','商至战国 · 按器名或分期查找','输入汉字、器名或时代',['天','水','毛公鼎','大盂鼎']],
    warring:['战国文字','楚系简帛与战国金文','输入汉字、简帛出处或器名',['一','水','郭店楚簡','包山楚簡']],
    evolution:['汉字演变','按材料分组 · 同期可有多种写法','输入一个汉字或编码',['水','日','月','山','天','龍']],
    facsimile:['古籍对读','国家图书馆藏本 · 影印页与释文','输入字头、小篆码位或陈昌治本编号',['一','元','天','丕','水','山']]
  };
  const names = {oracle:'甲骨文',bronze:'金文',chu:'楚系简帛',clerical:'隶书'};
  const layers = {oracle:['oracle'],bronze:['bronze'],warring:['chu','bronze'],
    evolution:Object.keys(names),facsimile:[]};
  const cache = new Map();
  function source(kind){
    if (!cache.has(kind)) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'assets/history/css/'+kind+'.css';
      const fonts = new Promise((resolve,reject)=>{
        css.onload = resolve;
        css.onerror = () => reject(new Error('字形样式读取失败'));
      });
      document.head.append(css);
      const data = fetch('assets/history/'+kind+'.json').then(r=>{
        if (!r.ok) throw new Error('著录表读取失败');
        return r.json();
      });
      cache.set(kind,Promise.all([fonts,data]).then(([,rows])=>[kind,rows]).catch(err=>{
        css.remove(); cache.delete(kind); throw err;
      }));
    }
    return cache.get(kind);
  }
  async function load(name,loadUcd){
    const [records,seal] = await Promise.all([Promise.all(layers[name].map(source)),
      name==='facsimile'||name==='evolution' ? loadUcd('seal') : null]);
    return {records:Object.fromEntries(records),seal};
  }
  function collect(records,name,forms=[],keyword='',period='',material=''){
    const groups = new Map();
    for (const [kind,table] of Object.entries(records)) {
      if (material && material !== kind) continue;
      const chars = forms.length ? forms : Object.keys(table);
      for (const ch of chars) {
        if (!Object.hasOwn(table,ch)) continue;
        table[ch].forEach(([date,ref],variant)=>{
          if (!ref.trim() || (name==='warring' && kind==='bronze' && !date.includes('戰國'))) return;
          if (period && date !== period) return;
          if (keyword && !(date+ref).replace(/\s/g,'').includes(keyword.replace(/\s/g,''))) return;
          if (!groups.has(ch)) groups.set(ch,[]);
          groups.get(ch).push({kind,ch,date,ref,variant});
        });
      }
    }
    return groups;
  }
  function traditional(ch){
    return CH[CMAP[ch]]?.f?.flatMap(x=>x.split('、')) || [];
  }
  function spellings(ch){
    return [...new Set([ch,...traditional(ch),...(VI[ch] || []).map(([i])=>CH[i].c)])];
  }
  function glyph(r){
    const feature = r.variant ? `"ss0${r.variant}"` : 'normal';
    return `<span class="hist-glyph waiting" data-kind="${r.kind}" style="font-family:${r.kind};font-feature-settings:${esc(feature)}">${esc(r.ch)}</span>`;
  }
  function reveal(out){
    const queue = [...out.querySelectorAll('.hist-glyph')];
    async function worker(){
      while (queue.length) {
        const el = queue.shift();
        if (!el.isConnected) return;
        try {
          const f = await document.fonts.load('72px '+el.dataset.kind,el.textContent);
          if (!f.length) throw new Error('缺字');
          el.classList.remove('waiting');
        } catch {
          el.className = 'hist-unavailable';
          el.textContent = '摹形加载失败';
        }
      }
    }
    for (let n=0;n<3;n++) worker();
  }
  function specimen(r,link){
    const date = r.date || {oracle:'商 · 分期见著录',chu:'战国 · 楚系'}[r.kind] || '分期待核';
    return `<figure>${glyph(r)}<figcaption>${esc(date)}<br>${link(r.kind==='chu'?'warring':r.kind==='clerical'?'evolution':r.kind,
      {q:r.kind==='clerical'?r.ch:r.ref},r.ref)}</figcaption></figure>`;
  }
  function dictionary(name,records,q,params,{link,paginate,select,filters,status,out}){
    const cp = AncientCore.parseCode(q);
    const ch = cp==null ? '' : String.fromCodePoint(cp);
    const dates = [...new Set(Object.values(records.bronze || {}).flat().map(([d])=>d).filter(Boolean))].sort();
    const period = name==='bronze' ? params.get('period') : '';
    const material = name==='warring' ? params.get('material') : '';
    filters.innerHTML = (name==='bronze' ? select('period','分期',dates.map(d=>[d,d]),period) :
      name==='warring' ? select('material','材料',[['chu','楚系简帛'],['bronze','战国金文']],material) : '') + link(name,{},'全部字头');
    const one = isHanOne(ch);
    const keyword = one ? '' : q.replaceAll('简','簡').replaceAll('战','戰').replaceAll('国','國');
    const groups = collect(records,name,one?spellings(ch):[],keyword,period,material);
    const total = [...groups.values()].reduce((n,a)=>n+a.length,0);
    status.textContent = total ? `${groups.size} 个字头 · ${total} 条摹形著录　点击字头查看全部写法，出处沿用上游题记。` :
      '未匹配有出处的摹形。可以试试繁体字、器名或著录号。';
    if (one) {
      out.innerHTML = [...groups].map(([c,rows])=>`<section class="hist-group">
        <h3>${esc(c)} ${c===ch?'':'· 繁简异体候选'}　${link('evolution',{q:c},'汉字演变')}　${link('han',{q:c},'查汉字')}　${LibraryStore.button(c)}</h3>
        <div class="hist-grid">${rows.map(r=>specimen(r,link)).join('')}</div></section>`).join('');
    } else {
      paginate([...groups],([c,rows])=>`<a href="#${name}?q=${encodeURIComponent(c)}${period?'&amp;period='+encodeURIComponent(period):''}${material?'&amp;material='+encodeURIComponent(material):''}">
        ${glyph(rows[0])}<b>${esc(c)} · ${rows.length} 形</b><small>${esc(rows[0].ref)}</small></a>`,24);
    }
  }
  function evolution({records,seal},q,{link,filters,status,out}){
    const cp = AncientCore.parseCode(q || '水');
    const ch = seal.rows.find(r=>r.cp===cp)?.han || (cp!=null ? String.fromCodePoint(cp) : '');
    if (!isHanOne(ch)) {
      status.textContent = '请输入单个汉字或对应的 Unicode 编码。';
      return;
    }
    const groups = collect(records,'evolution',spellings(ch));
    if (!groups.has(ch)) groups.set(ch,[]);
    status.textContent = '各栏按材料类型展示，时代可重叠。摹形据来源字头排列，不据此判定直接演变关系。';
    out.innerHTML = [...groups].sort(([a],[b])=>Number(b===ch)-Number(a===ch)).map(([c,rows])=>{
      const seals = seal.rows.filter(r=>r.han===c);
      const trail = ['oracle','bronze','chu','seal','clerical'].map(kind=>{
        const entries = kind==='seal' ? seals.map(r=>`<figure><span class="ac-glyph seal">${String.fromCodePoint(r.cp)}</span>
          <figcaption>Seal Sans · 编码参照<br>${link('facsimile',{q:AncientCore.code(r.cp)},r.fields.kSEAL_CCZSrc || AncientCore.code(r.cp))}</figcaption></figure>`)
          : rows.filter(r=>r.kind===kind).map(r=>specimen(r,link));
        return `<div><h4>${names[kind] || '说文小篆'}</h4>${entries[0] || '<p>暂无资料</p>'}
          ${entries.length>1?`<details><summary>另 ${entries.length-1} 形</summary>${entries.slice(1).join('')}</details>`:''}</div>`;
      }).join('');
      return `<section class="hist-group"><h3>${esc(c)} · ${c===ch?'输入字头':'繁简异体候选'}　${LibraryStore.button(c)}</h3>
        <div class="hist-trail">${trail}</div><div class="study-tools">${link('han',{q:c},'现代汉字详情')}
        ${link('compare',{q:c},'书法字体对比')} ${link('origins',{q:c},'说文字源')} ${link('facsimile',{q:c},'古籍对读')}</div></section>`;
    }).join('');
  }

  // 栏位按半页由右向左计，坐标为当前扫描页上字头中心的百分比。
  const samples = {
    'C-00001':['一',1,'一上',15,'左七',20.5,29,'惟初太始，道立於一，造分天地，化成萬物。','以一说明万物的开端。',[16,'左三',36,20]],
    'C-00002':['弌',1,'一上',15,'左八',16,49,'古文一。','此条列出一的古文写法。',[17,'右一',92,34]],
    'C-00003':['元',1,'一上',15,'左九',11.5,29,'始也。从一从兀。','元在这里解释为开始。',[17,'右四',78,51]],
    'C-00004':['天',1,'一上',15,'左十',7,29,'顚也。至高無上，从一大。','从头顶引申到至高之处。',[17,'右八',59.5,31]],
    'C-00005':['丕',1,'一上',16,'右一',93,30,'大也。从一，不聲。','丕表示大。',[17,'左四',30,35]],
    'C-00006':['叓',1,'一上',16,'右二',88.5,30,'治人者也。','释为治理众人的人。',[17,'左六',21,20]],
    'C-04779':['日',4,'七上',49,'左七',20.6,29,'實也。','本条以实释日。'],
    'C-04915':['月',4,'七上',57,'右九',57,29,'闕也。','从月亮的盈亏解释月。'],
    'C-05650':['人',5,'八上',3,'左七',20.8,30,'天地之性','从天地与人的关系立说。'],
    'C-06638':['山',5,'九下',60,'左四',33.5,30,'宣也。','本条以宣释山。'],
    'C-06957':['馬',6,'十上',3,'左七',19.3,30,'怒也。','本条以怒释马。'],
    'C-07260':['火',6,'十上',20,'右三',85,30,'燬也。','从烧毁的作用解释火。'],
    'C-07886':['水',6,'十一上',55,'左七',20.8,30,'準也。','从水面平准的性质解释水。'],
    'C-08650':['龍',6,'十一下',97,'左九',10.4,30,'鱗蟲之長','将龙列为鳞虫之首。']
  };
  const volumes = {1:312888,4:312891,5:312896,6:312897};
  function scan(volume,page,column,x,y,duan=false){
    const file = duan ? 'NLC892-312002095946-313748_說文解字注_十五卷_第1冊.pdf' :
      `NLC892-312002098744-${volumes[volume]}_說文解字_十五卷_第${volume}冊.pdf`;
    const src = 'assets/history/scans/'+(duan?'dy-0'+page:'ccz-'+(volume===1?'':volume+'-')+page)+'.jpg';
    const edition = duan?'尊经书院本《说文解字注》· 1877':'陈昌治本《说文解字》· 1873';
    return `<figure><h4>${edition}</h4>
      <p>第 ${volume} 册 · PDF 第 ${page} 页 · ${column[0]}半第${column.slice(1)}栏</p>
      <a href="${src}" class="hist-page" target="_blank" rel="noopener"><img src="${src}" alt="${edition}第${page}页">
        <i style="left:${x}%;top:${y}%"></i></a>
      <figcaption>点击放大原页　<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}?page=${page}" target="_blank" rel="noopener">查看藏本来源 ↗</a></figcaption></figure>`;
  }
  function facsimile({seal},q,{link,filters,status,out}){
    const query = q || '天';
    const rows = /^C-/i.test(query) ? seal.rows.filter(r=>r.fields.kSEAL_CCZSrc===query.toUpperCase()) :
      AncientCore.sealMatches(seal.rows,query,traditional);
    filters.innerHTML = '已核样字　'+Object.values(samples).map(([c])=>link('facsimile',{q:c},c)).join('');
    status.textContent = '红框标示字头位置，半页栏次自右向左。摘录加现代标点，白话提示仅供参考。尊经书院本单独标页，不套用经韵楼本编号。';
    out.innerHTML = rows.map(r=>{
      const code = r.fields.kSEAL_CCZSrc, sample = samples[code];
      const header = `<h3>${esc(r.han)}　${esc(code || '陈本无编号')}　${link('editions',{q:r.han},'四版编号')}　${link('evolution',{q:r.han},'汉字演变')}</h3>`;
      if (!sample) return `<article class="hist-group">${header}<p>此字的影印页尚未核实。</p></article>`;
      const [,volume,book,page,column,x,y,quote,gloss,duan] = sample;
      return `<article class="hist-group">${header}<p class="hist-quote">卷${book} · 陈本节录「${quote}」</p>
        <p>${gloss}　${link('origins',{q:r.han},'查说文字源')}</p>
        <div class="hist-books">${scan(volume,page,column,x,y)}
        ${duan ? scan(1,...duan,true) : '<p>尊经书院本此条尚未核页。</p>'}</div></article>`;
    }).join('') || '<p>暂未找到对应的小篆编号，请选择上方样字。</p>';
  }
  function render(name,data,q,params,helpers){
    if (name==='facsimile') return facsimile(data,q,helpers);
    if (name==='evolution') evolution(data,q,helpers);
    else dictionary(name,data.records,q,params,helpers);
    helpers.out.insertAdjacentHTML('beforeend','<p class="study-note">据原资料字头展示数字摹形，同形或释读可能有争议。部分器名含私用字。<a href="assets/history/README.md" target="_blank" rel="noopener">来源与许可</a></p>');
    reveal(helpers.out);
  }
  root.HistoryLibrary = {sections,load,collect,render,samples};
})(globalThis);
