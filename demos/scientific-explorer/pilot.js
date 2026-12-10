const pilotCatalogIsVariant=new URLSearchParams(location.search).get('catalog')==='variant';
let activePilotData;
const pilotNodes=new Map();
const pilotAdjacency=new Map();
function initializePilotData(data) {
  activePilotData=data;
  pilotNodes.clear();
  pilotAdjacency.clear();
  for(const node of data.nodes){
    pilotNodes.set(node.id,node);
    pilotAdjacency.set(node.id,[]);
  }
  for(const edge of data.edges){
    pilotAdjacency.get(edge.from).push(edge);
    pilotAdjacency.get(edge.to).push(edge);
  }
}
const pilotKind = {product:'商品', receptor:'受体 / 靶点', pathway:'通路 / 功能'};
const pilot = {id:'',query:'',kind:'',page:0,species:'',status:'',evidenceStep:'',candidatePage:0,candidateQuery:''};
const pilotPageSize = 20;
const pilotFold = value => String(value||'').normalize('NFKC').toLowerCase().trim();
const pilotOther = (edge,id) => pilotNodes.get(edge.from===id?edge.to:edge.from);

function pilotSearch(query, kind) {
  const words=pilotFold(query).split(/\s+/).filter(Boolean);
  const line=pilotFold(query);
  return activePilotData.nodes.filter(node=>{
    if(kind==='structure'&&!(node.kind==='product'&&chemicalStructures[node.sku]&&!node.skuAmbiguous)) return false;
    if(kind&&kind!=='structure'&&node.kind!==kind) return false;
    const fields=[node.name,node.key,node.sku,node.tsid,node.standard,...node.aliases].map(pilotFold);
    return words.every(word=>fields.some(field=>field.includes(word)));
  }).sort((a,b)=>{
    const score=node=>!line?0:[node.key,node.sku,node.name,node.standard,...node.aliases].map(pilotFold).includes(line)?2:
      pilotFold(node.name).startsWith(line)?1:0;
    return score(b)-score(a)||a.name.localeCompare(b.name);
  });
}

function pilotButton(node, label=node.name) {
  return button('pilot-open',node.id,label);
}

function pilotProductButton(node) {
  return button('pilot-open',node.id,'查看 '+node.name+' 商品页',{glyph:'product'}).replace('<button ','<button class="product-cta" ');
}
function pilotBadge(origin) {
  return badge(origin,origin.includes('公开')?'public':'project');
}

function pilotStatus(value) {
  return badge(value,/待审|未审核|未独立审核|未记录/.test(value)?'candidate':'project');
}

function pilotEvidence(edge) {
  return '<div class="pilot-evidence">'+pilotBadge(edge.source)+' '+pilotStatus(edge.status)+
    '<p><strong>'+html(edge.label)+'</strong> · '+html(pilotNodes.get(edge.from).name)+' ↔ '+html(pilotNodes.get(edge.to).name)+'</p>'+
    '<small>'+html(edge.reference)+'</small>'+(edge.note?'<p>'+html(edge.note)+'</p>':'')+
    link(edge.url,'打开证据 ↗')+(edge.variantEvidence||[]).map(item=>
      '<div class="variant-proof"><p><strong>Variant 页审核</strong> · '+html(item.basis)+
      ' · '+html(item.name)+' · 精确 SKU '+html(item.sku)+' / '+html(item.tsid)+'</p><small>'+
      html([item.rel,'索引行 '+item.indexRow,item.sourceSheet&&item.sourceSheet+' 行 '+item.sourceRow,
        '原记录 '+item.reviewState,item.adopted&&'采用 '+item.adopted,item.action].filter(Boolean).join(' · '))+
      '</small>'+(item.original?'<p>'+html(item.original)+'</p>':'')+
      '<p>'+link(item.url,'打开 Variant 原页 ↗')+'</p></div>').join('')+'</div>';
}

function pilotOpen(id,candidateId) {
  if(!pilotNodes.has(id)) return;
  pilot.id=id;
  pilot.evidenceStep='';
  pilot.species='';
  pilot.status='';
  pilot.candidatePage=0;
  pilot.candidateQuery='';
  if(pilotCatalogIsVariant&&candidateId){
    const index=pilotCandidates(pilotNodes.get(id)).matches.findIndex(({product})=>product.id===candidateId);
    if(index>=0) pilot.candidatePage=Math.floor(index/pilotPageSize);
  }
  state.view='pilot';
  window.scrollTo(0,0);
  render();
  document.querySelector('.pilot-heading h2')?.focus({preventScroll:true});
}

