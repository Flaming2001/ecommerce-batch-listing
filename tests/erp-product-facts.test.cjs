const test = require('node:test');
const assert = require('node:assert/strict');
const { composeLocalTitle, buildProductBrief, checkTitle, titleUnits } = require('../src/erp-product-facts.ts');
const facts = { erpProductName: '蓝牙遥控器', erpProductFacts: '四向按键\n黑白两色\n四向按键', brand:'测试品牌', category:'遥控器' };
test('uses only explicit whole merchant facts in the local title', () => {
  assert.equal(composeLocalTitle(facts), '蓝牙遥控器 四向按键 黑白两色');
  assert.equal(titleUnits('AB中文'), 6);
});
test('limits display units without slicing a confirmed claim', () => {
  const actual = composeLocalTitle({ erpProductName: '遥控器', erpProductFacts: '甲'.repeat(30)+'\n黑色' });
  assert.equal(actual, '遥控器 黑色');
  assert.ok(titleUnits(actual) <= 60);
});
test('requires a name and avoids risky phrases', () => {
  assert.throws(() => composeLocalTitle({ erpProductName: ' ' }), /名称/);
  assert.equal(composeLocalTitle({ erpProductName: '耳机', erpProductFacts: '官方旗舰\n黑色' }), '耳机 黑色');
  assert.ok(checkTitle('官方旗舰耳机'));
  assert.ok(checkTitle('汉'.repeat(31)));
  assert.equal(checkTitle('蓝牙遥控器 黑色'), '');
});
test('brief includes selected facts but not other fields', () => {
  const brief = buildProductBrief({ ...facts, code: 'SECRET-CODE', stock: '98765', groupPrice:'170' });
  assert.equal(brief, '产品名称：蓝牙遥控器\n品牌：测试品牌\n类目：遥控器\n四向按键\n黑白两色');
  assert.ok(!brief.includes('SECRET-CODE') && !brief.includes('98765'));
});
