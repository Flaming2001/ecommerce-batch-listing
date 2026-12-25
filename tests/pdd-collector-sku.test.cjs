const test = require('node:test');
const assert = require('node:assert/strict');
const { matchCollectedSkuRows } = require('../electron/pdd-collector-sku.ts');

const headers = ['颜色', '版本', '当前库存', '拼单价（元）'];
const row = (color, version) => ({ cells: [{ text: color }, { text: version }] });
const response = (color, version) => ({
  spec: [
    { parent_name: '颜色', spec_name: color },
    { parent_name: '版本', spec_name: version },
  ],
});

test('matches a fixed color dimension even when only version is discovered as an input', () => {
  const result = matchCollectedSkuRows(
    headers,
    [row('示例黑色【双核】', '标准版')],
    ['版本'],
    [response('示例黑色【双核】', '标准版')],
  );
  assert.deepEqual(result, [
    {
      options: [
        { name: '颜色', value: '示例黑色【双核】' },
        { name: '版本', value: '标准版' },
      ],
      responseIndex: 0,
    },
  ]);
});

test('handles wrapped display text and matches rows regardless of response order', () => {
  const result = matchCollectedSkuRows(
    headers,
    [row('示例黑\n色', '标准版'), row('示例白色', '标准版')],
    ['版本'],
    [response('示例白色', '标准版'), response('示例黑色', '标准版')],
  );
  assert.deepEqual(result.map((r) => r.responseIndex), [1, 0]);
  assert.equal(result[0].options[0].value, '示例黑色');
});

test('does not guess an unmatched specification value even for one SKU', () => {
  assert.throws(
    () =>
      matchCollectedSkuRows(
        headers,
        [row('示例红色', '标准版')],
        ['版本'],
        [response('示例黑色', '标准版')],
      ),
    /未能唯一对应/,
  );
});

test('rejects duplicate normalized responses and reused matches', () => {
  assert.throws(
    () =>
      matchCollectedSkuRows(
        headers,
        [row('黑色', '标准版'), row('黑 色', '标准版')],
        ['版本'],
        [response('黑色', '标准版'), response('黑 色', '标准版')],
      ),
    /重复/,
  );
  assert.throws(
    () =>
      matchCollectedSkuRows(
        headers,
        [row('黑色', '标准版'), row('黑色', '标准版')],
        ['版本'],
        [response('黑色', '标准版'), response('白色', '标准版')],
      ),
    /未能唯一对应/,
  );
});

test('refuses missing or ambiguous headers, inconsistent dimensions, and extra page names', () => {
  const rows = [row('黑色', '标准版')];
  const captured = [response('黑色', '标准版')];
  assert.throws(() => matchCollectedSkuRows(['版本'], rows, [], captured), /规格列/);
  assert.throws(
    () => matchCollectedSkuRows(['颜色', '颜色', '版本'], rows, [], captured),
    /规格列/,
  );
  assert.throws(() => matchCollectedSkuRows(headers, rows, ['容量'], captured), /类型不一致/);
  assert.throws(
    () =>
      matchCollectedSkuRows(
        headers,
        [...rows, row('白色', '标准版')],
        [],
        [captured[0], { spec: [{ parent_name: '颜色', spec_name: '白色' }] }],
      ),
    /维度不一致/,
  );
});

test('handles a single default SKU with no specification dimensions', () => {
  assert.deepEqual(
    matchCollectedSkuRows(['当前库存'], [{ cells: [{ text: '1' }] }], [], [{ spec: [] }]),
    [{ options: [], responseIndex: 0 }],
  );
});