function pilotReset() {
  Object.assign(pilot,{id:'',query:'',kind:'',page:0,evidenceStep:'',candidatePage:0,candidateQuery:''});
  state.view='pilot';
  window.scrollTo(0,0);
  render();
}

function pilotRelated(node, category, kind) {
  return pilotAdjacency.get(node.id).filter(edge=>edge.category===category&&(!kind||pilotOther(edge,node.id).kind===kind));
}

function pilotNeighborsList(node, edges) {
  const entries=new Map();
  for(const edge of edges) {
    const other=pilotOther(edge,node.id);
    if(!entries.has(other.id)) entries.set(other.id,{other,edges:[]});
    entries.get(other.id).edges.push(edge);
  }
  if(!entries.size) return '<p class="muted">试点范围内未收录对应记录。</p>';
  return [...entries.values()].map(({other,edges:proof})=>
    '<article class="pilot-record pilot-neighbor"><div class="pilot-product-result">'+pilotButton(other,'查看 '+other.name)+
    '<small>'+html(other.key)+'</small></div><details><summary>'+html(other.name)+' · '+html(other.key)+' · '+proof.length+' 条依据</summary>'+
    pilotButton(other,'打开'+pilotKind[other.kind]+'页')+proof.map(pilotEvidence).join('')+'</details></article>').join('');
}

function pilotCandidates(node) {
  const routes = new Map();
  const add=(via,edge,first,ortholog=null)=>{
    const product=pilotOther(edge,via.id);
    if(!routes.has(product.id)) routes.set(product.id,{product,paths:[]});
    routes.get(product.id).paths.push({via,edge,first,ortholog});
  };
  if(node.kind==='receptor') {
    for(const edge of pilotRelated(node,'product','product')) add(node,edge,null);
  } else {
    for(const first of pilotRelated(node,'participant','receptor')) {
      const via=pilotOther(first,node.id);
      for(const edge of pilotRelated(via,'product','product')) add(via,edge,first);
      for(const ortholog of pilotRelated(via,'receptor','receptor').filter(edge=>edge.label==='跨物种同源')){
        const counterpart=pilotOther(ortholog,via.id);
        for(const edge of pilotRelated(counterpart,'product','product')) add(counterpart,edge,first,ortholog);
      }
    }
  }
  const query=pilotFold(pilot.candidateQuery);
  const matches=[...routes.values()].map(({product,paths})=>({
    product, paths:paths.filter(path=>!pilot.status||(pilot.status==='public'?path.edge.source==='公开来源':path.edge.source!=='公开来源'))
  })).filter(({product,paths})=>paths.length&&(!pilot.species||String(product.species||'').split(' / ').includes(pilot.species)))
    .filter(({product})=>!query||pilotFold([product.name,product.sku,product.tsid,...product.aliases].join(' ')).includes(query))
    .sort((a,b)=>Number(Boolean(b.product.cache?.description))-Number(Boolean(a.product.cache?.description))||a.product.name.localeCompare(b.product.name));
  return {matches,total:routes.size};
}

function renderPilotCandidateResults(node) {
  const {matches,total}=pilotCandidates(node);
  const pageSize=pilotCatalogIsVariant?pilotPageSize:Math.max(1,matches.length);
  const pages=Math.ceil(matches.length/pageSize);
  const page=Math.max(0,Math.min(pilot.candidatePage,pages-1));
  const from=page*pageSize;
  const range=pages>1?' · 显示 '+(from+1)+'–'+Math.min(from+pageSize,matches.length):'';
  return '<p class="muted" aria-live="polite">'+matches.length+' / '+total+' 个商品'+range+'</p>'+
    '<div class="pilot-results">'+matches.slice(from,from+pageSize).map(({product,paths})=>
    '<article class="pilot-record"><div class="pilot-product-result">'+
      pilotProductButton(product)+'<small>'+html(product.sku||product.tsid)+'</small></div><details><summary>'+html(product.name)+' · '+html(product.sku||product.tsid)+' · '+paths.length+' 条路径</summary>'+
      pilotButton(product,'打开商品页')+paths.map(({via,edge,first,ortholog})=>
      '<div class="pilot-path"><strong>'+html([first&&node.name,ortholog&&pilotOther(ortholog,via.id).name,via.name,product.name].filter(Boolean).join(' → '))+'</strong>'+
      (first?'<p>'+pilotButton(via,'打开受体 / 靶点页')+'</p>'+pilotEvidence(first):'')+(ortholog?pilotEvidence(ortholog):'')+pilotEvidence(edge)+'</div>').join('')+'</details></article>').join('')+
    (!matches.length?'<p class="muted">当前筛选下没有候选商品。未记录物种的记录不进入具体物种结果。</p>':'')+'</div>'+
    (pages>1?'<div class="chips" aria-label="候选分页">'+
      (page>0?button('pilot-candidate-page',page-1,'上一页候选'):'')+
      (page+1<pages?button('pilot-candidate-page',page+1,'下一页候选'):'')+'</div>':'');
}

