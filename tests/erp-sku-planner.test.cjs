const test = require('node:test');
const assert = require('node:assert/strict');
const { planSkuCombinations } = require('../src/erp-sku-planner.ts');

const blank = { spec: '默认规格', group: '', single: '', stock: '' };
const dims = [
  { name: '颜色', values: '黑色\n白色' },
  { name: '套餐', values: '基础版\n标准版\n至臻版' },
];

test('creates six combinations from two explicit dimensions with no invented prices or inventory', () => {
  const result = planSkuCombinations(dims, [blank]);
  assert.equal(result.skus.length, 6);
  assert.deepEqual(result.skus[0].options, [
    { name: '颜色', value: '黑色' },
    { name: '套餐', value: '基础版' },
  ]);
  assert.ok(result.skus.every((sku) => !sku.group && !sku.single && !sku.stock));
  assert.equal(result.preserved, 0);
  assert.equal(result.removed, 1);
});

test('preserves the exact matching SKU data, even if dimension order changes', () => {
  const options = [
    { name: '颜色', value: '黑色' },
    { name: '套餐', value: '基础版' },
  ];
  const prior = { spec: 'old', options, group: '8', single: '10', stock: '5', code: 'SKU-1', image: 'ref.png' };
  const result = planSkuCombinations([...dims].reverse(), [prior]);
  assert.equal(result.preserved, 1);
  assert.equal(result.skus[0].stock, '5');
  assert.equal(result.skus[0].group, '8');
  assert.equal(result.skus[0].image, 'ref.png');
  assert.equal(result.skus[0].code, 'SKU-1');
  assert.equal(result.skus[1].stock, '');
});

test('supports a single arbitrary dimension', () => {
  const result = planSkuCombinations([{ name: '容量', values: '10L\n20L' }], []);
  assert.equal(result.skus.length, 2);
  assert.equal(result.skus[1].spec, '容量:20L');
});

test('rejects duplicate names, duplicated values, and incomplete inputs', () => {
  assert.throws(() => planSkuCombinations([{ name: '颜色', values: '黑\n 黑 ' }], []), /重复/);
  assert.throws(() => planSkuCombinations([dims[0], { name: '颜色', values: '蓝' }], []), /重复/);
  assert.throws(() => planSkuCombinations([{ name: '颜色', values: '' }], []), /同时填写/);
});

test('rejects more than 100 combinations and duplicate existing rows', () => {
  const values = Array.from({ length: 11 }, (_, index) => String(index)).join('\n');
  assert.throws(
    () => planSkuCombinations([{ name: '一', values }, { name: '二', values }], []),
    /超过 100/,
  );
  const sku = { ...blank, options: [{ name: '颜色', value: '黑色' }] };
  assert.throws(() => planSkuCombinations([dims[0]], [sku, sku]), /重复组合/);
});
