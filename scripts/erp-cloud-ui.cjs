// Run only on a disposable GitHub runner; the app opens a fresh, isolated SQLite store.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { _electron: electron } = require('playwright');

if (process.env.CI !== 'true' || process.env.GITHUB_ACTIONS !== 'true')
  throw Error('This test is restricted to GitHub Actions');

const root = path.resolve(__dirname, '..');
const reportDir = path.join(root, 'verification', 'erp-cloud-ui');
const code = 'ERP-CI-001';
const name = '测试遥控器';
const initialFacts = '黑白两色\n四向按键';
const facts = initialFacts + '\n型号：T01';
const title = name + ' 黑白两色 四向按键 型号：T01';
const passed = [];
const pageErrors = [];
const unexpectedDialogs = [];
let dataDir;
let app;
let page;

async function value(locator, expected) {
  assert.equal(await locator.inputValue(), expected);
}
async function screenshot(name) {
  await page.screenshot({ path: path.join(reportDir, name + '.png'), timeout: 15000 });
}
async function checkpoint(name) {
  passed.push(name);
  console.log('PASS: ' + name);
}
async function start() {
  const env = {
    ...process.env,
    GOODS_WORKSPACE_DATA_DIR: dataDir,
    GOODS_WORKSPACE_OFFLINE_CI: '1',
  };
  for (const key of ['GOODS_DEV_URL', 'ELECTRON_RUN_AS_NODE', 'GH_TOKEN', 'GITHUB_TOKEN'])
    delete env[key];
  app = await electron.launch({
    executablePath: process.env.GOODS_ERP_TEST_EXECUTABLE || require('electron'),
    args: process.env.GOODS_ERP_TEST_EXECUTABLE ? [] : [root],
    cwd: root,
    env,
    timeout: 60000,
  });
  page = await app.firstWindow({ timeout: 60000 });
  page.setDefaultTimeout(20000);
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('dialog', async (dialog) => {
    // Only confirm replacement of the initial empty SKU, never other prompts.
    if (dialog.type() === 'confirm' && dialog.message().startsWith('将替换现有规格表：'))
      await dialog.accept();
    else {
      unexpectedDialogs.push(dialog.message());
      await dialog.dismiss();
    }
  });
  await page.getByRole('button', { name: '新建商品', exact: true }).waitFor();
  const pathCheck = await app.evaluate(({ app }) => ({ packaged: app.isPackaged, data: app.getPath('userData') }));
  assert.equal(pathCheck.packaged, !!process.env.GOODS_ERP_TEST_EXECUTABLE);
  assert.equal(path.resolve(pathCheck.data), path.resolve(dataDir));
  const state = await page.evaluate(() => window.desktop.load());
  assert.equal(state.shops.length, 0);
  assert.equal(state.tasks.length, 0);
  return state;
}
async function close() {
  if (app) await app.close();
  app = undefined;
  page = undefined;
}
async function main() {
  await fs.mkdir(reportDir, { recursive: true });
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'erp-cloud-ui-'));
  try {
    const initial = await start();
    assert.equal(initial.products.length, 0);
    const guard = await page.evaluate(async () => {
      const rejected = [];
      for (const action of [
        () => window.desktop.checkUpdate(),
        () => window.desktop.saveShop({}),
        () => window.desktop.prepareTasks({}),
        () => window.desktop.runTasks([]),
        () => window.desktop.aiImageGenerateTitles({ platforms: ['pdd'], productDescription: 'CI fictional product' }),
      ]) {
        try { await action(); rejected.push('UNEXPECTED SUCCESS'); }
        catch (error) { rejected.push(error.message); }
      }
      return rejected;
    });
    assert.ok(guard.every((message) => message.includes('离线自动测试禁止此操作')), JSON.stringify(guard));
    await checkpoint('Electron desktop opened with empty independent store; update/shop/publish/model IPC rejected');
    await screenshot('01-empty-library');

    // The real startup dialog is exercised with a deterministic 16-item report.
    // This does not access any real browser, shop, or system diagnostics.
    const fixture = {
      verdict: 'warn', createdAt: new Date().toISOString(),
      items: Array.from({ length: 16 }, (_, i) => ({
        key: 'ci-' + i, label: '测试项目 ' + (i + 1),
        status: i >= 14 ? 'warn' : 'ok',
        detail: '离线界面测试记录 ' + (i + 1),
        ...(i >= 14 ? { hint: '请检查测试说明' } : {}),
      })),
    };
    const originalSize = await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0];
      const size = win.getSize();
      if (win.isMaximized()) win.unmaximize();
      win.setSize(1024, 680);
      return size;
    });
    await app.evaluate(({ BrowserWindow }, report) => BrowserWindow.getAllWindows()[0].webContents.send('env:notice', report), fixture);
    const envDialog = page.getByRole('dialog', { name: '运行环境自检' });
    await envDialog.waitFor();
    assert.equal(await envDialog.locator('.env-check-item').count(), 16);
    assert.ok((await envDialog.locator('.env-check-item').first().innerText()).includes('测试项目 15'));
    assert.equal(await envDialog.getByRole('button', { name: '修复浏览器连接' }).count(), 0);
    const body = envDialog.locator('.env-modal-body');
    const dimensions = await body.evaluate(el => ({
      scrollHeight: el.scrollHeight, clientHeight: el.clientHeight,
      listHeight: el.querySelector('ul').clientHeight, listScroll: el.querySelector('ul').scrollHeight,
    }));
    assert.ok(dimensions.scrollHeight > dimensions.clientHeight, JSON.stringify(dimensions));
    assert.ok(dimensions.listScroll <= dimensions.listHeight + 2, JSON.stringify(dimensions));
    await screenshot('01a-env-warnings-first');
    await body.hover();
    await page.mouse.wheel(0, 3000);
    await page.waitForFunction(() => {
      const el = document.querySelector('.env-modal-body');
      return el && el.scrollTop > 0 && el.scrollHeight - el.clientHeight - el.scrollTop < 4;
    });
    await screenshot('01b-env-bottom');
    const remaining = await body.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop);
    assert.ok(remaining < 4);
    await envDialog.getByRole('button', { name: '复制报告', exact: true }).click();
    await envDialog.getByRole('button', { name: '已复制报告' }).waitFor();
    const clip = await app.evaluate(({ clipboard }) => clipboard.readText());
    assert.ok(clip.includes('[注意] 测试项目 16') && clip.includes('[正常] 测试项目 1'));
    await envDialog.getByRole('button', { name: '报告文本' }).click();
    const area = envDialog.getByRole('textbox', { name: '完整自检报告' });
    assert.equal((await area.inputValue()).replace(/\r\n/g,'\n'), clip.replace(/\r\n/g,'\n'));
    await screenshot('01c-env-report-text');
    await envDialog.getByRole('button', { name: '关闭运行环境自检' }).click();
    await envDialog.waitFor({ state: 'hidden' });
    await app.evaluate(({ BrowserWindow }, size) => BrowserWindow.getAllWindows()[0].setSize(...size), originalSize);
    await checkpoint('Environment report: all 16 rows scroll, warnings first, real native clipboard and selectable text');
    await page.getByRole('button', { name: '新建商品', exact: true }).click();
    const editor = page.getByRole('dialog', { name: '编辑商品资料' });
    await editor.getByLabel('商品编码', { exact: true }).fill(code);
    await editor.getByLabel('商品类目', { exact: true }).fill('测试类目');
    const assistant = editor.locator('.erp-product-assistant');
    await assistant.getByLabel('实际产品名称', { exact: true }).fill(name);
    await assistant.getByLabel('已确认的参数与卖点（每行一个）', { exact: true }).fill(initialFacts);
    await assistant.getByText('按品类填写参数', { exact: true }).click();
    const profile = assistant.getByLabel('参数模板');
    await profile.selectOption({ label: '蓝牙遥控器' });
    const model = assistant.getByLabel('档案参数-型号', { exact: true });
    await value(model, '');
    await model.fill('T00');
    await model.fill('T01');
    await profile.selectOption({ label: '蓝牙耳机' });
    await value(model, 'T01');
    await value(assistant.getByLabel('档案参数-充电接口'), '');
    await profile.selectOption({ label: '蓝牙遥控器' });
    await value(assistant.getByLabel('已确认的参数与卖点（每行一个）'), facts);
    await assistant.getByText('按品类填写参数', { exact: true }).click();
    await assistant.getByRole('button', { name: '本地组合标题', exact: true }).click();
    const candidate = assistant.locator('.erp-title-review textarea');
    await value(candidate, title);
    await value(editor.getByLabel('商品标题', { exact: true }), '');
    await candidate.fill('官方测试');
    assert.equal(await assistant.getByRole('button', { name: '核对无误，应用标题' }).isDisabled(), true);
    await candidate.fill(title);
    await screenshot('02-title-review');
    await assistant.getByRole('button', { name: '核对无误，应用标题' }).click();
    await value(editor.getByLabel('商品标题', { exact: true }), title);
    await checkpoint('Local title requires confirmation, rejects prohibited phrasing, applies confirmed facts only');

    await editor.getByRole('tab', { name: /规格与价格/ }).click();
    const planner = editor.locator('.erp-sku-planner');
    await planner.locator('summary').click();
    await planner.getByLabel('规格1名称', { exact: true }).fill('颜色');
    await planner.getByLabel('规格1选项（每行一个）', { exact: true }).fill('黑色\n白色');
    await planner.getByRole('button', { name: '三档套餐预设' }).click();
    await value(planner.locator('textarea').nth(1), '基础版\n标准版\n至臻版');
    await planner.getByRole('button', { name: '预览组合' }).click();
    await planner.getByText(/共 6 个组合/).waitFor();
    await planner.getByRole('button', { name: '应用规格组合' }).click();
    assert.equal(await editor.locator('.sku-grid tbody tr').count(), 6);
    for (let i = 1; i <= 6; i++) {
      await value(editor.getByLabel('组合 ' + i + ' 第一组 具体选项'), i <= 3 ? '黑色' : '白色');
      await value(editor.getByLabel('组合 ' + i + ' 第二组 具体选项'), ['基础版', '标准版', '至臻版'][(i - 1) % 3]);
      for (const label of ['拼单价（元）', '单买价（元）', '库存（件）', '商品编码'])
        await value(editor.getByLabel('组合 ' + i + ' ' + label, { exact: true }), '');
    }
    await checkpoint('2 x 3 variants, correct option order, no invented price/stock/code');
    await planner.locator('summary').click();

    const pricing = editor.locator('.erp-sku-pricing');
    await pricing.locator('summary').click();
    for (const [label, amount] of [
      ['采购成本（元）', '20'],
      ['每单其他成本（元）', '5'],
      ['预估销售费用率（%）', '5'],
      ['目标销售利润率（%）', '20'],
      ['单买价加价（元）', '5'],
    ]) await pricing.getByLabel(label, { exact: true }).fill(amount);
    await pricing.getByText(/建议拼单价 ¥33\.34，单买价 ¥38\.34/).waitFor();
    await value(editor.getByLabel('组合 1 拼单价（元）'), '');
    const noOverlap = await editor.locator('.erp-sku-pricing').evaluate((panel) => {
      const grid = document.querySelector('.sku-grid-scroll');
      return !!grid && panel.getBoundingClientRect().bottom <= grid.getBoundingClientRect().top;
    });
    assert.equal(noOverlap, true, 'pricing panel must not overlap the SKU table');
    await screenshot('03-pricing-preview');
    await pricing.getByRole('button', { name: '应用到当前规格' }).click();
    await value(editor.getByLabel('组合 1 拼单价（元）'), '33.34');
    await value(editor.getByLabel('组合 1 单买价（元）'), '38.34');
    await value(editor.getByLabel('组合 1 库存（件）'), '');
    await value(editor.getByLabel('组合 2 拼单价（元）'), '');
    await checkpoint('Precise pricing preview and selective apply; no stock default; no layout overlap');

    await editor.getByRole('button', { name: '保存商品资料' }).click();
    await page.getByRole('alertdialog', { name: '商品资料还需补充' }).getByRole('button', { name: '仍保存为待补充' }).click();
    await editor.waitFor({ state: 'hidden' });
    const saved = await page.evaluate(() => window.desktop.load());
    assert.equal(saved.products.length, 1);
    const product = saved.products[0];
    assert.equal(product.code, code);
    assert.equal(product.title, title);
    assert.equal(product.erpProductName, name);
    assert.equal(product.erpProductFacts, facts);
    assert.equal(product.skus.length, 6);
    assert.equal(product.skus[0].group, '33.34');
    assert.equal(product.skus[0].single, '38.34');
    assert.ok(product.skus.every((sku) => sku.stock === ''));
    assert.ok(!product.skus.slice(1).some((sku) => sku.group || sku.single));
    assert.equal(saved.shops.length, 0);
    assert.equal(saved.tasks.length, 0);
    await screenshot('04-saved-library');
    await checkpoint('Incomplete product explicitly saved to real local database; no shop or task created');

    await close();
    const reopened = await start();
    assert.equal(reopened.products.length, 1);
    assert.equal(reopened.products[0].id, product.id);
    assert.deepEqual(reopened.products[0].skus, product.skus);
    assert.equal(reopened.products[0].erpProductFacts, facts);
    await page.getByRole('button', { name: '编辑资料', exact: true }).click();
    const reopenedEditor = page.getByRole('dialog', { name: '编辑商品资料' });
    const reopenedAssistant = reopenedEditor.locator('.erp-product-assistant');
    if ((await reopenedAssistant.getAttribute('open')) === null)
      await reopenedAssistant.getByText('新品文案助手', { exact: true }).click();
    await value(reopenedAssistant.getByLabel('实际产品名称'), name);
    await value(reopenedAssistant.getByLabel('已确认的参数与卖点（每行一个）'), facts);
    const preview = reopenedAssistant.locator('.erp-draft-preview');
    await preview.locator('summary').click();
    assert.equal(await preview.locator('[data-shot]').count(), 18);
    assert.equal(await preview.locator('[data-shot="规格图"]').count(), 6);
    assert.ok((await preview.innerText()).includes('型号：T01'));
    assert.ok((await preview.innerText()).includes('33.34'));
    await screenshot('05-draft-plan');
    await checkpoint('Draft preview contains confirmed model, saved pricing and 12 + 6 image slots');
    await reopenedEditor.getByRole('tab', { name: /规格与价格/ }).click();
    assert.equal(await reopenedEditor.locator('.sku-grid tbody tr').count(), 6);
    await value(reopenedEditor.getByLabel('组合 1 拼单价（元）'), '33.34');
    await screenshot('05-reopened-product');
    await reopenedEditor.getByRole('button', { name: '取消', exact: true }).click();
    await reopenedEditor.waitFor({ state: 'hidden' });
    await checkpoint('Data persisted through full Electron quit and restart, then reopened in editor');

    await page.getByRole('navigation', { name: '主导航' }).getByRole('button', { name: 'AI 生图', exact: true }).click();
    await page.getByRole('button', { name: '从商品库选品' }).click();
    await page.getByLabel('从商品库带入').selectOption(product.id);
    const description = await page.getByLabel('产品说明', { exact: true }).inputValue();
    assert.ok(description.includes('型号：T01'));
    assert.ok(description.includes('产品名称：' + name));
    assert.ok(description.includes('黑白两色') && description.includes('四向按键'));
    assert.equal(await page.evaluate(async () => (await window.desktop.load()).tasks.length), 0);
    await screenshot('06-image-studio-facts');
    const review = page.locator('.erp-review');
    await review.locator('summary').click();
    await review.getByText('指环佩戴预设').click();
    assert.ok((await review.locator('textarea').inputValue()).includes('右下 M'));
    await review.getByText('本地规划 6 + 6').click();
    assert.equal(await review.locator('[data-review-slot]').count(),12);
    await review.getByText('移除',{exact:true}).first().click();
    assert.equal(await review.locator('[data-review-slot]').count(),11);
    await screenshot('07-review');
    await checkpoint('Local 6 + 6 storyboard, reference constraints and single slot removal');
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(unexpectedDialogs, []);
    await checkpoint('Confirmed product facts carry into image studio, with no external model call');
    await fs.writeFile(path.join(reportDir, 'result.json'), JSON.stringify({ status: 'passed', passed }, null, 2));
  } catch (error) {
    if (page) await screenshot('failure').catch(() => {});
    await fs.writeFile(path.join(reportDir, 'result.json'), JSON.stringify({ status: 'failed', passed, error: String(error), pageErrors, unexpectedDialogs }, null, 2));
    throw error;
  } finally {
    await close().catch(() => {});
    if (dataDir) await fs.rm(dataDir, { recursive: true, force: true }).catch(() => {});
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