function pilotProducts(node) {
  return '<section class="panel padded"><div class="panel-head"><h2>候选商品</h2>'+
    '<div class="filters">'+selectFilter('pilot-species','物种 / 反应性',[['','全部'],['人','人'],['鼠','鼠']],pilot.species)+
    selectFilter('pilot-status','商品边来源',[['','全部'],['project','项目'],['public','公开']],pilot.status)+'</div></div>'+
    (node.kind==='pathway'?'<p class="muted">路径由通路或功能进入受体、再到商品。标出同源跳转，供跨物种查找使用；原注释仍属于原物种。</p>':'')+
    '<label class="pilot-narrow">在候选中筛选 <input type="search" id="pilot-candidate-query" value="'+html(pilot.candidateQuery)+'" placeholder="商品名、SKU 或 TSID"></label>'+
    '<div id="pilot-candidate-results">'+renderPilotCandidateResults(node)+'</div></section>';
}

function updatePilotCandidates() {
  const results=byId('pilot-candidate-results');
  if(results) results.innerHTML=renderPilotCandidateResults(pilotNodes.get(pilot.id));
}

function pilotProjectRecords(node) {
  const rows=node.records||[];
  return '<section class="panel padded"><h2>身份与审核记录</h2>'+
    (node.standard?'<p>'+pilotBadge('公开查证注释')+' <code>'+html(node.standard)+'</code> '+link(node.url,'打开标准记录 ↗')+'</p>':
      '<p class="muted">当前没有已核查标准蛋白 ID。下方历史锚点保留原审核状态。</p>')+
    '<p>物种 '+html(node.species||'未记录')+'</p>'+
    (rows.length?'<div class="table-scroll"><table><thead><tr><th>原始记录</th><th>审核与归类</th><th>历史锚点</th></tr></thead><tbody>'+
      rows.map(row=>'<tr><td>'+html(row.original||row.name)+'<div>'+html(row.rel)+'</div><small>'+
        html(['索引行 '+row.indexRow,row.sheet&&row.sheet+' 行 '+row.row].filter(Boolean).join(' · '))+'</small></td>'+
        '<td>'+pilotStatus(row.state)+'<div>'+html([row.action,row.object,row.classification,row.projectState].filter(Boolean).join(' / '))+'</div></td>'+
        '<td>'+html(row.anchors||row.anchor||'未记录')+'<br><small>原表是否采用 '+html(row.adopted||'未记录')+'</small></td></tr>').join('')+
      '</tbody></table></div>':'<p class="muted">本条目没有独立项目审核记录。查看公开注释或关联来源。</p>')+'</section>';
}

