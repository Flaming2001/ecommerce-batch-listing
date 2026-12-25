// ERP extension: explicit, non-AI SKU combination planner. Prices and stock are never invented.
import type { Sku } from './types';

export type SkuDimensionInput = { name: string; values: string };

function clean(value: string): string {
  return value.trim().normalize('NFC');
}

function combinationKey(options: Sku['options'] = []): string {
  return JSON.stringify(options.map((option) => [clean(option.name), clean(option.value)]).sort());
}

export function planSkuCombinations(
  dimensions: SkuDimensionInput[],
  existing: Sku[],
): { skus: Sku[]; preserved: number; removed: number } {
  if (dimensions.length > 2) throw Error('当前规格编辑器最多支持两个规格维度。');
  const active = dimensions
    .map(({ name, values }) => ({
      name: clean(name),
      values: values.split(/\r?\n/).map(clean).filter(Boolean),
    }))
    .filter(({ name, values }) => name || values.length);
  if (!active.length) throw Error('请至少填写一个规格名称和对应的选项。');
  const names = new Set<string>();
  let count = 1;
  for (const dimension of active) {
    if (!dimension.name || !dimension.values.length)
      throw Error('规格名称与选项必须同时填写。');
    if (dimension.name.length > 50 || dimension.values.some((value) => value.length > 100))
      throw Error('规格名称最多 50 字，选项最多 100 字。');
    if (names.has(dimension.name)) throw Error('规格名称不能重复。');
    names.add(dimension.name);
    if (new Set(dimension.values).size !== dimension.values.length)
      throw Error(`规格「${dimension.name}」存在重复选项。`);
    count *= dimension.values.length;
    if (count > 100) throw Error('规格组合超过 100 个，请减少选项。');
  }
  const old = new Map<string, Sku>();
  for (const sku of existing) {
    const options = sku.options || [];
    if (!options.length || options.some((option) => !clean(option.name) || !clean(option.value)))
      continue;
    const key = combinationKey(options);
    if (old.has(key)) throw Error('现有规格存在重复组合，请先修正。');
    old.set(key, sku);
  }
  let combinations: { name: string; value: string }[][] = [[]];
  for (const { name, values } of active)
    combinations = combinations.flatMap((prefix) =>
      values.map((value) => [...prefix, { name, value }]),
    );
  let preserved = 0;
  const skus = combinations.map((options) => {
    const previous = old.get(combinationKey(options));
    if (previous) preserved++;
    return {
      ...(previous || { group: '', single: '', stock: '', code: '', image: '' }),
      options,
      spec: options.map(({ name, value }) => `${name}:${value}`).join(' / '),
    };
  });
  return { skus, preserved, removed: existing.length - preserved };
}
