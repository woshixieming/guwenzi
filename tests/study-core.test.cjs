const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
require('../assets/variant-core.js');
require('../assets/ancient-core.js');
require('../assets/study-core.js');

const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const chars = vm.runInNewContext(read('data.js')+'\nHANZI.chars');
const forms = new Map(chars.map(r=>[r.c,r.f]));
const trad = ch => forms.get(ch) || [];
const {rows} = AncientCore.parseSources(read('assets/ucd/SealSources.txt'),'seal');
const data = StudyCore.index(rows);
const convert = (text,reverse=false,strict=false,picks={}) => StudyCore.convert(data,text,reverse,strict,picks,trad);
const output = tokens => tokens.map(t=>t.result).join('');
const mixed = '发城城，龙\n𠮷🙂';
const picks = {1:0x3f8a4,2:0x3f8a3};
const result = convert(mixed,false,false,picks);
assert.equal(result[0].options.length,2);
assert.equal(result[1].row.cp,0x3f8a4);
assert.equal(result[2].row.cp,0x3f8a3);
assert.equal(result[4].inferred,true);
assert.equal(result[6].missing,true);
assert.equal(output(convert('龙',false,true)),'龙');
assert.equal(output(result).slice(-5),'\n𠮷🙂');
assert.equal(output(convert(output(result),true)).slice(1),'城城，龍\n𠮷🙂');
const all = rows.map(r=>String.fromCodePoint(r.cp)).join('');
const reversed = convert(all,true);
assert.equal(output(reversed),rows.map(r=>r.han).join(''));
assert.equal(output(convert(output(reversed),false,true,rows.map(r=>r.cp))),all);

const list = (options={}) => StudyCore.versionRows(rows,data,{edition:'THX',q:'',...options},trad);
for (const [edition,count] of Object.entries({THX:11328,CCZ:11090,QJZ:10703,DYC:10683})) {
  const items = list({edition,filter:'present'});
  assert.equal(items.length,count);
  assert.equal(list({edition,filter:'missing'}).length,11328-count);
  const values = items.map(r=>r.fields['kSEAL_'+edition+'Src']);
  assert.deepEqual(values,values.slice().sort());
}
assert.equal(list({filter:'multi'}).length,192);
assert.equal(list({filter:'multi',q:'城'}).length,2);
assert.equal(list({rad:'410'}).length,524);
for (const q of ['TH-X001','th-y001','D-07587','C-07886','K-07613']) assert.equal(list({q}).length,1);
assert.equal(list({q:'TH-Y001'})[0].cp,0x3d007);
assert.equal(list({q:'D-07587',rad:410})[0].han,'水');
assert.ok(list({filter:'different'}).every(r=>Object.keys(StudyCore.editions).some(k=>!r.fields['kSEAL_'+k+'Src'])));
console.log('通过：11,328 字保留选形往返、繁简和缺字、四版本编号与缺项、部首及多形筛选');
