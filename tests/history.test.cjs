const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../assets/ancient-core.js');
require('../assets/history.js');
const {collect,samples} = HistoryLibrary;
const read = file => fs.readFileSync(path.join(__dirname,'../assets',file),'utf8');
const tables = {};
for (const [kind,count] of Object.entries({oracle:1889,bronze:3459,chu:4173,clerical:5679})) {
  const table = tables[kind] = JSON.parse(read('history/'+kind+'.json'));
  assert.equal(collect({[kind]:table},kind).size,count);
  const css = read('history/css/'+kind+'.css');
  const chars = new Set();
  for (const [,first,last] of css.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)) {
    for (let n=parseInt(first,16);n<=parseInt(last||first,16);n++) chars.add(String.fromCodePoint(n));
  }
  for (const [ch,rows] of Object.entries(table)) {
    assert.ok(chars.has(ch),ch);
    assert.ok(rows.length>=1 && rows.length<=9);
    assert.ok(rows.every(([date,ref])=>typeof ref==='string' && typeof date==='string'));
  }
  for (const [,name] of css.matchAll(/\.\.\/fonts\/([\w-]+\.woff2)/g)) {
    const bytes = fs.readFileSync(path.join(__dirname,'../assets/history/fonts',name));
    assert.equal(bytes.toString('ascii',0,4),'wOF2');
    assert.equal(bytes.length,bytes.readUInt32BE(8));
  }
}
const {oracle,bronze,chu} = tables;
const water = collect({oracle},'oracle',['水']).get('水');
assert.equal(water[0].variant,1);
assert.equal(water[0].ref,'甲903 歷組');
assert.ok(collect({bronze},'bronze',[],'毛公鼎').has('一'));
const war = collect({bronze,chu},'warring');
assert.equal(war.size,4667);
assert.ok([...war.values()].flat().every(r=>r.kind==='chu' || r.date.includes('戰國')));
assert.ok(collect({bronze,chu},'warring',[],'郭店楚簡').has('水'));
assert.equal(collect({oracle},'oracle',['🙂']).size,0);
const {rows} = AncientCore.parseSources(read('ucd/SealSources.txt'),'seal');
const scans = fs.readdirSync(path.join(__dirname,'../assets/history/scans'));
for (const [id,[han,volume,,page,,x,y,,,duan]] of Object.entries(samples)) {
  assert.equal(rows.find(r=>r.fields.kSEAL_CCZSrc===id)?.han,han);
  assert.ok(scans.includes('ccz-'+(volume===1?'':volume+'-')+page+'.jpg'));
  assert.ok(x>0 && x<100 && y>0 && y<100);
  if (duan) assert.ok(scans.includes('dy-0'+duan[0]+'.jpg'));
}
assert.equal(Object.keys(samples).length,14);
assert.equal(Object.values(samples).filter(s=>s[9]).length,6);
console.log('通过：字头和字体分片范围、出处与摹形序号、器名与战国筛选、14 条陈本及 6 条段注影印定位');
