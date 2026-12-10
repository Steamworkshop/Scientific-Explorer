'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const fsp=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {_electron}=require('playwright-core');
const electron=require('electron');
const demo=path.resolve(__dirname,'../demos/scientific-explorer');
const latest=fs.existsSync(path.join(demo,'demo-variant-catalog.js'));

async function useExplorer(variant,check){
  const profile=await fsp.mkdtemp(path.join(os.tmpdir(),'explorer-release-'));
  const app=await _electron.launch({executablePath:electron,args:[
    demo,'--user-data-dir='+profile,'--enable-unsafe-swiftshader',...(variant?['--explorer-variant']:[])
  ]});
  try{
    const page=await app.firstWindow();
    page.setDefaultTimeout(12000);
    const errors=[],remote=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',req=>{if(/^https?:/.test(req.url()))remote.push(req.url());});
    await check(app,page,profile);
    assert.deepEqual(errors,[]);
    assert.deepEqual(remote,[]);
  }finally{
    await app.close();
    await fsp.rm(profile,{recursive:true,force:true,maxRetries:3});
  }
}

const tab=(page,name)=>page.getByRole('navigation',{name:'科研视图'}).getByRole('button',{name,exact:true});
const search=(page,value)=>page.getByLabel('搜索试点目录').fill(value);
const result=(page,name)=>page.locator('#pilot-results').getByRole('button',{name,exact:true});
const heading=(page,name)=>page.locator('.pilot-heading').getByRole('heading',{name,exact:true});

async function checkDemo(app,page){
  await tab(page,'试点目录').click();
  await page.getByRole('heading',{name:'P0–P1 试点目录',exact:true}).waitFor();
  await search(page,'DEMO-SKU-012');
  await result(page,'Lapatinib').click();
  await heading(page,'Lapatinib').waitFor();
  const structure=page.getByRole('region',{name:'三维结构'});
  const status=structure.getByRole('status');
  const model=name=>structure.getByRole('button',{name,exact:true});
  await model('独立小分子构象').click();
  await status.filter({hasText:'已加载计算构象'}).waitFor();
  await structure.frameLocator('iframe').locator('canvas').first().waitFor();
  await model('EGFR 实验复合物').click();
  await status.filter({hasText:'已加载实验复合物'}).waitFor();
  await model('高斯表面').click();
  await status.filter({hasText:'已显示高斯表面'}).waitFor();
  await model('定位配体 FMM').click();
  await status.filter({hasText:/已定位 FMM/}).waitFor();
  await model('收起 3D').click();
  assert.equal(await structure.locator('iframe').count(),0);
  await page.getByRole('img',{name:'Lapatinib 的二维化学结构'}).evaluate(image=>image.decode());

  if(latest){
    await tab(page,'Reactome').click();
    await page.getByRole('group',{name:'Reactome 可交互通路图'}).waitFor();
    await tab(page,'蛋白序列').click();
    await page.getByRole('heading',{name:'EGFR 蛋白序列'}).waitFor();
    await tab(page,'蛋白家族').click();
    await page.locator('#family-sunburst canvas').first().waitFor();
    await tab(page,'分析曲线').click();
    await page.locator('#analytical-chart canvas').waitFor();
    await tab(page,'可视实验室').click();
    await page.getByRole('group',{name:'实测样张'}).getByRole('button',{name:'Reactome 通路示意'}).click();
    await page.getByRole('button',{name:'打开交互视图',exact:true}).click();
    await page.getByRole('group',{name:'Reactome 可交互通路图'}).waitFor();
  }

  await page.getByRole('button',{name:'演示模式',exact:true}).click();
  const tour=page.getByRole('region',{name:'演示控制'});
  await tour.getByLabel('用例').selectOption('egfr-tools');
  await heading(page,'EGFR').waitFor();
  await page.locator('#body button.tour-highlight').waitFor();
  await page.locator('#body button.tour-highlight').click();
  await heading(page,'Cetuximab').waitFor();
  console.log('Offline demo search, guide, 2D, both 3D models, surface and ligand focus passed'+(latest?', plus Reactome, sequence, family, assay and lab.':'.'));
}

async function checkVariant(app,page,profile){
  await page.getByRole('heading',{name:'Variant 扩容目录',exact:true}).waitFor();
  assert.deepEqual(await page.evaluate(()=>[typeof pilotData,typeof variantPilotData]),['undefined','object']);
  await search(page,'DEMO-VARIANT-001');
  await result(page,'合成 Variant 商品 001').click();
  await heading(page,'合成 Variant 商品 001').waitFor();
  const evidence=page.locator('.pilot-neighbor details').first();
  await evidence.locator('summary').click();
  await evidence.getByText(/模拟已审核/).waitFor();
  await evidence.getByRole('button',{name:'打开受体 / 靶点页'}).click();
  await heading(page,'EGFR').waitFor();
  const cards=page.locator('#pilot-candidate-results .pilot-record');
  assert.equal(await cards.count(),20);
  const first=await cards.first().textContent();
  await page.getByRole('button',{name:'下一页候选'}).click();
  assert.notEqual(await cards.first().textContent(),first);
  await page.getByLabel('在候选中筛选').fill('DEMO-VARIANT-040');
  await cards.getByRole('button',{name:'查看 合成 Variant 商品 040 商品页'}).waitFor();
  await tab(page,'连接矩阵').click();
  const matrix=page.locator('.exp-matrix');
  assert.equal(await matrix.locator('thead th').count(),11);
  assert.equal(await matrix.locator('tbody tr').count(),20);
  await page.getByRole('button',{name:'下一组行'}).click();
  await page.getByRole('button',{name:'下一组列'}).click();
  await page.getByLabel('筛选名称或标识').fill('DEMO-VARIANT-001');
  await page.getByRole('button',{name:'筛选',exact:true}).click();
  await matrix.getByRole('button',{name:/EGFR × 合成 Variant 商品 001 · 1 条记录/}).click();
  await page.getByRole('region',{name:'矩阵证据'}).getByText(/模拟已审核/).waitFor();
  const download=path.join(profile,'sample.csv');
  await app.evaluate(({BrowserWindow},download)=>{
    BrowserWindow.getAllWindows()[0].webContents.session.once('will-download',(_event,item)=>{
      item.setSavePath(download);
      item.once('done',(_done,result)=>{globalThis.releaseDownload=result;});
    });
  },download);
  await page.getByRole('button',{name:'导出 CSV',exact:true}).click();
  for(let attempt=0;attempt<100;attempt++){
    if(await app.evaluate(()=>globalThis.releaseDownload==='completed'))break;
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  assert.equal(await app.evaluate(()=>globalThis.releaseDownload),'completed');
  const csv=await fsp.readFile(download,'utf8');
  assert.equal(csv.trim().split(/\r?\n/).length,2);
  assert.match(csv,/"已收录".*DEMO-VARIANT-001.*模拟已审核/);
  assert.doesNotMatch(csv,/","未收录","/);
  console.log('Isolated synthetic Variant catalog, review evidence, pagination, search and actual sparse CSV download passed.');
}

(async()=>{
  await useExplorer(false,checkDemo);
  if(latest)await useExplorer(true,checkVariant);
})().catch(e=>{console.error(e);process.exitCode=1;});