function renderPilotProduct(node) {
  const data=filledProductRecord(node,{...node.product,cache:node.cache});
  const cache=data.cache;
  const related=pilotRelated(node,'product','receptor');
  const paths=new Map();
  const addPath=(receptor,edge,pathReceptor,ortholog)=>{
    for(const item of pilotRelated(pathReceptor,'participant','pathway')){
      const path=pilotOther(item,pathReceptor.id);
      if(!paths.has(path.id)) paths.set(path.id,{path,connections:[]});
      paths.get(path.id).connections.push({receptor,edge,item,ortholog,pathReceptor});
    }
  };
  for(const edge of related){
    const receptor=pilotOther(edge,node.id);
    addPath(receptor,edge,receptor,null);
    for(const ortholog of pilotRelated(receptor,'receptor','receptor').filter(e=>e.label==='跨物种同源')){
      addPath(receptor,edge,pilotOther(ortholog,receptor.id),ortholog);
    }
  }
  return '<section class="panel padded pilot-product-info"><h2>商品资料</h2><p>'+
    html([node.tsid,node.skuAmbiguous?'SKU 待核对 '+node.skuCandidates.join(' / '):node.sku,node.species||'物种未记录',node.type||'商品类型未标注'].filter(Boolean).join(' · '))+'</p>'+
    (node.skuAmbiguous?'<p class="muted">同一 TSID 有多个 SKU 候选，供应商详情暂不并入。</p>':'')+
    productDescription(node,data)+
    (cache.fetchedAt&&!node.skuAmbiguous?'<p>'+pilotBadge('项目采集快照')+' '+html(timestamp(cache.fetchedAt))+'</p>':'')+
    link(!node.skuAmbiguous&&(cache.url||data.mceSource?.url||node.url),'供应商商品记录 ↗')+
    '</section>'+renderEvidenceRoute(node)+(hasLapatinibModel(node)?renderMoleculePanel('product'):'')+pilotProductLinks(node,related)+renderChemicalStructure(node)+'<section class="panel padded"><h2>关联受体 / 靶点</h2>'+pilotNeighborsList(node,related)+'</section>'+
    '<section class="panel padded"><h2>可导航到的通路 / 功能</h2>'+
    (paths.size?[...paths.values()].map(({path,connections})=>'<details class="pilot-record"><summary>'+html(path.name)+' · '+html(path.origin)+'</summary>'+
      pilotButton(path,'打开通路 / 功能页')+connections.map(({receptor,edge,item,ortholog,pathReceptor})=>'<p>'+html([node.name,receptor.name,ortholog&&pathReceptor.name,path.name].filter(Boolean).join(' → '))+'</p>'+pilotEvidence(edge)+(ortholog?pilotEvidence(ortholog):'')+pilotEvidence(item)).join('')+'</details>').join(''):
      '<p class="muted">试点内未收录可回溯通路。</p>')+'</section>'+
    '<section class="panel padded"><h2>规格与供应</h2>'+productSpecifications(data)+'</section>'+
    '<section class="panel padded"><h2>技术资料</h2>'+productTechnical(data)+'</section>';
}

function pilotProductLinks(node, related) {
  const same=new Map(), cross=new Map();
  const add=(group,target,adjacent,first,second)=>{
    const other=pilotOther(adjacent,target.id);
    if(other.id===node.id||group.has(other.id)) return;
    group.set(other.id,{other,target,proof:[first,second,adjacent].filter(Boolean)});
  };
  for(const record of related) {
    const receptor=pilotOther(record,node.id);
    for(const item of pilotRelated(receptor,'product','product')) add(same,receptor,item);
    for(const first of pilotRelated(receptor,'participant','pathway')){
      const entry=pilotOther(first,receptor.id);
      if(entry.origin==='PTR 原通路标签'||entry.origin==='Phase3 Target 分组') continue;
      for(const second of pilotRelated(entry,'participant','receptor')){
        const target=pilotOther(second,entry.id);
        if(target.id===receptor.id) continue;
        for(const item of pilotRelated(target,'product','product')) add(cross,target,item,first,second);
      }
    }
  }
  for(const id of same.keys()) cross.delete(id);
  if(!same.size&&!cross.size) return '';
  const sort=(a,b)=>Number(Boolean(chemicalStructures[b.other.sku]))-Number(Boolean(chemicalStructures[a.other.sku]))||
    a.other.name.localeCompare(b.other.name);
  return '<section class="panel padded product-next"><h2>继续找商品</h2>'+
    [[cross,'通过功能或通路发现的其他商品'],[same,'共享受体或项目归类']].filter(([items])=>items.size).map(([items,title])=>
    '<h3>'+title+'</h3><div class="product-options">'+[...items.values()].sort(sort).slice(0,6).map(({other,target,proof})=>
      '<article><p>'+html(target.name)+'</p>'+pilotProductButton(other)+'<details><summary>查看关联依据</summary>'+
      proof.map(pilotEvidence).join('')+'</details></article>').join('')+'</div>').join('')+'</section>';
}

function renderPilotEntity(node) {
  return node.kind==='receptor' ? (node.id==='r:DEMO-R003'?renderMoleculePanel('receptor'):'')+pilotProjectRecords(node)+
    '<section class="panel padded"><h2>相关通路 / 功能</h2>'+pilotNeighborsList(node,pilotRelated(node,'participant','pathway'))+'</section>'+
    pilotProducts(node)+
    '<section class="panel padded"><h2>同源、组成和其他受体关系</h2>'+pilotNeighborsList(node,pilotRelated(node,'receptor','receptor'))+'</section>':
    '<section class="panel padded"><h2>通路 / 功能依据</h2><p>'+html(node.note||'本页展示试点样本中已收录的参与者与相关商品。')+'</p>'+
    link(node.url,'打开通路或 GO 原记录 ↗')+'<h3>关联受体 / 靶点</h3>'+pilotNeighborsList(node,pilotRelated(node,'participant','receptor'))+'</section>'+pilotProducts(node);
}

