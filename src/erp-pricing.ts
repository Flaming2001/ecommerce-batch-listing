// ERP extension: exact cent/basis-point pricing; does not set platform fees automatically.
export type PricingInput = {
  cost: string;
  shipping: string;
  feePercent: string;
  marginPercent: string;
  singleMarkup: string;
};

function parseFixed(value: string, label: string): bigint {
  const text = value.trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(text)) {
    throw new Error(`${label}须填写非负数字，最多两位小数。`);
  }
  const [whole, fraction = ''] = text.split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
}

function money(cents: bigint): string {
  return `${cents / 100n}.${(cents % 100n).toString().padStart(2, '0')}`;
}

export function estimateSkuPricing(input: PricingInput): { group: string; single: string } {
  const cost = parseFixed(input.cost, '采购成本') + parseFixed(input.shipping, '每单其他成本');
  const fee = parseFixed(input.feePercent, '预估销售费用率');
  const margin = parseFixed(input.marginPercent, '目标销售利润率');
  const markup = parseFixed(input.singleMarkup, '单买价加价');
  if (cost <= 0n) throw new Error('采购成本与其他成本合计必须大于零。');
  const denominator = 10000n - fee - margin;
  if (denominator <= 0n) throw new Error('费用率与利润率合计必须小于 100%。');
  const group = (cost * 10000n + denominator - 1n) / denominator;
  return { group: money(group), single: money(group + markup) };
}
