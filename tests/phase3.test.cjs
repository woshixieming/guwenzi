const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../assets/ancient-core.js');
require('../assets/script-library.js');
require('../assets/workshop-core.js');

const expected = {tangut:[6177,32],nushu:[396,0],khitan:[476,6]};
const search = (rows,q,params='') => ScriptLibrary.matches(rows,q,new URLSearchParams(params));
for (const [kind,file] of Object.entries(ScriptLibrary.files)) {
  const {rows} = ScriptLibrary.parse(fs.readFileSync(path.join(__dirname,'../assets/ucd',file+'.txt'),'utf8'),kind);
  assert.equal(rows.length,expected[kind][0]);
  assert.equal(search(rows,'','missing=1').length,expected[kind][1]);
  assert.ok(rows.every(r=>AncientCore.script(r.cp) === kind));
  assert.equal(search(rows,String.fromCodePoint(rows[0].cp))[0],rows[0]);
  if (kind === 'tangut') {
    assert.ok(rows.every(r=>r.component && r.strokes && r.source));
    assert.equal(search(rows,'L2008-0008','component=1&strokes=6')[0].cp,0x17000);
    assert.equal(search(rows,'','numbers=1').length,15);
  } else if (kind === 'nushu') {
    assert.ok(rows.every(r=>r.reading && r.source));
    assert.equal(search(rows,'36.02')[0].reading,'na33');
  } else {
    assert.equal(search(rows,'U+18CFF').length,1);
    assert.equal(search(rows,'U+18CDB').length,0);
  }
}

const {sheet,positions} = WorkshopCore;
assert.deepEqual(positions(3),[[1,0,1,2],[0,0,1,1],[0,1,1,1]]);
assert.deepEqual(positions(4),[[1,0,1,1],[1,1,1,1],[0,0,1,1],[0,1,1,1]]);
assert.equal(positions(2).length,2);
assert.equal(positions(5).length,0);
for (const size of [15,20,25,30]) {
  const source = [...'天地山水日月'.repeat(30)];
  for (const mode of ['line','flow']) {
    const {columns,rows,pages} = sheet([source],size,mode);
    assert.ok(rows*size<=240 && columns*size<=180);
    assert.ok(pages.every(p=>p.length<=rows && p.every(row=>row.length<=columns)));
    assert.deepEqual(mode === 'line'?pages.flat().map(r=>r[0]):pages.flat(2),source);
  }
}
assert.deepEqual(sheet([['山'],[],['水']],20,'flow').pages[0],[['山'],[],['水']]);
console.log('通过：三种文字编码、来源、字形覆盖与检索，二至四字印序及 A4 格宽、换行与分页');
