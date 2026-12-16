(function(){
  'use strict';
  const fonts = {
    kai:['楷书','LXGW WenKai Screen','霞鹜文楷',1],
    li:['隶书','MoeLi','中華民國教育部 · 教育部隶书 3.00（CC BY-ND 3.0 TW）',256],
    seal:['小篆','SealSans','Seal Sans · Ghimist'],
    xing:['行书','Zhi Mang Xing','钟齐志莽行书',8]
  };
  const red = '#ad3327';
  function canvas(width,height){
    const el = document.createElement('canvas');
    el.width = width;
    el.height = height;
    return el;
  }
  function drawCharacter(ctx,ch,family,x,y,w,h,stretch){
    ctx.save();
    ctx.font = `200px "${family}"`;
    const m = ctx.measureText(ch);
    const width = m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
    const height = m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    if (!width || !height) throw new Error('无法读取字形，请更换字体。');
    const ratio = Math.min(w/width,h/height, w/190);
    ctx.translate(x+w/2,y+h/2);
    ctx.scale(stretch?w/width:ratio,stretch?h/height:ratio);
    ctx.fillText(ch,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
      (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    ctx.restore();
  }

  function stampCanvas(config,chars){
    const el = canvas(1200,1200), ctx = el.getContext('2d');
    const circle = config.shape === 'round', white = config.ink === 'white';
    const border = Number(config.border)*10;
    ctx.fillStyle = ctx.strokeStyle = red;
    const inset = 6+border/2;
    ctx.beginPath();
    if (circle) ctx.arc(600,600,600-inset,0,Math.PI*2);
    else ctx.roundRect(inset,inset,1200-2*inset,1200-2*inset,36);
    if (white) ctx.fill();
    if (border) { ctx.lineWidth = border; ctx.stroke(); }
    if (white) ctx.globalCompositeOperation = 'destination-out';
    const pad = (circle ? 181 : 28) + border;
    const unit = 600-pad, gap = Number(config.gap)*6;
    WorkshopCore.positions(chars.length).forEach(([x,y,w,h],i)=>{
      drawCharacter(ctx,chars[i],'SealSans',pad+x*unit+gap/2,pad+y*unit+gap/2,
        w*unit-gap,h*unit-gap,true);
    });
    // 翻转已绘制的像素，避免镜像重排时字形抗锯齿边缘变化。
    if (config.mirror) {
      const mirror = canvas(el.width,el.height), target = mirror.getContext('2d');
      target.setTransform(-1,0,0,1,el.width,0);
      target.drawImage(el,0,0);
      return mirror;
    }
    return el;
  }

  function grid(ctx,x,y,s,type){
    ctx.save();
    ctx.translate(x,y);
    ctx.lineWidth = .24;
    ctx.strokeStyle = '#b46b5a';
    ctx.strokeRect(0,0,s,s);
    ctx.setLineDash([.9,.65]);
    ctx.strokeStyle = '#dca99f';
    ctx.lineWidth = .15;
    ctx.beginPath();
    const steps = type === 'nine' ? 3 : 2;
    for (let i=1;i<steps;i++) {
      const d = s*i/steps;
      ctx.moveTo(0,d); ctx.lineTo(s,d);
      ctx.moveTo(d,0); ctx.lineTo(d,s);
    }
    if (type === 'mi') {
      ctx.moveTo(0,0); ctx.lineTo(s,s);
      ctx.moveTo(0,s); ctx.lineTo(s,0);
    }
    ctx.stroke();
    ctx.restore();
  }
  function sheetCanvas(config,layout,page){
    const el = canvas(2100,2970), ctx = el.getContext('2d');
    const size = Number(config.size), [title,family,credit] = fonts[config.style];
    const left = (210-layout.columns*size)/2;
    ctx.scale(10,10);
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,210,297);
    ctx.fillStyle = red;
    ctx.font = 'bold 6px serif';
    ctx.fillText('习字帖  ·  '+title,left,18);
    ctx.fillStyle = '#66594b';
    ctx.font = '3.5px sans-serif';
    ctx.fillText('姓名 ___________     日期 ___________',124,18);
    for (let r=0;r<layout.rows;r++) {
      for (let c=0;c<layout.columns;c++) {
        const x = left+c*size, y = 27+r*size;
        grid(ctx,x,y,size,config.grid);
        const ch = layout.pages[page][r]?.[c];
        if (!ch) continue;
        const master = config.mode === 'line' && c === 0;
        if (!master && config.trace === 'blank') continue;
        ctx.fillStyle = !master && config.trace === 'red' ? '#e6a59c' : '#26201b';
        drawCharacter(ctx,ch,family,x+size*.11,y+size*.11,size*.78,size*.78,false);
      }
    }
    ctx.font = '3px sans-serif';
    ctx.fillStyle = '#76695e';
    ctx.fillText(credit,left,280);
    ctx.fillText(`${size} mm    ${page+1} / ${layout.pages.length}`,160,280);
    return el;
  }

  function imageBlob(el,type){
    return new Promise((resolve,reject) => el.toBlob(blob=>blob ? resolve(blob) : reject(new Error('图片生成失败')),type,.96));
  }
  function download(blob,name){
    const a = document.createElement('a');
    a.download = name;
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function options(values){
    return Object.entries(values).map(([v,label])=>`<option value="${v}">${label}</option>`).join('');
  }
  function render(root,name,data,draft){
    const stamp = name === 'stamp';
    const title = stamp?'篆刻排版':'书法字帖';
    const preview = stamp?'印面预览':'A4 打印预览';
    const common = stamp ? `
      <label>印文<select name="ink"><option value="red">朱文 · 红字</option><option value="white">白文 · 白字</option></select></label>
      <label>印形<select name="shape"><option value="square">方印</option><option value="round">圆印</option></select></label>
      <label>边框<input type="range" min="0" max="10" value="4" name="border"></label>
      <label>字距<input type="range" min="1" max="20" value="9" name="gap"></label>
      <label>印面边长<select name="mm"><option>20</option><option selected>30</option><option>40</option><option>50</option></select>mm</label>
      <label><input type="checkbox" name="mirror">镜像上石</label>` : `
      <label>书体<select name="style">${options(Object.fromEntries(Object.entries(fonts).map(([key,f])=>[key,f[0]])))}</select></label>
      <label>格线<select name="grid">${options({tian:'田字格',mi:'米字格',nine:'九宫格'})}</select></label>
      <label>格宽<select name="size"><option>15</option><option selected>20</option><option>25</option><option>30</option></select>mm</label>
      <label>排列<select name="mode">${options({line:'一字一行',flow:'按原文排列'})}</select></label>
      <label>练习<select name="trace">${options({red:'描红',black:'黑字',blank:'留白临写'})}</select></label>`;
    root.innerHTML = `<section class="workshop search-card">
      <div class="work-settings">
        <div class="ac-heading"><h2>${title}</h2><a href="#favorites">已存模板</a></div>
        <form id="workForm">
          <label for="workText">${stamp?'印文 · 2 至 4 字':'练习内容'}</label>
          <textarea id="workText" name="text" rows="${stamp?2:4}" placeholder="输入汉字或小篆原字"></textarea>
          <div class="work-choices" id="workFavorites"></div>
          <div class="work-controls">${common}</div>
        </form>
        <div id="workPicks"></div>
        <p class="study-note">${stamp?'印文从右向左、由上至下。三字印首字独占右列。PNG 为透明底，打印尺寸由边长控制。':
          '自动忽略标点与空格，保留换行。缺字留空，按原文排列时可整页描红。'}</p>
        <p class="study-note">打印请选择 A4、实际大小（100%），关闭页眉页脚。</p>
        <p id="workStatus" role="status"></p>
        <div class="study-tools"><button class="btn" id="workDownload">${stamp?'下载 PNG':'下载 PDF'}</button>
        <button class="copy-btn" id="workPrint">打印</button><button class="copy-btn" id="workSave">保存模板</button></div>
      </div>
      <div class="work-display"><div class="work-header"><strong>${preview}</strong><span id="workNote"></span></div>
        <div id="workCanvas"></div>
        <div id="workPages"></div>
      </div></section>`;

    const form = $('workForm'), input = $('workText'), output = $('workCanvas'), note = $('workStatus');
    const save = $('workSave'), print = $('workPrint'), file = $('workDownload'), pager = $('workPages');
    const favorites = LibraryStore.characters();
    if (favorites.length) {
      $('workFavorites').innerHTML = `<details><summary>从收藏插入单字</summary>${favorites.map(c=>
        `<button type="button" class="copy-btn">${esc(c)}</button>`).join('')}</details>`;
      $('workFavorites').onclick = e => {
        if (e.target.tagName !== 'BUTTON') return;
        input.setRangeText(e.target.textContent,input.selectionStart,input.selectionEnd,'end');
        update();
      };
    }
    input.value = draft.text ?? (stamp?'山水日月':'山水日月天地人');
    for (const field of form.elements) {
      if (!field.name || field.name === 'text' || draft[field.name] == null) continue;
      if (field.type === 'checkbox') field.checked = !!draft[field.name];
      else if (field.type !== 'select-one' || [...field.options].some(o=>o.value===draft[field.name])) field.value = draft[field.name];
    }
    let choices = {...draft.choices}, ticket = 0, page = 0;
    const picks = $('workPicks');
    function busy(value){
      save.disabled = print.disabled = file.disabled = value;
    }
    function linesFor(config,missing){
      const multi = [];
      let index = 0;
      const lines = config.text.split('\n').map(line=>[...line].filter(c=>isHanOne(c)||data.bySeal.has(c)).map(c=>{
        const i = index++, original = data.bySeal.get(c), han = original?.han || c;
        const rec = CH[CMAP[han]] || {c:han};
        let result = han;
        if (config.style === 'seal') {
          const candidates = original ? [original] : StudyCore.candidates(data,han,rec.f || []);
          const selected = candidates.find(r=>r.cp===choices[i]) || candidates[0];
          if (candidates.length>1) multi.push(`<label>第 ${i+1} 字 · ${esc(c)}
            <select data-slot="${i}">${candidates.map(r=>`<option value="${r.cp}" ${r===selected?'selected':''}>${String.fromCodePoint(r.cp)} ${esc(r.han)} · ${AncientCore.code(r.cp)}</option>`).join('')}</select></label>`);
          result = selected && String.fromCodePoint(selected.cp);
        } else if (config.style === 'li') result = lishuGlyph(rec);
        else if (lacksStyle(rec,fonts[config.style][3])) result = '';
        if (!result) missing.add(c);
        return result || '';
      }));
      picks.innerHTML = multi.join('');
      return lines;
    }
    async function update(){
      const version = ++ticket;
      const config = {...Object.fromEntries(new FormData(form)),choices:{...choices}};
      if (stamp) config.style = 'seal';
      history.replaceState({...history.state,draft:config},'');
      const item = {text:config.text,type:name,id:name+JSON.stringify(config),hash:'#'+name,draft:config};
      save.textContent = LibraryStore.caption(item.id) === '★ 已收藏'?'取消保存':'保存模板';
      save.onclick = () => { LibraryStore.toggle(item); update(); };
      busy(true);
      output.replaceChildren();
      pager.replaceChildren();
      $('workNote').textContent = '';
      const missing = new Set();
      const lines = linesFor(config,missing), chars = lines.flat();
      if (stamp && !WorkshopCore.positions(chars.length).length) {
        note.textContent = '请输入 2 至 4 个汉字或小篆原字，目前有 '+chars.length+' 字。';
        return;
      }
      if (!chars.length) { note.textContent = '请输入汉字或小篆原字。'; return; }
      note.textContent = '正在准备字形…';
      const family = fonts[config.style][1];
      const spec = `200px "${family}"`;
      const unique = [...new Set(chars.filter(Boolean))];
      const failed = new Set();
      // 限制分片并发，避免本地静态服务同时收到大量字体请求。
      let next = 0;
      async function loadChars(){
        while (next < unique.length && version === ticket && form.isConnected) {
          const ch = unique[next++];
          try {
            if (!(await document.fonts.load(spec,ch)).length) failed.add(ch);
          } catch { failed.add(ch); }
        }
      }
      await Promise.all([loadChars(),loadChars()]);
      if (version !== ticket || !form.isConnected) return;
      if (failed.size) {
        for (const ch of failed) missing.add(data.bySeal.get(ch)?.han || ch);
        for (const line of lines) line.forEach((c,i)=>{ if (failed.has(c)) line[i] = ''; });
      }
      const warning = missing.size ? '字形缺失或加载失败：'+[...missing].join('、') : '';
      if ((stamp && missing.size) || !lines.flat().some(Boolean)) {
        note.textContent = warning+'。请换字或刷新后重试。';
        return;
      }
      const layout = stamp ? null : WorkshopCore.sheet(lines,Number(config.size),config.mode);
      const count = stamp ? 1 : layout.pages.length;
      const draw = i => stamp ? stampCanvas(config,chars) : sheetCanvas(config,layout,i);
      function show(i){
        page = i;
        output.replaceChildren(draw(i));
        output.className = stamp?'stamp-preview':'sheet-preview';
        $('workNote').textContent = stamp ? config.mm+' mm · '+(config.mirror?'镜像':'正向') :
          layout.columns+' 列 × '+layout.rows+' 行';
        if (count>1) pager.innerHTML = `<button class="copy-btn" ${i===0?'disabled':''} data-step="-1">上一页</button>
          第 ${i+1} / ${count} 页 <button class="copy-btn" ${i+1===count?'disabled':''} data-step="1">下一页</button>`;
      }
      pager.onclick = e => { if (e.target.dataset.step) show(page+Number(e.target.dataset.step)); };
      try { show(Math.min(page,count-1)); }
      catch (err) { note.textContent = err.message; return; }
      busy(false);
      const summary = warning || (stamp ? '按右列在先排印 · 1200 × 1200 像素' : `共 ${chars.length} 字 · ${count} 页 · ${fonts[config.style][2]}`);
      note.textContent = summary;
      file.onclick = async () => {
        busy(true);
        try {
          if (stamp) download(await imageBlob(output.firstChild,'image/png'),'篆刻印稿.png');
          else {
            const images = [];
            for (let i=0;i<count;i++) {
              if (ticket !== version || !form.isConnected) return;
              note.textContent = `正在生成 PDF · ${i+1} / ${count}`;
              const el = draw(i);
              images.push({blob:await imageBlob(el,'image/jpeg'),width:el.width,height:el.height});
              el.width = 0;
            }
            if (ticket === version && form.isConnected) download(WorkshopCore.pdf(images),'书法字帖.pdf');
          }
          if (ticket === version) note.textContent = summary;
        } catch { if (ticket === version) note.textContent = '导出失败，请缩短内容后重试。'; }
        finally { if (ticket === version) busy(false); }
      };
      print.onclick = () => {
        const pages = document.createElement('div');
        pages.id = 'paperOutput';
        try {
          for (let i=0;i<count;i++) {
            const el = draw(i);
            if (stamp) el.style.width = config.mm+'mm';
            pages.append(el);
          }
          document.body.append(pages);
          window.addEventListener('afterprint',()=>pages.remove(),{once:true});
          window.print();
        } catch { pages.remove(); note.textContent = '无法打印，请先下载文件。'; }
      };
    }
    form.oninput = e => { if (e.target === input) { choices = {}; page = 0; } update(); };
    picks.onchange = e => { choices[e.target.dataset.slot] = Number(e.target.value); update(); };
    update();
  }
  window.Workshop = {render};
})();
