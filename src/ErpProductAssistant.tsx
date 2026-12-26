import { planDraft } from './erp-draft-plan';
import { useState } from 'react';
import type { Product } from './types';
import type { PlatformId } from './platforms';
import { buildProductBrief, checkTitle, composeLocalTitle, titleUnits, MAX_PRODUCT_NAME_LENGTH, MAX_FACTS_LENGTH } from './erp-product-facts';

type Patch = Partial<Pick<Product, 'title' | 'erpProductName' | 'erpProductFacts' | 'skus'>>;

const profiles: Record<string, string[]> = {
  '通用商品': ['型号', '颜色', '材质', '尺寸', '重量', '包装清单'],
  '蓝牙耳机': ['型号', '佩戴方式', '蓝牙版本', '耳机续航', '充电仓容量', '充电接口'],
  '蓝牙遥控器': ['型号', '按键布局', '蓝牙版本', '兼容系统', '遥控距离', '充电接口'],
  '蓝牙音响': ['型号', '额定功率', '蓝牙版本', '播放时长', '输入方式', '充电接口'],
};

function ParameterFields({ facts, disabled, update }: {
  facts: string;
  disabled: boolean;
  update: (next: string) => void;
}) {
  const [profile, setProfile] = useState('通用商品');
  const lines = facts ? facts.split('\n') : [];
  return (
    <details style={{ margin: '12px 0' }}>
      <summary>按品类填写参数</summary>
      <p className="quiet-note">只填写已核实的数值和单位。填写后同步到上方卖点，切换模板保留已有内容。其他参数可直接在上方补充。</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 12 }}>
        <label>参数模板
          <select value={profile} disabled={disabled} onChange={e => setProfile(e.target.value)}>
            {Object.keys(profiles).map(key => <option key={key}>{key}</option>)}
          </select>
        </label>
        {profiles[profile].map(field => {
          const matches = lines.flatMap((line, i) => {
            const match = line.match(/^\s*([^：:]+?)\s*[：:](.*)$/);
            return match && match[1] === field ? [{ i, value: match[2] }] : [];
          });
          const current = matches[0];
          return <label key={field}>{field}
            <input aria-label={'档案参数-' + field} value={current?.value ?? ''}
              disabled={disabled || matches.length > 1}
              placeholder={matches.length > 1 ? '请先合并上方同名参数' : '选填'}
              onChange={e => {
                const value = e.target.value;
                const next = lines.slice();
                const entry = field + '：' + value;
                if (current) next.splice(current.i, 1, ...(value.trim() ? [entry] : []));
                else if (value.trim()) next.push(entry);
                update(next.join('\n'));
              }} />
          </label>;
        })}
      </div>
    </details>
  );
}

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
  const draft = planDraft(product);
  const matches = product.skus.map(s => {
    if (s.image) return '';
    const label = (s.options?.length ? s.options.map(o => o.value.trim()) : [s.spec.trim()]);
    if (!label.every(Boolean)) return '';
    const keys = Object.keys(product.images).filter(k => product.images[k].name.replace(/\.[^.]+$/, '') === label.join('_'));
    return keys.length === 1 ? keys[0] : '';
  });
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
      <details style={{marginBlock:12}} className="erp-draft-preview">
        <summary>草稿预览与图片规划 · {draft.shots.length} 个图位</summary>
        <h3>{product.title || product.erpProductName || '待填写标题'}</h3>
        <p>{product.category || '待选类目'} · {draft.rows.length} 个规格 · 总库存 {draft.total ?? '待补充'}</p>
        <p style={{whiteSpace:'pre-line'}}>{draft.facts.join('\n')}</p>
        <p>图片文件名按规格顺序用下划线连接，如 黑色_标准版.jpg。只匹配商品内唯一同名图片，保留已有规格图。</p>
        <button type="button" className="button" disabled={disabled || !matches.some(Boolean)} onClick={() => {
          const list = matches.map((key,i) => key ? draft.rows[i].label + ' ← ' + product.images[key].name : '').filter(Boolean);
          if (window.confirm('确认匹配规格图片？\\n' + list.join('\\n'))) onChange({skus:product.skus.map((s,i) => matches[i] ? {...s,image:matches[i]} : s)});
        }}>匹配规格图（{matches.filter(Boolean).length}）</button>
        {draft.rows.map((r,i) => <p key={i}>{r.label}　拼单 ¥{r.group || '—'}　单买 ¥{r.single || '—'}　库存 {r.stock || '—'}</p>)}
        <p className="quiet-note">按当前资料模拟展示，尚未提交。图片仅检查是否关联，需另行核对内容。</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,240px),1fr))',gap:8}}>
          {draft.shots.map((shot,i) => <div key={i} data-shot={shot.slot} style={{border:'1px solid #ddd',padding:10,borderRadius:8,overflowWrap:'anywhere'}}>
            <small>{shot.slot} · {shot.ready ? '已关联' : '待补图'}</small>
            <div>{shot.subject}</div>
          </div>)}
        </div>
      </details>
      <ParameterFields facts={product.erpProductFacts || ''} disabled={disabled || working} update={next => {
        if (next.length > MAX_FACTS_LENGTH) {
          setError('参数与卖点合计不能超过 ' + MAX_FACTS_LENGTH + ' 个字符，请先精简。');
          return;
        }
        reset();
        onChange({ erpProductFacts: next });
      }} />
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
