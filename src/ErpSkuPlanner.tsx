// ERP extension: create SKU combinations only after merchant review.
import { useState } from 'react';
import type { Sku } from './types';
import { planSkuCombinations, type SkuDimensionInput } from './erp-sku-planner';

function initialDimension(skus: Sku[], position: number): SkuDimensionInput {
  return {
    name: skus[0]?.options?.[position]?.name || '',
    values: [...new Set(skus.map((sku) => sku.options?.[position]?.value).filter(Boolean))].join('\n'),
  };
}

export function ErpSkuPlanner({
  skus,
  disabled,
  onChange,
}: {
  skus: Sku[];
  disabled: boolean;
  onChange: (skus: Sku[]) => void;
}) {
  const [dimensions, setDimensions] = useState<SkuDimensionInput[]>(() => [
    initialDimension(skus, 0),
    initialDimension(skus, 1),
  ]);
  const patch = (index: number, change: Partial<SkuDimensionInput>) =>
    setDimensions((previous) =>
      previous.map((dimension, i) => (i === index ? { ...dimension, ...change } : dimension)),
    );
  const [review, setReview] = useState(false);
  let preview: ReturnType<typeof planSkuCombinations> | undefined;
  let previewError = '';
  if (review) {
    try {
      preview = planSkuCombinations(dimensions, skus);
    } catch (e) {
      previewError = e instanceof Error ? e.message : String(e);
    }
  }
  const apply = () => {
    if (!preview || disabled) return;
    if (
      preview.removed &&
      !window.confirm(
        `将替换现有规格表：保留 ${preview.preserved} 个相同组合，移除 ${preview.removed} 个旧组合。确认继续？`,
      )
    )
      return;
    onChange(preview.skus);
    setReview(false);
  };
  return (
    <details className="erp-sku-panel erp-sku-planner">
      <summary>快速生成规格组合</summary>
      <p className="quiet-note">
        按实际可售选项填写，每行一个选项。双维度将生成全部组合，请删除不实际销售的组合。
        新组合的价格、库存、编码和规格图均留空，由商家确认后填写。
      </p>
      <div className="erp-sku-fields">
        {dimensions.map((dimension, index) => (
          <div key={index}>
            <label>
              规格{index + 1}名称
              <input
                disabled={disabled}
                value={dimension.name}
                maxLength={50}
                placeholder={index ? '如套餐、容量（选填）' : '如颜色、型号'}
                onChange={(e) => {
                  patch(index, { name: e.target.value });
                  setReview(false);
                }}
              />
            </label>
            <label>
              规格{index + 1}选项（每行一个）
              <textarea
                disabled={disabled}
                rows={4}
                value={dimension.values}
                onChange={(e) => {
                  patch(index, { values: e.target.value });
                  setReview(false);
                }}
              />
            </label>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="button"
        disabled={disabled}
        onClick={() => {
          const index = dimensions[0].name || dimensions[0].values ? 1 : 0;
          if (
            (dimensions[index].name || dimensions[index].values) &&
            !window.confirm('替换该规格的当前输入为三档套餐预设？')
          )
            return;
          patch(index, { name: '套餐', values: '基础版\n标准版\n至臻版' });
          setReview(false);
        }}
      >
        三档套餐预设
      </button>
      <button
        type="button"
        className="button"
        disabled={disabled}
        onClick={() => {
          setReview(true);
        }}
      >
        预览组合
      </button>
      {previewError ? <p role="alert">{previewError}</p> : null}
      {preview ? (
        <div>
          <p>
            共 {preview.skus.length} 个组合；保留 {preview.preserved} 个相同规格的原资料；
            {preview.skus.length - preview.preserved} 个新组合待填写。
          </p>
          <p className="quiet-note">
            {preview.skus.slice(0, 10).map((sku) => sku.spec).join('；')}
            {preview.skus.length > 10 ? '；其余组合将在规格表中显示。' : ''}
          </p>
          <button type="button" className="button" disabled={disabled} onClick={apply}>
            应用规格组合
          </button>
        </div>
      ) : null}
    </details>
  );
}
