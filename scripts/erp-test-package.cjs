// Used by the isolated Windows CI test installer only; the repository package.json is unchanged.
const fs = require('node:fs');
if (process.env.CI !== 'true' || process.env.GITHUB_ACTIONS !== 'true' || process.env.GITHUB_REF !== 'refs/heads/erp-dev')
  throw new Error('ERP test packaging is restricted to erp-dev CI');
const p = JSON.parse(fs.readFileSync('package.json', 'utf8'));
p.goodsErpTest = true;
p.productName = 'GoodsWorkspace ERP Test';
p.version = '0.2.2-erp.7.1';
p.build.productName = p.productName;
p.build.appId = 'com.goodsworkspace.erp.test';
p.build.directories.output = 'release/erp-v7';
p.build.artifactName = 'ERP-Windows-V7.1-Test.exe';
p.build.nsis.shortcutName = '电商批量上架助手 ERP 测试版';
p.build.nsis.runAfterFinish = false;
fs.writeFileSync('package.json', JSON.stringify(p, null, 2) + '\n');
