const customers = {
  "alk": {
    "goal": "用合成商品查找科学实体和证据。",
    "search": "按示例货号、公共蛋白 ID 或通路搜索。",
    "outcome": "在商品、靶点、结构和通路之间核对来源。",
    "limit": "商品、供货和审核为合成样例，科学记录保留公开出处。"
  },
  "egfr": {
    "goal": "用合成商品查找科学实体和证据。",
    "search": "按示例货号、公共蛋白 ID 或通路搜索。",
    "outcome": "在商品、靶点、结构和通路之间核对来源。",
    "limit": "商品、供货和审核为合成样例，科学记录保留公开出处。"
  },
  "integrin": {
    "goal": "用合成商品查找科学实体和证据。",
    "search": "按示例货号、公共蛋白 ID 或通路搜索。",
    "outcome": "在商品、靶点、结构和通路之间核对来源。",
    "limit": "商品、供货和审核为合成样例，科学记录保留公开出处。"
  },
  "egfr-mechanism": {
    "goal": "用合成商品查找科学实体和证据。",
    "search": "按示例货号、公共蛋白 ID 或通路搜索。",
    "outcome": "在商品、靶点、结构和通路之间核对来源。",
    "limit": "商品、供货和审核为合成样例，科学记录保留公开出处。"
  },
  "evidence-review": {
    "goal": "用合成商品查找科学实体和证据。",
    "search": "按示例货号、公共蛋白 ID 或通路搜索。",
    "outcome": "在商品、靶点、结构和通路之间核对来源。",
    "limit": "商品、供货和审核为合成样例，科学记录保留公开出处。"
  },
  "model-discovery": {
    "goal": "用合成商品查找科学实体和证据。",
    "search": "按示例货号、公共蛋白 ID 或通路搜索。",
    "outcome": "在商品、靶点、结构和通路之间核对来源。",
    "limit": "商品、供货和审核为合成样例，科学记录保留公开出处。"
  }
};
const releaseScope = [
  [
    "商品与关系",
    "合成",
    "目录、库存和审核均为演示输入。",
    "以授权来源补充业务数据。"
  ],
  [
    "公开科研结构",
    "公开",
    "PDB、PubChem、UniProt 及 Reactome。",
    "访问原始来源核对结构与测定。"
  ]
];
function badge(label, style='project') {
  return '<span class="origin '+style+'">'+html(label)+'</span>';
}

function edgeOrigin(edge) {
  if(edge.source==='外部') return badge('公开来源·已查证','public');
  if(edge.label==='Semantic Binding Anchor'||edge.label==='配体兼容候选'||/待审核/.test(edge.note)) return badge('合成样例·待审候选','candidate');
  return badge('合成样例·可追溯');
}

function nodeOrigin(node) {
  if(node.type==='product') return productOrigin(node);
  if(node.id.startsWith('ptr-')||node.id==='integrin') return badge('合成样例·可追溯');
  return badge('公开来源·已查证','public')+(['acvrl1','egfr','erbb2'].includes(node.id)?badge('项目身份索引'):'');
}

function productOrigin(node) {
  const data=productData[node.id]||{};
  const project=data.cache||data.protein||data.catalog;
  return (project?badge('合成样例·可追溯'):'')+
    (node.url&&!project?badge('公开来源·已查证','public'):'');
}

function customerPanel(tourId) {
  const item=customers[tourId];
  return '<section class="panel padded customer-panel"><h2>客户目标与搜索路径</h2><dl class="product-facts">'+
    [['客户目标',item.goal],['怎么搜',item.search],['系统如何帮助',item.outcome],['本用例限制',item.limit]].map(([label,value])=>'<dt>'+label+'</dt><dd>'+html(value)+'</dd>').join('')+
    '</dl>'+badge('LLM 整理·用例与讲解','llm')+'</section>';
}

function inventoryRows() {
  return state.scene.nodes.filter(n=>n.type==='product').map(node=>{
    const data=productData[node.id]||{};
    const effective=filledProductRecord(node,data);
    const {cache={},protein={}}=data;
    const facts=[
      cache.description?'采集器：供应商描述、技术字段、采集时间':null,
      data.proteinSource,
      data.snapshotRow?'快照产品源行 '+data.snapshotRow:null,
      data.catalog?'合成目录':null
    ].filter(Boolean);
    return '<tr><td>'+button('product',node.id,node.label)+'<p>'+html(node.sku||node.id)+'</p></td><td>'+productOrigin(node)+'<p>'+html(facts.join(' / '))+'</p>'+
      (effective.mceFields.has('description')?'<p>'+mceProductAttribution(effective,'MCE 占位·描述节选')+'</p>':'')+
      link(node.url,'供应商记录 ↗')+'</td><td>'+
      (cache.sizes?.length?'价格及分仓库存快照':effective.mceFields.has('sizes')?'MCE 占位规格及库存快照':'未接入价格及库存')+'<br>'+
      html(cache.leadTime||protein['货期']||'货期未记录')+'</td></tr>';
  }).join('');
}

function renderAudit() {
  const activeTour=presentation?.tour;
  const caseId=activeTour&&(activeTour.sceneId||activeTour.id)===state.scene.id?activeTour.id:state.scene.id;
  return customerPanel(caseId)+
    '<section class="panel padded"><h2>来源标记</h2><dl class="product-facts">'+
    '<dt>'+badge('合成样例·可追溯')+'</dt><dd>合成记录和关系用于展示交互。</dd>'+
    '<dt>'+badge('合成样例·待审候选','candidate')+'</dt><dd>保留原项目状态，如语义锚点、跨实体兼容或待审蛋白匹配。</dd>'+
    '<dt>'+badge('公开来源·已查证','public')+'</dt><dd>演示制作时从供应商、科学数据库或论文补录，保留直接来源。</dd>'+
    '<dt>'+badge('LLM 整理','llm')+'</dt><dd>商品短名及中文摘要、用例台词、搜索导航、通路交集与矩阵编排是演示层整理。中间路径是应用按记录计算的候选路径。原始数据缺项保留缺失。</dd></dl></section>'+
    '<section class="panel padded"><h2>当前场景的商品覆盖</h2><div class="table-scroll"><table><thead><tr><th>商品</th><th>资料出处</th><th>供应字段</th></tr></thead><tbody>'+inventoryRows()+'</tbody></table></div></section>'+
    '<section class="panel padded"><h2>当前场景的关系来源</h2><p>记录数 '+state.scene.edges.length+'。每条记录保留原索引、源行或公开记录链接。</p><details><summary>展开全部关系与证据</summary>'+evidenceList(state.scene.edges)+'</details></section>'+
    '<section class="panel padded"><h2>演示范围与正式版验收</h2><div class="table-scroll"><table><thead><tr><th>能力</th><th>演示现状</th><th>正式版验收</th></tr></thead><tbody>'+
    releaseScope.map(([title,status,demo,accept])=>'<tr><th scope="row">'+html(title)+'</th><td><b>'+html(status)+'</b><br>'+html(demo)+'</td><td>'+html(accept)+'</td></tr>').join('')+
    '</tbody></table></div></section>';
}
