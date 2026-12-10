const productSections = [
  ['specifications','规格与供应'],
  ['technical','技术资料'],
  ['relationships','关联受体与证据']
];

function productName(node) {
  return productData[node.id]?.cache?.name || node.label;
}

function productSection(id, title, content) {
  return '<section id="product-'+id+'" class="panel padded product-section"><h2>'+title+'</h2>'+content+'</section>';
}

function timestamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  return new Intl.DateTimeFormat('zh-CN',{
    timeZone:'Asia/Shanghai', dateStyle:'medium',timeStyle:'short'
  }).format(date)+' 上海时间';
}

const mceFillFields=['description','altNames','cas','purity','formula','mw','availability'];

function filledProductRecord(node,record={}) {
  if(node.skuAmbiguous) return {...record,cache:{},mceFields:new Set()};
  const fallback=node.sku&&mcePlaceholders[node.sku];
  const cache={...record.cache};
  const mceFields=new Set();
  if(fallback){
    for(const key of mceFillFields){
      if(!String(cache[key]??'').trim()&&fallback[key]){
        cache[key]=fallback[key];
        mceFields.add(key);
      }
    }
    if(!cache.sizes?.length&&fallback.sizes.length){
      cache.sizes=fallback.sizes;
      mceFields.add('sizes');
    }
  }
  return {...record,cache,mceFields,mceSource:fallback};
}

function mceProductAttribution(record,label='MCE 占位资料') {
  if(!record.mceSource) return '';
  return badge(label,'public')+' '+html(timestamp(record.mceSource.fetchedAt))+
    ' '+link(record.mceSource.url,'MCE 原始商品页 ↗');
}

function productDescription(node,record) {
  const value=record.cache.description||node.note||'描述未收录';
  const source=record.mceFields.has('description')
    ?mceProductAttribution(record,'MCE 占位·描述节选')
    :record.cache.description
      ?badge('项目原有·供应商描述')
      :node.note?badge('LLM 整理·商品摘要','llm'):'';
  return '<p class="product-description">'+html(value)+'</p>'+(source?'<p class="muted">'+source+'</p>':'')+
    (record.mceFields.has('description')&&node.note?'<p class="muted"><b>演示关联说明</b> '+html(node.note)+'</p>':'');
}

function productSpecifications(record) {
  const {cache={},protein={}}=record;
  const rows=cache.sizes||[];
  const amount=(value,currency)=>value>0?currency+' '+Number(value).toLocaleString('zh-CN'):'未列';
  const stock=value=>Number.isFinite(value)?value:'未列';
  const capture=record.mceFields?.has('sizes')?record.mceSource.fetchedAt:cache.fetchedAt;
  const status={InStock:'有库存',OutOfStock:'缺货',PreOrder:'可预订'}[cache.availability?.split('/').pop()];
  return '<p class="product-lead"><strong>货期</strong> '+html(cache.leadTime||protein['货期']||'来源未记录')+
    (status?' <span class="stamp">'+(record.mceFields?.has('availability')?'MCE 占位状态':'商品状态快照')+' · '+status+'</span>':'')+'</p>'+
    (rows.length?'<div class="table-scroll product-specs-table"><table><thead><tr><th>包装规格</th><th>USD</th><th>CNY</th><th>美国仓</th><th>欧洲仓</th><th>上海仓</th><th>货期</th></tr></thead><tbody>'+
    rows.map(row=>'<tr><td>'+html(row.size)+'</td><td>'+amount(row.priceUsd,'$')+'</td><td>'+amount(row.priceRmb,'¥')+'</td><td>'+stock(row.usStock)+'</td><td>'+stock(row.euStock)+'</td><td>'+stock(row.shStock)+'</td><td>'+html(row.leadTime||'未列')+'</td></tr>').join('')+
    '</tbody></table></div><p class="muted">价格及库存采集于 '+html(timestamp(capture)||'未注明时间')+'。上海仓为原采集字段的规格折算数量。</p>'+
    (record.mceFields?.has('sizes')?'<p class="muted">'+mceProductAttribution(record,'MCE 占位·规格供应快照')+'</p>':''):'<p class="muted">本地资料没有规格价格或库存快照。</p>');
}

function productTechnical(record) {
  const {cache={},protein={}}=record;
  const labels={altNames:'别名',cas:'CAS',purity:'纯度',formula:'分子式',mw:'分子量',appearance:'外观',storage:'储存',shipping:'运输条件',formulation:'配方'};
  const info=[
    ...Object.entries(labels).map(([key,label])=>[label,cache[key],record.mceFields?.has(key)]),
    ...Object.entries(protein).filter(([label])=>label!=='货期')
  ].filter(([,value])=>value);
  const origin=[
    cache.fetchedAt?'采集器商品详情 · '+timestamp(cache.fetchedAt):'',
    record.proteinSource,
    record.snapshotRow?'蛋白产品快照 · 全产品主清单第 '+record.snapshotRow+' 行':'',
    record.catalog?'Receptor 商品索引 · catalog':''
  ].filter(Boolean);
  return (info.length?'<dl class="product-facts">'+info.map(([label,value,mce])=>'<dt>'+html(label)+'</dt><dd>'+html(value)+(mce?' '+badge('MCE 占位','public'):'')+'</dd>').join('')+'</dl>':
    '<p class="muted">当前样本仅有商品识别或关联资料。</p>')+
    '<p class="muted">'+html(origin.join(' / ')||'现有演示样本与商品资料')+'</p>'+
    (info.some(([,value,mce])=>mce)?'<p class="muted">'+mceProductAttribution(record)+'</p>':'');
}

