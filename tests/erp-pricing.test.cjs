const test = require('node:test');
const assert = require('node:assert/strict');
const { estimateSkuPricing } = require('../src/erp-pricing.ts');

const base = {
  cost: '4',
  shipping: '2',
  feePercent: '5',
  marginPercent: '20',
  singleMarkup: '2',
};

test('calculates sale price from cost, fees and target margin', () => {
  assert.deepEqual(estimateSkuPricing(base), { group: '8.00', single: '10.00' });
});

test('rounds upward to the next cent instead of undercutting target margin', () => {
  assert.deepEqual(
    estimateSkuPricing({ ...base, cost: '5', shipping: '0', singleMarkup: '0' }),
    { group: '6.67', single: '6.67' },
  );
});

test('accepts explicit zero fees and markup, with exact decimal arithmetic', () => {
  assert.deepEqual(
    estimateSkuPricing({
      cost: '0.10',
      shipping: '0.20',
      feePercent: '0',
      marginPercent: '0',
      singleMarkup: '0',
    }),
    { group: '0.30', single: '0.30' },
  );
});

test('refuses blank, negative, nonnumeric or excessively precise cost input', () => {
  for (const cost of ['', '-1', 'NaN', '1e2', '1.001']) {
    assert.throws(() => estimateSkuPricing({ ...base, cost }));
  }
});

test('refuses invalid target margin and zero total cost', () => {
  assert.throws(() => estimateSkuPricing({ ...base, feePercent: '60', marginPercent: '40' }));
  assert.throws(() => estimateSkuPricing({ ...base, cost: '0', shipping: '0' }));
});
