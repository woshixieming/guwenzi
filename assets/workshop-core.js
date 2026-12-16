(function(root){
  'use strict';

  // 每列从上往下，先右后左。三字印右侧一字占满整列。
  function positions(count){
    if (count === 2) return [[1,0,1,2],[0,0,1,2]];
    if (count === 3) return [[1,0,1,2],[0,0,1,1],[0,1,1,1]];
    if (count === 4) return [[1,0,1,1],[1,1,1,1],[0,0,1,1],[0,1,1,1]];
    return [];
  }

  function sheet(lines,size,mode){
    if (![15,20,25,30].includes(size)) throw new Error('无效格宽');
    const columns = Math.floor(180/size), rows = Math.floor(240/size);
    const content = [];
    for (const line of lines) {
      if (mode === 'line') {
        for (const ch of line) content.push(Array(columns).fill(ch));
      } else {
        for (let start=0;start<line.length;start+=columns) content.push(line.slice(start,start+columns));
      }
      if (!line.length) content.push([]);
    }
    const pages = [];
    for (let i=0;i<content.length;i+=rows) pages.push(content.slice(i,i+rows));
    return {columns,rows,pages};
  }

  // 仅封装当前画布的 JPEG 像素，PDF 不嵌入字体。偏移量按二进制字节累计。
  function pdf(images){
    const parts = [], offsets = [0];
    let length = 0;
    function add(data){
      parts.push(data);
      length += typeof data === 'string' ? data.length : data.size;
    }
    function object(body,stream){
      offsets.push(length);
      add(`${offsets.length-1} 0 obj\n${body}`);
      if (stream) {
        add('\nstream\n');
        add(stream);
        add('\nendstream');
      }
      add('\nendobj\n');
    }
    add('%PDF-1.4\n');
    object('<< /Type /Catalog /Pages 2 0 R >>');
    const kids = images.map((_,i)=>`${3+i*3} 0 R`).join(' ');
    object(`<< /Type /Pages /Kids [${kids}] /Count ${images.length} >>`);
    images.forEach(({blob,width,height},i)=>{
      const id = 3+i*3;
      object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Resources << /XObject << /Img ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
      object(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${blob.size} >>`,blob);
      const draw = 'q 595.276 0 0 841.89 0 0 cm /Img Do Q';
      object(`<< /Length ${draw.length} >>`,draw);
    });
    const start = length;
    add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (const offset of offsets.slice(1)) add(String(offset).padStart(10,'0')+' 00000 n \n');
    add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
    return new Blob(parts,{type:'application/pdf'});
  }
  root.WorkshopCore = {positions,sheet,pdf};
})(globalThis);
