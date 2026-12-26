import { useState } from 'react';
import type { Product } from './types';
import type { PlatformId } from './platforms';
import { buildProductBrief, checkTitle, composeLocalTitle, titleUnits, MAX_PRODUCT_NAME_LENGTH, MAX_FACTS_LENGTH } from './erp-product-facts';

type Patch = Partial<Pick<Product, 'title' | 'erpProductName' | 'erpProductFacts'>>;

export function ErpProductAssistant({ product, platform, disabled, onChange }: {
  product: Product;
  platform: PlatformId;
  disabled: boolean;
  onChange: (patch: Patch) => void;
}) {
  const [candidate, setCandidate] = useState('');
  const [source, setSource] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const reset = () => {
    setCandidate('');
    setSource('');
    setError('');
  };
  const generate = async (useAi: boolean) => {
    reset();
    try {
      const fallback = composeLocalTitle(product);
      if (!useAi) {
        setCandidate(fallback);
        setSource('本地组合 · 未调用 AI');
        return;
      }
      if (!window.confirm('将把你填写的产品名称、品牌、类目与确认的卖点发送给已配置的 Agent 文本模型。请勿填写账号、密钥、内部成本或客户信息。确认生成？')) return;
      setWorking(true);
      const result = await window.desktop.aiImageGenerateTitles({
        platforms: [platform],
        productDescription: buildProductBrief(product),
      });
      const title = result.usedAi ? result.titles[platform]?.title?.trim() : '';
      setCandidate(title || fallback);
      setSource(title ? 'AI 文案建议 · 需要核对事实' : '未获得 AI 标题，使用本地组合（请检查 Agent 模型设置）');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setWorking(false);
    }
  };
  const titleError = candidate ? checkTitle(candidate) : '';
  return (
    <details className="erp-sku-panel erp-product-assistant" open={!product.title || undefined}>
      <summary>新品文案助手</summary>
      <p className="quiet-note">填写已确认的商品事实，每行一个卖点。资料保存到本机商品档案，可在 AI 生图中复用。请勿输入采购成本、账号或密钥。</p>
      <div className="erp-sku-fields">
        <label>
          实际产品名称
          <input value={product.erpProductName || ''} maxLength={MAX_PRODUCT_NAME_LENGTH}
            placeholder="例如：便携式蓝牙遥控器" disabled={disabled || working}
            onChange={(e) => { reset(); onChange({ erpProductName: e.target.value }); }} />
        </label>
        <label>
          已确认的参数与卖点（每行一个）
          <textarea value={product.erpProductFacts || ''} maxLength={MAX_FACTS_LENGTH} rows={5}
            placeholder={'黑色、白色\n四向实体按键\n充电接口及续航（按实物确认）'} disabled={disabled || working}
            onChange={(e) => { reset(); onChange({ erpProductFacts: e.target.value }); }} />
        </label>
      </div>
      <button type="button" className="button" disabled={disabled || working} onClick={() => void generate(false)}>本地组合标题</button>
      <button type="button" className="button primary" disabled={disabled || working} onClick={() => void generate(true)}>{working ? '正在生成…' : 'AI 生成标题'}</button>
      {error ? <p role="alert" className="error-message">{error}</p> : null}
      {source ? (
        <div className="erp-title-review">
          <p>{source}</p>
          <label>建议标题（可编辑）
            <textarea rows={2} value={candidate} maxLength={80} disabled={disabled || working} onChange={(e) => setCandidate(e.target.value)} />
          </label>
          <p className="quiet-note">{titleUnits(candidate.trim())}/60 显示单位。请核对所有参数、品牌及宣传用语是否真实。</p>
          {titleError ? <p role="alert" className="error-message">{titleError}</p> : null}
          <button type="button" className="button" disabled={disabled || working || !candidate.trim() || !!titleError}
            onClick={() => {
              if (product.title.trim() && product.title.trim() !== candidate.trim() && !window.confirm('替换当前商品标题？')) return;
              onChange({ title: candidate.trim() });
              reset();
            }}>核对无误，应用标题</button>
        </div>
      ) : null}
    </details>
  );
}
