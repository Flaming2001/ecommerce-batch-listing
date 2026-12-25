// ERP extension: optional manual estimate for a single Pinduoduo SKU.
import { useState } from 'react';
import { estimateSkuPricing, type PricingInput } from './erp-pricing';
import type { Sku } from './types';

const pricingFields: { key: keyof PricingInput; label: string }[] = [
  { key: 'cost', label: '采购成本（元）' },
  { key: 'shipping', label: '每单其他成本（元）' },
  { key: 'feePercent', label: '预估销售费用率（%）' },
  { key: 'marginPercent', label: '目标销售利润率（%）' },
  { key: 'singleMarkup', label: '单买价加价（元）' },
];

export function ErpPricingPanel({
  skus,
  disabled,
  onChange,
}: {
  skus: Sku[];
  disabled: boolean;
  onChange: (skus: Sku[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState<PricingInput>({
    cost: '',
    shipping: '',
    feePercent: '',
    marginPercent: '',
    singleMarkup: '',
  });
  let suggestion: ReturnType<typeof estimateSkuPricing> | undefined;
  let error = '';
  if (pricingFields.every(({ key }) => input[key].trim())) {
    try {
      suggestion = estimateSkuPricing(input);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  const sku = skus[index];
  const estimate = suggestion;
  return (
    <details className="erp-sku-panel erp-sku-pricing">
      <summary>成本定价计算器（拼多多）</summary>
      <p>
        按实际采购成本、运费和其他固定成本估算售价。费率和目标利润率由你填写；费用未知请先核对。
        计算不包含未录入的推广、退货等成本。
      </p>
      <div className="erp-sku-fields">
        <label>
          目标规格
          <select
            disabled={disabled}
            value={sku ? index : ''}
            onChange={(e) => {
              setIndex(Number(e.target.value));
              setInput((previous) => ({ ...previous, cost: '' }));
            }}
          >
            {!sku ? <option value="">请选择规格</option> : null}
            {skus.map((item, i) => (
              <option key={i} value={i}>
                {i + 1}.{' '}
                {item.options
                  ?.map((option) => option.value)
                  .filter(Boolean)
                  .join(' / ') ||
                  item.spec ||
                  '默认规格'}
              </option>
            ))}
          </select>
        </label>
        {pricingFields.map(({ key, label }) => (
          <label key={key}>
            {label}
            <input
              disabled={disabled}
              value={input[key]}
              inputMode="decimal"
              placeholder="没有该项请明确输入 0"
              onChange={(e) => setInput((previous) => ({ ...previous, [key]: e.target.value }))}
            />
          </label>
        ))}
      </div>
      {error ? <p role="alert">{error}</p> : null}
      {estimate ? (
        <div className="sku-bulk">
          <span>
            建议拼单价 ¥{estimate.group}，单买价 ¥{estimate.single}。原价：¥
            {sku?.group || '未填'} / ¥{sku?.single || '未填'}
          </span>
          <button
            className="button"
            type="button"
            disabled={disabled || !sku}
            onClick={() => {
              if (!sku) return;
              onChange(
                skus.map((item, i) =>
                  i === index ? { ...item, group: estimate.group, single: estimate.single } : item,
                ),
              );
            }}
          >
            应用到当前规格
          </button>
        </div>
      ) : null}
    </details>
  );
}
