/* Unicode 18 原始属性表。保留同字多个码位、同一小篆的多个部首。 */
(function(root){
  'use strict';

  function parseCode(input){
    const q = input.trim();
    const hex = /^(?:U\+|0x)([0-9a-f]{1,6})$/i.exec(q);
    const n = hex ? parseInt(hex[1], 16) : [...q].length === 1 ? q.codePointAt(0) : NaN;
    return n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? n : null;
  }

  function code(n){
    return 'U+' + n.toString(16).toUpperCase().padStart(4, '0');
  }

  function script(n){
    if ((n >= 0x17000 && n <= 0x187ff) || (n >= 0x18d00 && n <= 0x18d20)) return 'tangut';
    if (n >= 0x1b170 && n <= 0x1b2fb) return 'nushu';
    if ((n >= 0x18b00 && n <= 0x18cda) || n === 0x18cff) return 'khitan';
    if (n >= 0x3d000 && n <= 0x3fc3f) return 'seal';
    if (n >= 0x18e00 && n <= 0x19191) return 'jurchen';
    if (n >= 0x191a0 && n <= 0x191d2) return 'jurchenRadical';
    return '';
  }

  function parseBlocks(text){
    const blocks = [];
    for (const line of text.split(/\r?\n/)) {
      const match = /^([0-9A-F]+)\.\.([0-9A-F]+);\s*(.+)$/.exec(line);
      if (match) blocks.push({first:parseInt(match[1],16), last:parseInt(match[2],16), name:match[3]});
    }
    if (!blocks.length) throw new Error('区块表为空');
    return blocks;
  }

  function parseSources(text, kind){
    const seal = kind === 'seal';
    const entries = new Map();
    const radicals = new Map();
    for (const line of text.split(/\r?\n/)) {
      if (!line || line.startsWith('#')) continue;
      const [id, key, value] = line.split('\t');
      const cp = parseCode(id);
      if (script(cp) !== kind || !value) throw new Error('字表记录错误');
      if (!entries.has(cp)) entries.set(cp, {cp, fields:Object.create(null)});
      entries.get(cp).fields[key] = value;
    }
    const rows = [...entries.values()];
    if (rows.length !== (seal ? 11328 : 914)) throw new Error('字表数量不完整');
    for (const item of rows) {
      const f = item.fields;
      if (seal) {
        item.han = String.fromCodePoint(parseInt(f.kSEAL_MCJK,16));
      } else {
        item.reading = f.kJURC_NCReading || '';
        item.number = f.kJURC_Numeric;
      }
      const groups = seal ? f.kSEAL_Rad.split(' ') : [f.kJURC_RSUnicode];
      item.radicals = groups.map(group => {
        const [no, value] = group.split('.');
        const id = Number(no);
        const cp = seal ? parseInt(value,16) : 0x191a0 + id - 1;
        if (!seal) item.strokes = Number(value);
        if (!radicals.has(id)) radicals.set(id, {id, cp, count:0});
        radicals.get(id).count++;
        return id;
      });
    }
    if (radicals.size !== (seal ? 540 : 51)) throw new Error('部首数量不完整');
    // 双部首记录可能早于第二个部首本身。
    if (seal) for (const r of radicals.values()) r.han = entries.get(r.cp).han;
    return {rows, radicals:[...radicals.values()].sort((a,b) => a.id - b.id)};
  }

  function sealMatches(rows, q, traditional){
    if (!q) return rows;
    const cp = parseCode(q);
    if (cp == null) return [];
    if (script(cp) === 'seal') return rows.filter(r => r.cp === cp);
    const han = String.fromCodePoint(cp);
    const forms = new Set([han, ...traditional(han)]);
    return rows.filter(r => forms.has(r.han));
  }

  function jurchenMatches(rows, q, radical, strokes, numeric){
    const cp = parseCode(q);
    const reading = q.toLowerCase().normalize();
    return rows.filter(r => (!radical || r.radicals.includes(Number(radical))) &&
      (!strokes || r.strokes === Number(strokes)) && (!numeric || r.number != null) &&
      (!q || cp === r.cp || r.number === q || r.reading.normalize().toLowerCase().includes(reading) ||
       r.fields.kJURC_Src.toLowerCase() === reading));
  }

  root.AncientCore = {parseCode, code, script, parseBlocks, parseSources, sealMatches, jurchenMatches};
})(globalThis);
