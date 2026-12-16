/* 转换保留每一个输入位置，重复的同字也可选择不同写法。 */
(function(root){
  'use strict';
  const editions = {THX:'藤花榭本', CCZ:'陈昌治本', QJZ:'祁寯藻本', DYC:'段玉裁注'};
  function index(rows){
    const byHan = new Map(), bySeal = new Map();
    for (const row of rows) {
      if (!byHan.has(row.han)) byHan.set(row.han,[]);
      byHan.get(row.han).push(row);
      bySeal.set(String.fromCodePoint(row.cp),row);
    }
    return {byHan,bySeal};
  }
  function candidates(data,ch,traditional){
    const forms = new Set([ch,...traditional.flatMap(c => c.split('、'))]);
    return [...forms].flatMap(c => data.byHan.get(c) || []);
  }
  function convert(data,text,reverse,strict,choices,traditional){
    return [...text].map((ch,i) => {
      if (reverse) {
        const row = data.bySeal.get(ch);
        return {ch, result:row?.han || ch, row, options:[]};
      }
      const options = candidates(data,ch,strict ? [] : traditional(ch));
      const row = options.find(r => r.cp === choices[i]) || options[0];
      return {ch, options, row, result:row ? String.fromCodePoint(row.cp) : ch,
        missing:!row && VariantCore.isHan(ch), inferred:row && row.han !== ch};
    });
  }
  function versionRows(rows, data, {edition,filter,q,rad}, traditional){
    const key = 'kSEAL_'+edition+'Src';
    const code = q.toUpperCase();
    const matches = q && !/^[A-Z]+-/i.test(q) ? new Set(AncientCore.sealMatches(rows,q,traditional)) : null;
    const result = rows.filter(r => {
      if (rad && !r.radicals.includes(Number(rad))) return false;
      if (matches && !matches.has(r)) return false;
      if (!matches && q && !Object.keys(editions).some(k => r.fields['kSEAL_'+k+'Src'] === code)) return false;
      if (filter === 'multi') return data.byHan.get(r.han).length > 1;
      if (filter === 'missing') return !r.fields[key];
      if (filter === 'different') return Object.keys(editions).some(k => !r.fields['kSEAL_'+k+'Src']);
      if (filter === 'present') return !!r.fields[key];
      return true;
    });
    // 同一版本的序号位数固定，X、Y 补号独立排在常规编号之后。
    return result.sort((a,b) => {
      const x = a.fields[key] || '~', y = b.fields[key] || '~';
      return x < y ? -1 : x > y ? 1 : a.cp-b.cp;
    });
  }
  root.StudyCore = {index,candidates,convert,editions,versionRows};
})(globalThis);
