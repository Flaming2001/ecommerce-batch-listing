import type { Product } from './types';
export function planDraft(p: Pick<Product, 'skus'|'main'|'detail'|'erpProductFacts'>) {
  const facts = [...new Set((p.erpProductFacts || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean))];
  const rows = p.skus.map(s => ({
    label: s.options?.map(o => o.value.trim()).filter(Boolean).join(' / ') || s.spec || '单规格',
    group: s.group, single: s.single, stock: s.stock, image: !!s.image
  }));
  const total = rows.length && rows.every(r => /^\d+$/.test(r.stock)) ? rows.reduce((n,r) => n + Number(r.stock), 0) : null;
  const shots = ['产品全貌','核心卖点','使用场景','外观细节','操作展示','款式选择','功能总览','使用步骤','结构细节','适用范围','产品参数','购买须知'].map((subject,i) => ({
    slot: i === 0 ? '主图' : i < 6 ? '副图 ' + i : '详情 ' + (i-5),
    subject: subject + (i === 1 && facts.length ? ' · ' + facts[0] : ''),
    ready: !!(i < 6 ? p.main[i] : p.detail[i-6])
  }));
  rows.forEach(r => shots.push({ slot: '规格图', subject: r.label, ready: r.image }));
  return { rows, shots, total, facts };
}
