const integrinFamilyId='r:DEMO-R006';
const familySampleProducts={
  'r:DEMO-R006':['p:DEMO-P018','p:DEMO-P019'],
  'r:a4b1':['p:DEMO-P017'],
  'r:itga4':['p:DEMO-P019'],
  'r:itgb1':['p:DEMO-P020']
};

function familyBranch(id,relationship){
  return pilotAdjacency.get(id).filter(edge=>edge.from===id&&edge.label===relationship);
}

function familyTree(){
  return {
    id:integrinFamilyId,
    children:familyBranch(integrinFamilyId,'家族成员').map(edge=>({
      id:edge.to, edge,
      children:familyBranch(edge.to,'组成亚基').map(member=>({id:member.to,edge:member,children:[]}))
    }))
  };
}

let familyChart;

function familyChartOptions(element){
  const style=getComputedStyle(element);
  const color=key=>style.getPropertyValue('--sunburst-'+key).trim();
  const products=(id,value,previewAll=false)=>{
    const entries=pilotRelated(pilotNodes.get(id),'product','product').filter(edge=>
      previewAll||familySampleProducts[id].includes(pilotOther(edge,id).id));
    return entries.map((edge,index)=>{
      const product=pilotOther(edge,id);
      return {id:id+'/'+product.id,name:product.name,value:value/entries.length,productId:product.id,
        relation:edge.label,itemStyle:{color:color(index%3===1?'product-light':'product')},label:{show:false}};
    });
  };
  const data=familyTree();
  const settled=familyId=>familyId===state.familyNode;
  const branch=(node,value,depth)=>{
    const known=pilotNodes.get(node.id);
    const childValue=node.children.length?value*.57:0;
    const matches=products(node.id,value-childValue,depth===1);
    const children=node.children.map(child=>branch(child,childValue/node.children.length,depth+1));
    if(matches.length) children.push(...(depth===1?[{
      id:node.id+'/products',name:'家族级商品',value:value-childValue,targetId:node.id,
      itemStyle:{color:color('catalog')},children:matches
    }]:matches));
    return {
      id:node.id,name:known.name.split(' / ')[0],value,targetId:node.id,relation:node.edge?.label,
      itemStyle:{color:settled(node.id)?color('selected'):color('level-'+depth)},
      label:{color:settled(node.id)?color('selected-text'):color(depth===1?'light-text':'dark-text')},
      children
    };
  };
  const disabled=name=>({id:'unavailable:'+name,name:name+'（未接入）',value:9,cursor:'default',
    itemStyle:{color:color('disabled')},label:{color:color('dark-text'),formatter:name},emphasis:{disabled:true}});
  return {
    animation:false,
    tooltip:{confine:true,formatter:({data})=>html(data.name)+(data.relation?'<br>'+html(data.relation):'')},
    series:[{
      type:'sunburst',sort:null,nodeClick:false,center:['50%','50%'],startAngle:109,
      radius:['29%','96%'],data:[branch(data,82,1),disabled('ERBB'),disabled('TGF-β')],
      itemStyle:{borderWidth:1,borderColor:color('paper')},
      label:{rotate:'tangential',minAngle:9,fontWeight:600,fontSize:12,color:color('dark-text')},
      emphasis:{focus:'ancestor',itemStyle:{borderWidth:2,borderColor:color('selected')}},
      blur:{itemStyle:{opacity:.77}},
      levels:[
        {},{radius:['29%','46%']},{radius:['46%','62%']},
        {radius:['62%','78%']},{radius:['78%','96%']}
      ]
    }]
  };
}

function refreshFamilyChart(){
  if(!familyChart||familyChart.isDisposed()) return;
  familyChart.setOption(familyChartOptions(familyChart.getDom()));
}

function mountFamilyChart(){
  familyChart=echarts.init(document.getElementById('family-sunburst'));
  refreshFamilyChart();
  familyChart.on('click',({data})=>{
    if(data.productId) act('pilot-open',data.productId);
    else if(data.targetId) act('family-pick',data.targetId);
  });
}

function renderFamilyTree(branch){
  const entity=pilotNodes.get(branch.id);
  return '<li>'+(branch.edge?'<span class="family-connection">'+html(branch.edge.label)+'</span>':'')+
    '<button type="button" data-action="family-pick" data-value="'+html(branch.id)+'" aria-pressed="'+
    String((state.familyNode||integrinFamilyId)===branch.id)+'">'+html(entity.name)+'</button>'+
    (branch.children.length?'<ul>'+branch.children.map(renderFamilyTree).join('')+'</ul>':'')+'</li>';
}

function renderFamilyDetail(id){
  const node=pilotNodes.get(id);
  const incoming=pilotAdjacency.get(id).find(edge=>edge.to===id&&['家族成员','组成亚基'].includes(edge.label));
  const products=pilotRelated(node,'product','product').filter(edge=>familySampleProducts[id]?.includes(pilotOther(edge,id).id));
  return '<header><h3>'+html(node.name)+'</h3><p class="muted">'+html(node.key)+' · '+html(node.origin)+'</p></header>'+
    (incoming?'<details class="family-source" open><summary>'+html(incoming.label)+'</summary>'+pilotEvidence(incoming)+'</details>':'')+
    '<h4>本节点的商品样本</h4>'+
    products.map(edge=>{
      const product=pilotOther(edge,id);
      return '<div class="family-product">'+pilotProductButton(product)+'<small>'+html(product.sku||product.key)+'</small>'+
        '<details><summary>商品关联依据</summary>'+pilotEvidence(edge)+'</details></div>';
    }).join('')+
    (!products.length?'<p class="muted">此节点的商品样本未接入。</p>':'')+
    '<p class="family-entity-link">'+pilotButton(node,'查看 '+node.name+' 完整记录')+'</p>';
}

function renderFamilies(){
  const root=familyTree();
  const active=state.familyNode||integrinFamilyId;
  return '<section class="panel padded family-console"><h1>蛋白家族旭日图</h1>'+
    '<div class="family-layout"><section class="family-navigation" aria-label="家族导航">'+
    '<div class="family-stage"><div id="family-sunburst" role="img" aria-label="蛋白家族旭日图，可通过旁边的节点列表选择"></div>'+
    '<div class="family-dial-core" aria-hidden="true"><b>Integrin</b><span>试点家族</span></div></div>'+
    '<p class="family-note muted">从内向外浏览家族、成员及亚基，细扇区是直接关联的商品。扇区角度用于布局。</p></section>'+
    '<div class="family-workspace"><section class="family-detail" aria-label="当前节点与商品" aria-live="polite">'+
    renderFamilyDetail(active)+'</section>'+
    '<details class="family-tree"><summary>用列表浏览层级</summary>'+
    '<div role="group" aria-label="Integrin 关系树"><ul>'+renderFamilyTree(root)+'</ul></div>'+
    '<p class="muted">ERBB、TGF-β 未接入。</p></details></div></div></section>';
}

function pickFamilyNode(id){
  if(!Object.hasOwn(familySampleProducts,id)||state.view!=='families'||!pilotNodes.has(id)) return;
  if(id===state.familyNode) return;
  state.familyNode=id;
  const consolePanel=document.querySelector('.family-console');
  for(const button of consolePanel.querySelectorAll('[data-action="family-pick"]')){
    button.setAttribute('aria-pressed',String(button.dataset.value===id));
  }
  consolePanel.querySelector('.family-detail').innerHTML=renderFamilyDetail(id);
  refreshFamilyChart();
}
