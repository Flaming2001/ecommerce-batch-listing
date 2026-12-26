// ERP: only merchant-confirmed facts are used for local composition.
import type { Product } from './types';

export const MAX_FACTS_LENGTH = 2000;
export const MAX_PRODUCT_NAME_LENGTH = 120;

export type ErpFacts = Pick<Product, 'erpProductName' | 'erpProductFacts' | 'brand' | 'category'>;

export function titleUnits(text: string): number {
  return Array.from(text).reduce((count, char) => count + (char.codePointAt(0)! <= 127 ? 1 : 2), 0);
}

const clean = (value: string) => value.trim().replace(/\s+/g, ' ');

export function factLines(facts: string): string[] {
  return [...new Set(facts.split(/\r?\n/).map(clean).filter(Boolean))];
}

export function buildProductBrief(data: ErpFacts): string {
  return [
    data.erpProductName?.trim() ? `产品名称：${clean(data.erpProductName)}` : '',
    data.brand?.trim() && data.brand !== '无品牌' ? `品牌：${clean(data.brand)}` : '',
    data.category?.trim() ? `类目：${clean(data.category)}` : '',
    ...factLines(data.erpProductFacts || ''),
  ].filter(Boolean).join('\n');
}

export function checkTitle(title: string): string {
  if (!title.trim()) return '标题不能为空。';
  if (/[\r\n]/.test(title)) return '标题请使用单行文字。';
  if (titleUnits(title.trim()) > 60) return '标题超过当前 60 个显示单位限制（汉字按 2 计）。';
  if (/官方|旗舰|全网第一|绝对|顶级|最佳/.test(title)) return '含有需核实或避免的宣传用词，请修改后再应用。';
  return '';
}

/** Keep the complete product name and append only whole confirmed facts that fit. */
export function composeLocalTitle(data: ErpFacts): string {
  const name = clean(data.erpProductName || '');
  if (!name) throw Error('请先填写实际产品名称。');
  if (titleUnits(name) > 60) throw Error('产品名称过长，请简化后再组合标题。');
  const used = new Set([name]);
  let result = name;
  for (const item of factLines(data.erpProductFacts || '')) {
    if (used.has(item) || result.includes(item) || /官方|旗舰|全网第一|绝对|顶级|最佳/.test(item)) continue;
    if (titleUnits(result + ' ' + item) <= 60) {
      result += ' ' + item;
      used.add(item);
    }
  }
  return result;
}