function renderPilotResults() {
  const matches=pilotSearch(pilot.query,pilot.kind);
  const from=pilot.page*pilotPageSize;
  return '<p class="muted">'+matches.length+' 条结果'+(matches.length?' · 显示 '+(from+1)+'–'+Math.min(from+pilotPageSize,matches.length):'')+'</p>'+
    '<div class="pilot-results">'+matches.slice(from,from+pilotPageSize).map(node=>
    '<div class="pilot-hit">'+pilotButton(node)+'<span>'+html(pilotKind[node.kind]+' · '+node.key)+'</span>'+pilotBadge(node.origin)+'</div>').join('')+'</div>'+
    '<div class="chips">'+(pilot.page>0?button('pilot-page',pilot.page-1,'上一页'):'')+
    (from+pilotPageSize<matches.length?button('pilot-page',pilot.page+1,'下一页'):'')+'</div>';
}

function renderPilot() {
  const node=pilotNodes.get(pilot.id);
  if(!node) {
    const count=kind=>activePilotData.nodes.filter(item=>item.kind===kind).length;
    return '<section class="panel padded pilot-index"><h2>'+(pilotCatalogIsVariant?'Variant 扩容目录':'P0–P1 试点目录')+'</h2><p>'+count('product')+' 个商品 · '+count('receptor')+' 个受体 / 靶点 · '+count('pathway')+' 个通路 / 功能入口</p>'+
      '<p class="muted">'+(pilotCatalogIsVariant?'Variant 页、商品货号与审核内容均为合成示例。':'试点覆盖 ALK1/BMP、EGFR/ERBB2、Integrin。来源和审核状态可在每个页面核对。')+'</p>'+
      '<label class="pilot-search-control">搜索试点目录 <input id="pilot-query" type="search" value="'+html(pilot.query)+'" placeholder="例如 DEMO-SKU-016、P37023、GO:0001525、BMP 信号"></label>'+
      '<div class="chips">'+[['','全部'],...Object.entries(pilotKind),['structure','带结构的小分子']].map(([value,label])=>button('pilot-kind',value,label,{active:pilot.kind===value})).join('')+'</div>'+
      '<div id="pilot-results">'+renderPilotResults()+'</div></section>';
  }
  return '<section class="panel padded pilot-heading"><div class="chips">'+button('pilot-home','','试点目录')+
    '</div>'+
    '<p class="eyebrow">'+html(pilotKind[node.kind])+'</p><h2 tabindex="-1">'+html(node.name)+'</h2><p>'+html(node.key)+'</p>'+pilotBadge(node.origin)+renderExpansionNavigation(node)+'</section>'+
    (node.kind==='product'?renderPilotProduct(node):renderEvidenceRoute(node)+renderPilotEntity(node));
}

function pilotAction(action,value) {
  if(action==='pilot-open') return pilotOpen(value);
  if(action==='pilot-home') return pilotReset();
  if(action==='pilot-kind'){pilot.kind=value;pilot.page=0;}
  if(action==='pilot-page') pilot.page=Number(value);
  if(action==='pilot-candidate-page'){
    pilot.candidatePage=Number(value);
    updatePilotCandidates();
    byId('pilot-candidate-query').scrollIntoView({block:'start'});
    byId('pilot-candidate-results').querySelector('.pilot-product-result button')?.focus({preventScroll:true});
    return;
  }
  window.scrollTo(0,0);
  render();
}

document.addEventListener('input',event=>{
  if(event.target.id==='pilot-query'){
    pilot.query=event.target.value;
    pilot.page=0;
    const results=byId('pilot-results');
    results.innerHTML=renderPilotResults();
    explorerAppearance.rows(results,'.pilot-hit');
  }
  if(event.target.id==='pilot-candidate-query'){
    pilot.candidateQuery=event.target.value;
    pilot.candidatePage=0;
    updatePilotCandidates();
  }
});

document.addEventListener('change',event=>{
  const filter={'pilot-species':'species','pilot-status':'status'}[event.target.id];
  if(filter){
    pilot[filter]=event.target.value;
    pilot.candidatePage=0;
    updatePilotCandidates();
  }
});