function renderProducts() {
  return '<section class="panel padded"><h2>商品目录</h2><p class="muted">按当前研究场景查看可演示的商品。</p><div class="cards">'+
    state.scene.nodes.filter(node=>node.type==='product').map(node=>card(node)).join('')+'</div></section>';
}

function renderProduct(node) {
  if (node.type!=='product') return renderProducts();
  const record=filledProductRecord(node,productData[node.id]);
  const {cache={},protein={}}=record;
  const url=cache.url||record.mceSource?.url||record.catalog?.url||node.url;
  const related=state.scene.edges.filter(edge=>edge.from===node.id||edge.to===node.id);
  return '<div class="product-page">'+
    '<div class="product-trail">'+button('view','products','商品目录')+' <span aria-hidden="true">›</span> '+html(state.scene.title)+' <span aria-hidden="true">›</span> '+html(node.sku||node.id)+'</div>'+
    '<section class="panel padded product-intro"><div><p class="eyebrow product-type">'+html(node.detail)+'</p><h2 tabindex="-1">'+html(productName(node))+'</h2><p class="identity">'+
    html([node.sku,node.id.startsWith('T')?node.id:'',node.species,cache.cas?'CAS '+cache.cas:''].filter(Boolean).join(' · '))+'</p>'+
    productDescription(node,record)+
    (node.id==='DEMO-P016'?'<div class="review">'+badge('公开来源·已查证','public')+' <b>抗体类型核对</b><p>DailyMed 将 Cetuximab 分子描述为人鼠嵌合 IgG1。页面保留本地供应商原文，分子说明与 DEMO-SKU-016 独立商品规格分别引用。</p>'+link('https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8bc6397e-4bd8-4d37-a007-a327e4da34d9','官方分子说明 ↗')+'</div>':'')+
    '<div class="card-actions">'+button('focus',node.id,'在关系图中查看')+(pilotNodes.has('p:'+node.id)?button('pilot-open','p:'+node.id,'打开试点商品页'):'')+button('save',node.id,isSaved(node.id)?'移出研究清单':'加入研究清单')+'</div>'+
    (node.id==='DEMO-P012'?renderExpansionNavigation(pilotNodes.get('p:'+node.id)):'')+link(url,'打开供应商商品资料 ↗')+'</div>'+
    '<aside class="product-summary"><h3>供应与身份</h3><dl><dt>商品编号</dt><dd>'+html(node.sku||node.id)+'</dd><dt>资料来源</dt><dd>'+
    productOrigin(node)+' '+html(cache.fetchedAt?'采集器快照':record.proteinSource?'本地蛋白来源表':record.catalog?'商品索引':'供应商公开资料')+
    '</dd><dt>货期</dt><dd>'+html(cache.leadTime||protein['货期']||'来源未记录')+'</dd></dl></aside></section>'+
    '<nav class="product-jump" aria-label="商品页章节">'+(hasLapatinibModel(node)?[['3d','三维结构'],...productSections]:productSections).map(([id,title])=>button('product-jump',id,title)).join('')+'</nav>'+
    (hasLapatinibModel(node)?renderMoleculePanel('product'):'')+demoProductLinks(node)+renderChemicalStructure(node)+
    productSection('specifications','规格与供应',productSpecifications(record))+
    productSection('technical','技术资料',productTechnical(record))+
    productSection('relationships','关联受体与证据',related.map(edge=>{
      const counterpart=find(edge.from===node.id?edge.to:edge.from);
      return '<div class="product-relationship">'+button('focus',counterpart.id,counterpart.label)+'</div>';
    }).join('')+evidenceList(related))+'</div>';
}




function renderChemicalStructure(node) {
  const data=chemicalStructures[node.sku];
  if(node.skuAmbiguous||!data) {
    return /小分子/.test(node.detail||node.type||'') ? '<section class="panel padded"><h2>化学结构</h2><p class="muted">该 SKU 暂未收录经核对的结构。</p></section>' : '';
  }
  const name=node.label||node.name;
  return '<section class="panel padded molecule-panel"><div class="panel-head"><div><h2>二维化学结构</h2><p>'+
    html(node.sku+' · CAS '+data.cas+' · '+data.formula)+'</p></div>'+badge('公开来源·供应商结构','public')+'</div>'+
    '<figure><img src="'+html(data.image)+'" alt="'+html(name+' 的二维化学结构')+'" width="720" height="390">'+
    '<figcaption>'+html(data.fragments>1?'按该 SKU 的供应商记录绘制，图中包括盐型或水合物组分。':'按该 SKU 的供应商 SMILES 绘制。')+
    ' '+link(data.url,'查看原始结构记录 ↗')+'</figcaption></figure></section>';
}
