const byId = id => document.getElementById(id);
const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const link = (url, name = '查看来源 ↗') => url ? '<a target="_blank" rel="noopener noreferrer" href="'+html(url)+'">'+html(name)+'</a>' : '';
const colors = {protein:'#365bc2',product:'#087f70',pathway:'#7770c1',go:'#9d691b',complex:'#ba556a',family:'#ba556a',context:'#647488'};
const typeName = {protein:'蛋白 / 受体',product:'商品',pathway:'通路',go:'GO 功能',complex:'复合物',family:'家族',context:'研究背景'};
const views = [['pilot','试点目录'],['products','商品'],['network','网络'],['families','蛋白家族'],['discover','功能发现'],['pathway','通路'],['reactome','Reactome'],['sequence','蛋白序列'],['analytical','分析曲线'],['matrix','连接矩阵'],['compare','比较'],['context','研究背景'],['audit','来源与范围'],['visual-lab','可视实验室']];
const viewGlyphs={products:'product',network:'network',families:'receptor',pathway:'pathway',reactome:'reaction',
  sequence:'structure',analytical:'assay',matrix:'matrix',audit:'database'};
const state = {scene:scenes[0], view:'network', focus:scenes[0].focus, level:2, hops:1, source:'', species:'', type:'', edge:'', history:[], discover:'', familyNode:'', saved:[]};
Object.assign(state,{expPath:'',expEntity:'',expAccession:'',expOverlay:true,expSequence:null,
  expAssayKind:'parameter',expAssayScale:'log',expMatrixMode:'products',expMatrixSort:'degree',
  expMatrixQuery:'',expMatrixCell:'',expMatrixPage:0,expMatrixRowPage:0,expMotion:'research'});
state.networkExplosion=networkExplosionDefaults;
const stored = localStorage.getItem('scientific-explorer:list');
try { state.saved = (JSON.parse(stored) || []).filter(item=>scenes.some(scene=>scene.id===item.scene && scene.nodes.some(node=>node.id===item.id))); } catch {}
let chart, networkKey, networkStyleKey, zoom = 1, highlight = [];
const networkReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const find = id => state.scene.nodes.find(node=>node.id===id);
const findIn = (scene,id) => scene.nodes.find(node=>node.id===id);
const speciesMatches = node => !state.species || !node.species || node.species.split(' / ').includes(state.species);
const isSaved = id => state.saved.some(item=>item.scene===state.scene.id && item.id===id);
const button = (action, value, label, opts={}) =>
  '<button data-action="'+action+'" data-value="'+html(value)+'"'+(opts.active?' class="active" aria-pressed="true"':'')+'>'+
  (opts.glyph?expansionGlyph(opts.glyph):'')+html(label)+'</button>';
function chooseScene(id) {
  state.scene = scenes.find(scene=>scene.id===id);
  Object.assign(state,{focus:state.scene.focus, level:2,hops:1,edge:'',history:[],discover:'',species:'',type:''});
  highlight=[];
}
function focus(id) {
  if (!find(id)) return;
  if (id!==state.focus) state.history.push(state.focus);
  Object.assign(state,{focus:id,level:2,hops:1,edge:'',view:'network'});
  highlight=[];
}
function edges() {
  return state.scene.edges.filter(edge=>!state.source || edge.source===state.source);
}
function project() {
  const seen = new Set([state.focus]);
  for (let step=0;step<state.hops;step++) {
    const prior = new Set(seen);
    for (const edge of edges()) {
      if (prior.has(edge.from)) seen.add(edge.to);
      if (prior.has(edge.to)) seen.add(edge.from);
    }
  }
  const nodes = state.scene.nodes.filter(node=>seen.has(node.id) && (node.id===state.focus || speciesMatches(node)));
  const ids = new Set(nodes.map(node=>node.id));
  return {nodes,edges:edges().filter(edge=>ids.has(edge.from)&&ids.has(edge.to))};
}
function routes(start, distance=2) {
  const paths = new Map([[start,[]]]);
  const queue = [start];
  for (const id of queue) {
    const steps = paths.get(id);
    if (steps.length===distance || (id!==start && find(id).type==='product')) continue;
    for (const edge of edges()) {
      const next = edge.from===id ? edge.to : edge.to===id ? edge.from : '';
      if (!next || paths.has(next) || !speciesMatches(find(next))) continue;
      paths.set(next,[...steps,{edge,from:id,to:next}]);
      queue.push(next);
    }
  }
  return paths;
}
function pathText(path) {
  if(!path.length) return '';
  return [find(path[0].from).label,...path.map(step=>find(step.to).label)].join(' → ');
}
function evidenceList(list) {
  return list.length ? '<div class="evidence-list">'+list.map(edge=>'<div class="evidence '+(state.edge===edge.id?'selected':'')+'">'+button('edge',edge.id,edge.label) +edgeOrigin(edge)+'<p>'+html(find(edge.from).label)+' → '+html(find(edge.to).label)+'</p><small>'+html(edge.reference)+'</small>'+(edge.note?'<p>'+html(edge.note)+'</p>':'')+link(edge.url)+'</div>').join('')+'</div>' : '<p class="muted">当前筛选下没有关系。</p>';
}
function render() {
  releaseMoleculeViewer();
  disposeAnalyticalExpansion();
  if(typeof disposeReactomeExpansion==='function') disposeReactomeExpansion();
  familyChart?.dispose();
  familyChart=null;
  const nextNetworkKey=state.view==='network'
    ? JSON.stringify([state.scene.id,state.focus,state.level<2?state.level:2,state.hops,state.source,state.species])
    : null;
  const preserveGraph=chart && nextNetworkKey===networkKey;
  const previousGraph=preserveGraph?chart.getDom():null;
  const previousList=state.view==='network'?document.querySelector('.graph-list'):null;
  const listWasOpen=previousList?.open;
  const activeListButton=previousList?.contains(document.activeElement)?document.activeElement.dataset:null;
  if(!preserveGraph){
    chart?.dispose();
    chart=null;
    networkStyleKey=null;
  }
  networkKey=nextNetworkKey;
  const s = state.scene, current=find(state.focus);
  byId('hero').hidden=['product','pilot','families','reactome','sequence','analytical','matrix','visual-lab'].includes(state.view);
  byId('workspace').textContent='研究清单 · '+state.saved.length;
  byId('scenes').innerHTML=scenes.map((scene,index)=>{
    const active=state.view!=='families'&&scene===s;
    return '<section class="route '+(active?'chosen':'')+'"><small>0'+(index+1)+' / '+html(scene.theme)+'</small>'+button('scene',scene.id,scene.title,{active})+'</section>';
  }).join('');
  byId('hero').innerHTML='<div class="hero-copy"><p class="eyebrow">'+html(s.theme)+' / '+html(s.module)+'</p><h1>'+html(s.title)+'</h1><p>'+html(s.question)+'</p></div><div class="hero-stats"><div><b>'+s.nodes.filter(n=>n.type==='product').length+'</b><span>样本商品</span></div><div><b>'+s.nodes.length+'</b><span>实体</span></div><div><b>'+s.edges.length+'</b><span>可追溯关系</span></div></div>';
  byId('tabs').innerHTML=views.map(([id,label])=>button('view',id,label,{glyph:viewGlyphs[id],active:state.view===id||(id==='products'&&state.view==='product')})).join('');
  const layouts={pilot:renderPilot,families:renderFamilies,product:renderProduct,products:renderProducts,network:renderNetwork,discover:renderDiscover,pathway:renderPathway,compare:renderCompare,context:renderContext,audit:renderAudit,workspace:renderWorkspace,
    analytical:renderAnalyticalExpansion,matrix:renderMatrixExpansion,'visual-lab':renderVisualLab,
    reactome:()=>typeof renderReactomeExpansion==='function'?renderReactomeExpansion():'',sequence:()=>typeof renderSequenceExpansion==='function'?renderSequenceExpansion():''};
  const body=byId('body');
  body.innerHTML=layouts[state.view](current);
  if(previousGraph) byId('graph').replaceWith(previousGraph);
  if(listWasOpen){
    const list=body.querySelector('.graph-list');
    if(list){
      list.open=true;
      if(activeListButton){
        const target=[...list.querySelectorAll('[data-action]')].find(element=>
          element.dataset.action===activeListButton.action&&element.dataset.value===activeListButton.value);
        (target||list.querySelector('summary'))?.focus({preventScroll:true});
      }
    }
  }
  explorerAppearance.view(body,[state.scene.id,state.view,state.view==='pilot'?pilot.id:state.focus].join('|'));
  if(state.view==='pilot'&&!pilot.id) explorerAppearance.rows(byId('pilot-results'),'.pilot-hit');
  if(state.view==='network') preserveGraph?updateNetworkStyle():drawNetwork();
  if(state.view==='families') mountFamilyChart();
  if(state.view==='analytical') mountAnalyticalExpansion();
  if(state.view==='reactome'&&typeof mountReactomeExpansion==='function') mountReactomeExpansion();
  updatePageBack();
  renderTour();
}
function selectFilter(id, label, values, selected) {
  return '<label class="filter">'+label+'<select id="'+id+'" aria-label="'+html(label)+'">'+values.map(([value,text])=>'<option value="'+html(value)+'"'+(selected===value?' selected':'')+'>'+html(text)+'</option>').join('')+'</select></label>';
}
function filters(showType=false) {
  return '<div class="filters">'+selectFilter('source','证据来源',[['','全部'],['项目','项目'],['外部','外部']],state.source)+selectFilter('species','物种',[['','全部'],['人','人'],['鼠','鼠']],state.species)+(showType?selectFilter('type','商品类型',[['','全部'],...[...new Set(state.scene.nodes.filter(n=>n.type==='product').map(n=>n.detail))].map(x=>[x,x])],state.type):'')+'</div>';
}
function renderNetwork(node) {
  const {nodes,edges: visibleEdges}=project();
  node=nodes.find(item=>item.id===state.networkExplosion.entity)||node;
  const matrixTarget=findExpansionPilotTarget(node);
  const diagram=reactomeGraphPathways.get(node.detail);
  const selected=visibleEdges.find(edge=>edge.id===state.edge);
  const selectedProduct=selected?[find(selected.from),find(selected.to)].find(item=>item.type==='product'):null;
  const nearby=edges().filter(edge=>[edge.from,edge.to].includes(node.id));
  const candidates=productsFrom(node.id,state.hops).filter(([product])=>product.id!==node.id);
  const legend=Object.keys(colors).filter(type=>nodes.some(n=>n.type===type)).map(type=>'<span><i class="key '+type+'"></i>'+
    (['protein','pathway','complex','product'].includes(type)?expansionGlyph(type):'')+typeName[type]+'</span>').join('');
  const levels=['总览','模块','实体','证据'].map((label,index)=>button('level',index,'L'+index+' '+label,{active:index===state.level})).join('');
  const aggregate=state.level<2;
  const count=state.level===0?scenes.length:1;
  const summary=aggregate?count+(state.level===0?' 个研究领域':' 个研究模块'):nodes.length+' 个实体 · '+visibleEdges.length+' 条可见关系';
  return '<div class="grid"><section class="panel network"><div class="panel-head"><div><h2>关系网络</h2><p>'+summary+'</p></div><div class="levels" role="group" aria-label="图谱层级">'+levels+'</div></div>'+
    '<div class="controls">'+filters()+'<div class="levels" role="group" aria-label="图谱导航">'+button('hop',1,'1 跳',{active:state.hops===1})+button('hop',2,'2 跳',{active:state.hops===2})+button('back','','返回').replace('<button ','<button '+(state.history.length?'':'disabled ')+'title="返回上一个聚焦实体" ')+button('center','','回到中心')+'</div></div>'+
    (aggregate?'':renderNetworkExplosion(nodes,visibleEdges))+
    '<div class="network-viewport"><div id="graph" role="img" aria-label="关系图。可用下方列表访问实体和证据" aria-describedby="graph-instruction"></div>'+
    '<svg class="network-planes" aria-hidden="true"></svg>'+
    '<div class="graph-guide"><span class="graph-current">'+(selected?'证据 · '+html(selected.label):aggregate?'': '焦点 · '+html(node.label))+'</span><span id="graph-instruction">'+(aggregate?'点选领域或模块下钻':'点实体切换焦点 · 点连线查看证据 · 滚轮缩放')+'</span></div></div>'+
    (!aggregate?'<div class="legend" aria-label="图例"><div>'+legend+'</div><div><span><i class="graph-line"></i>项目</span><span><i class="graph-line external"></i>外部</span><span><i class="graph-line semantic"></i>语义锚点</span></div></div>':'')+
    '<details class="graph-list"><summary>用列表浏览实体与关系</summary><div class="chips">'+nodes.map(n=>button('focus',n.id,n.label,{active:n.id===state.focus})).join('')+'</div>'+evidenceList(visibleEdges)+'</details></section>'+
    '<aside class="panel inspector"><p class="eyebrow">'+(selected?'关系详情':typeName[node.type])+'</p><h2>'+html(selected ? selected.label : node.label)+'</h2>'+
    (selected?(selectedProduct?productButton(selectedProduct):'')+evidenceList([selected]):'<p class="identity">'+html([node.sku,node.detail,node.species].filter(Boolean).join(' · '))+'</p><p>'+html(node.note)+'</p>'+nodeOrigin(node)+(node.type==='product'?button('product',node.id,'商品详情'):link(node.url,'标准记录 ↗'))+
    '<div class="inspector-actions">'+button('view','discover','按功能找商品')+button('save',node.id,isSaved(node.id)?'移出研究清单':'加入研究清单')+
    (matrixTarget?button('exp-target-matrix',matrixTarget.id,'查看连接矩阵',{glyph:'matrix'}):'')+
    (diagram?button('reactome-resume',diagram.id,'打开 Reactome 反应图',{glyph:'reaction'}):'')+
    '</div>'+
    (diagram&&nearby.length?'<h3>参与蛋白</h3><div class="chips">'+nearby.filter(edge=>edge.to===node.id&&edge.label==='参与通路')
      .map(edge=>button('focus',edge.from,'查看 '+find(edge.from).label+' 的关系',{glyph:'protein'})).join('')+'</div>':'')+
    '<h3>'+ (state.level===3?'证据记录':'关联证据')+'</h3>'+evidenceList(nearby.slice(0,state.level===3?nearby.length:3))+(candidates.length?'<h3>关联商品</h3><div class="chips">'+candidates.map(([product])=>button('product',product.id,product.label)).join('')+'</div>':''))+'</aside></div>'+(node.id==='egfr'?renderMoleculePanel('receptor'):'');
}
function updateNetworkStyle() {
  const {amount,angle,...explosion}=state.networkExplosion;
  const session=networkExplosionSession(chart);
  const styleKey=JSON.stringify([document.documentElement.dataset.appearance,state.edge,highlight,networkReducedMotion.matches,
    Boolean(session),explosion]);
  syncNetworkExplosion();
  if(!chart||styleKey===networkStyleKey) return;
  networkStyleKey=styleKey;
  const style=getComputedStyle(chart.getDom());
  const color=(name,fallback)=>style.getPropertyValue('--graph-'+name).trim()||fallback;
  const ink=color('ink','#152745');
  const paper=color('canvas','#f7faff');
  const signal=color('signal','#dbe8ff');
  const selection=color('selection','#254c9c');
  const edgeColor=color('edge','#637693');
  const width=chart.getWidth();
  const height=chart.getHeight();
  const labelWidth=Math.min(144,Math.max(78,Math.floor(width/5)));
  const {nodes,edges:local}=project();
  const aggregate=state.level<2;
  const visual=networkExplosionVisual(nodes,local);
  const emphasized=edge=>highlight.includes(edge.id)||state.edge===edge.id||visual.traceEdge(edge);
  const endpoints=new Set(local.filter(emphasized).flatMap(edge=>[edge.from,edge.to]));
  const neighbors=nodes.filter(node=>node.id!==state.focus);
  const order=new Map(neighbors.map((node,index)=>[node.id,index]));
  const graphNodes=aggregate
    ? (state.level===0?scenes:[state.scene]).map((scene,index)=>({
      id:scene.id,name:(state.level===0?scene.theme:scene.module)+'\n'+scene.nodes.filter(node=>node.type==='product').length+' 件样本商品',
      symbol:'roundRect',symbolSize:[Math.min(156,Math.max(92,width/4.5)),56],
      x:index%2*190,y:Math.floor(index/2)*90,
      itemStyle:{color:paper,borderColor:edgeColor,borderWidth:2},
      label:{position:'inside',backgroundColor:'transparent',fontWeight:650},
      emphasis:{itemStyle:{color:signal,borderColor:selection}}
    }))
    : nodes.map(node=>{
      const focused=node.id===visual.selected;
      const endpoint=endpoints.has(node.id);
      const angle=2*Math.PI*(order.get(node.id)??0)/Math.max(neighbors.length,1)-Math.PI/2;
      const horizontal=Math.cos(angle);
      const vertical=Math.sin(angle);
      const position=focused?'bottom':horizontal>0.65?'right':horizontal<-0.65?'left':vertical<0?'top':'bottom';
      const longLabel=node.label.replace(/[^\x00-\x7f]/g,'XX').length>Math.floor(labelWidth/7);
      return {
        id:node.id,name:node.label,
        x:focused?0:width*0.38*horizontal,y:focused?0:height*0.35*vertical,
        fixed:node.id===state.focus,draggable:!session&&!visual.hidden(node.id),
        symbol:node.type==='product'?'roundRect':node.type==='complex'?'diamond':'circle',
        symbolSize:focused?37:endpoint?24:20,
        itemStyle:{color:focused?signal:color(node.type,colors[node.type]),
          borderColor:focused||endpoint?selection:paper,borderWidth:focused?3:endpoint?2:1.5,opacity:visual.nodeOpacity(node.id)},
        label:{position,distance:5,width:longLabel?labelWidth:null,overflow:'truncate',
          show:!visual.hidden(node.id),backgroundColor:focused?signal:paper,fontWeight:focused||endpoint?700:500,
          opacity:visual.nodeOpacity(node.id)},
        emphasis:{disabled:visual.hidden(node.id),itemStyle:{borderColor:selection,borderWidth:3},label:{width:null,overflow:'none',backgroundColor:signal}}
      };
    });
  const connected=new Set();
  const links=aggregate?[]:local.map(edge=>{
    const pair=JSON.stringify([edge.from,edge.to].sort());
    const parallel=connected.has(pair);
    connected.add(pair);
    return {
      id:edge.id,source:edge.from,target:edge.to,name:edge.label,ignoreForceLayout:parallel,
      value:Number(edge.from!==state.focus&&edge.to!==state.focus),
      lineStyle:{color:emphasized(edge)?selection:edgeColor,type:edge.label==='Semantic Binding Anchor'?'dotted':edge.source==='项目'?'solid':'dashed',
        width:emphasized(edge)?3.5:1.5,opacity:emphasized(edge)&&visual.edgeOpacity(edge)>0?1:visual.edgeOpacity(edge)}
    };
  });
  const expanded=state.hops>1;
  const initialView=chart.getOption()?.series?.length?{}:{zoom:aggregate?1:expanded?0.75:0.78};
  chart.setOption({animation:false,tooltip:{confine:true,trigger:'item',formatter:params=>html(params.name)},series:[{
    ...initialView,type:'graph',layout:aggregate||session?'none':'force',roam:true,draggable:!aggregate&&!session,cursor:'pointer',
    left:'12%',right:'12%',top:'17%',bottom:'15%',scaleLimit:{min:0.52,max:3.6},
    force:{layoutAnimation:!networkReducedMotion.matches,repulsion:520,gravity:expanded?0.16:0.08,edgeLength:expanded?[70,144]:[112,142]},
    autoCurveness:true,
    emphasis:{focus:'adjacency',lineStyle:{width:4,opacity:1,color:selection}},
    blur:{itemStyle:{opacity:0.46},lineStyle:{opacity:0.22},label:{opacity:0.5}},
    label:{show:true,color:ink,fontSize:12,fontFamily:'Segoe UI, Microsoft YaHei UI, sans-serif',backgroundColor:paper,padding:[3,5],borderRadius:2},
    labelLayout:{hideOverlap:true},data:graphNodes,links
  }]});
  if(session) paintNetworkExplosion(chart,session);
}

function drawNetwork() {
  chart=echarts.init(byId('graph'));
  zoom=1;
  updateNetworkStyle();
  const aggregate=state.level<2;
  if(!aggregate&&state.networkExplosion.amount>0) applyNetworkExplosionLayout();
  chart.on('click',event=>{
    const {nodes,edges:links}=project();
    const visual=networkExplosionVisual(nodes,links);
    if (event.dataType==='edge') {
      const edge=links.find(item=>item.id===event.data.id);
      if(edge&&visual.edgeOpacity(edge)>0) act('edge',edge.id);
      return;
    }
    if (aggregate) trackPage(()=>{
      if(state.scene.id!==event.data.id) chooseScene(event.data.id);
      state.level=state.level===0?1:2;
      render();
    });
    else if(!visual.hidden(event.data.id)){
      if(networkExplosionSession(chart)){
        state.networkExplosion={...state.networkExplosion,entity:event.data.id};
        state.edge='';
        render();
      } else {
        state.networkExplosion={...state.networkExplosion,entity:''};
        act('focus',event.data.id);
      }
    }
  });
  let pending;
  const currentChart=chart;
  chart.on('graphroam',event=>{
    const session=networkExplosionSession(currentChart);
    if(session){
      paintNetworkPlanes(currentChart,session);
      return;
    }
    if(!event.zoom) return;
    zoom*=event.zoom;
    clearTimeout(pending);
    pending=setTimeout(()=>{
      if(chart!==currentChart||networkExplosionSession(currentChart)) return;
      const next=zoom>1.38?Math.min(3,state.level+1):zoom<0.78?Math.max(0,state.level-1):state.level;
      if(next!==state.level){state.level=next;state.edge='';render();}
    },135);
  });
}
function productRoute(productId, matches, depth) {
  const options=edges().flatMap(edge=>{
    const from=edge.from===productId?edge.to:edge.to===productId?edge.from:null;
    const path=from?matches.get(from):null;
    return path&&path.length<depth?[ [...path,{edge,from,to:productId}] ]:[];
  });
  const construct=path=>Number(path.at(-1).edge.label.startsWith('售卖'));
  return options.sort((a,b)=>a.length-b.length||construct(b)-construct(a))[0];
}
function productsFrom(start, depth=2) {
  const matches=routes(start,depth);
  return state.scene.nodes.filter(n=>n.type==='product'&&n.id!==start&&speciesMatches(n)
    && (!state.type||state.type===n.detail)).flatMap(n=>{
    const path=productRoute(n.id,matches,depth);
    return path?[[n,path]]:[];
  });
}
function productButton(node) {
  return button('product',node.id,'查看 '+node.label+' 商品页').replace('<button ','<button class="product-cta" ');
}
function card(n,path=[]) {
  return '<article class="card"><p class="eyebrow product-type">'+html(n.detail)+'</p><h3>'+html(n.label)+'</h3><p class="identity">'+html([n.sku,n.id.startsWith('T')?n.id:'',n.species].filter(Boolean).join(' · '))+'</p><p>'+html(n.note)+'</p>'+
    (path.length?'<p class="path-text">候选路径 · '+html(pathText(path))+'</p><details><summary>查看路径依据</summary>'+evidenceList(path.map(step=>step.edge))+'</details>':'')+
    '<div class="card-actions">'+productButton(n)+button('focus',n.id,'查看关系')+(path.length?button('highlight',path[0].from+'|'+n.id,'高亮路径'):'')+button('save',n.id,isSaved(n.id)?'移出研究清单':'加入研究清单')+'</div>'+link(n.url,'供应商资料 ↗')+'</article>';
}
function renderDiscover() {
  const s=state.scene;
  const entries=s.nodes.filter(n=>['go','pathway','family','complex'].includes(n.type));
  const choice=entries.find(n=>n.id===state.discover)||entries[0];
  const candidates=choice?productsFrom(choice.id,3):[];
  return '<section class="panel padded"><div class="panel-head"><div><h2>从科研问题找商品</h2><p>按 GO、通路或家族找商品。路径箭头表示浏览顺序，关系类型与证据在卡片内展开。</p></div>'+filters(true)+'</div>'+
    '<div class="discovery">'+['go','pathway','family','complex'].filter(type=>entries.some(n=>n.type===type)).map(type=>'<div><b>'+typeName[type]+'</b><div class="chips">'+entries.filter(n=>n.type===type).map(n=>button('discover',n.id,n.label,{active:n===choice})).join('')+'</div></div>').join('')+'</div>'+
    (choice?'<div class="result-head"><h3>'+html(choice.label)+' · '+candidates.length+' 个候选</h3>'+link(choice.url,choice.detail+' ↗')+'</div>':'')+
    (choice?.id==='angio'?'<div class="chips">'+button('pilot-open',evidenceRouteIds.go,'查看血管生成证据路线')+'</div>':'')+
    groupDiscovery(candidates)+
    (candidates.length?'':'<p class="muted">当前样本与筛选条件下没有商品路径。</p>')+'</section>';
}
function groupDiscovery(candidates) {
  const groups=new Map();
  for(const entry of candidates) {
    const target=find(entry[1].at(-1).from);
    if(!groups.has(target.id)) groups.set(target.id,{target,entries:[]});
    groups.get(target.id).entries.push(entry);
  }
  const ordered=[...groups.values()].sort((a,b)=>Number(b.target.id==='vegfr2')-Number(a.target.id==='vegfr2'));
  return ordered.map(({target,entries})=>'<section class="discovery-group"><h3>'+html(target.label)+' · '+entries.length+' 个商品</h3><div class="cards">'+
    entries.map(([product,path])=>card(product,path)).join('')+'</div></section>').join('');
}

function demoProductLinks(node) {
  const anchors=edges().flatMap(edge=>{
    const other=edge.from===node.id?edge.to:edge.to===node.id?edge.from:null;
    return other&&['protein','complex','family'].includes(find(other).type)?[find(other)]:[];
  });
  const same=new Map(), cross=new Map();
  for(const from of anchors) {
    for(const [other,path] of productsFrom(from.id,1)) {
      if(other.id!==node.id) same.set(other.id,{other,note:from.label,path});
    }
    for(const edge of edges()) {
      const id=edge.from===from.id?edge.to:edge.to===from.id?edge.from:null;
      const entry=id?find(id):null;
      if(!entry||!['go','pathway'].includes(entry.type)) continue;
      for(const [other,path] of productsFrom(entry.id,2)){
        if(other.id===node.id||path.at(-1).from===from.id) continue;
        if(!cross.has(other.id)) cross.set(other.id,{other,note:entry.label+' → '+find(path.at(-1).from).label,path});
      }
    }
  }
  for(const id of same.keys()) cross.delete(id);
  return (same.size||cross.size)?'<section class="panel padded product-next" id="related-products"><h2>继续找商品</h2>'+
    [[cross,'通过功能或通路发现的其他商品'],[same,'共享受体或项目归类']].filter(([items])=>items.size).map(([items,title])=>
      '<h3>'+title+'</h3><div class="product-options">'+[...items.values()].sort((a,b)=>Number(b.other.id==='DEMO-P006')-Number(a.other.id==='DEMO-P006')).slice(0,8).map(({other,note,path})=>
        '<article><p>'+html(note)+'</p>'+productButton(other)+'<details><summary>查看关联依据</summary>'+
        '<p>'+html(pathText(path))+'</p>'+evidenceList(path.map(step=>step.edge))+'</details></article>').join('')+'</div>').join('')+'</section>':'';
}

function renderPathway() {
  const s=state.scene;
  const diagram=s===reactomeGraphScene?reactomeGraphPathways.get(reactomeDefaultPath):null;
  const cols=s.groups.map(([label,...ids])=>'<div class="compartment"><small>'+html(label)+'</small>'+
    ids.filter(id=>speciesMatches(find(id))).map(id=>button('focus',id,find(id).label)).join('')+'</div>');
  const overlap=s.id==='egfr'?'<section class="panel padded"><h2>两条通路的参与者</h2><p>仅统计演示所选参与者。'+badge('LLM 整理·样本交集','llm')+'</p><table><thead><tr><th>分支</th><th>分支受体</th><th>共享 · SHC1 / GRB2 / SOS1</th></tr></thead><tbody><tr><td>'+link(egfr,'EGFR–SHC1 ↗')+'</td><td>EGFR</td><td class="heat">● ● ●</td></tr><tr><td>'+link(erbb2,'ERBB2–SHC1 ↗')+'</td><td>ERBB2</td><td class="heat">● ● ●</td></tr></tbody></table></section>':'';
  return '<section class="panel padded"><div class="panel-head"><div><h2>'+html(s.mapTitle)+'</h2><p>'+ (s.id==='integrin'?'从家族到复合物的组成导航':'按反应阶段浏览选定参与者与来源')+'</p></div>'+filters()+'</div><div class="pathway-map">'+cols.join('<span class="map-arrow" aria-hidden="true">'+(s.id==='integrin'?'›':'→')+'</span>')+'</div>'+
    (s.id==='alk'?'<p>胞外 BMP9 / BMP10 与膜上 ACVRL1 结合。SMAD1 展示所选下游读出。</p>':'')+
    '<div class="chips">'+(diagram?button('reactome-open',diagram.id,'打开 Reactome 反应图',{glyph:'reaction'})+reactomeGraphButton(diagram):'')+
    s.nodes.filter(n=>n.type==='pathway').map(n=>link(n.url,n.detail+' ↗')).join(' ')+'</div>'+evidenceList(edges().filter(e=>/通路|配体结合|组成亚基|家族成员|异源/.test(e.label)))+'</section>'+overlap;
}
function renderCompare() {
  const s=state.scene;
  const list=s.nodes.filter(n=>n.type==='product'&&speciesMatches(n)&&(!state.type||n.detail===state.type)&&edges().some(e=>e.from===n.id||e.to===n.id));
  const assays = s.id==='egfr'?renderAnalyticalSummary():'';
  return '<section class="panel padded"><div class="panel-head"><div><h2>比较同场景商品</h2><p>通过身份、类型、关联对象和证据比较研究工具。</p></div>'+filters(true)+'</div><div class="table-scroll"><table><thead><tr><th>商品</th><th>类型 / 物种</th><th>关联对象与依据</th><th>清单</th></tr></thead><tbody>'+list.map(n=>'<tr><td>'+productButton(n)+'<div class="identity">'+html(n.sku||n.id)+'</div>'+link(n.url,'供应商资料 ↗')+'</td><td>'+html(n.detail)+'<br>'+html(n.species||'见测定')+'</td><td>'+edges().filter(e=>e.from===n.id).map(e=>'<div>'+html(find(e.to).label+' · '+e.label)+' '+link(e.url)+'</div>').join('')+'</td><td>'+button('save',n.id,isSaved(n.id)?'移出研究清单':'加入研究清单')+'</td></tr>').join('')+'</tbody></table></div></section>'+
    assays;
}
function renderContext() {
  const s=state.scene;
  if(s.id==='alk') return '<section class="panel padded"><h2>身份与构建体</h2><p>'+badge('公开来源·UniProt 与供应商资料','public')+' '+badge('LLM 整理·覆盖条带','llm')+'</p><div class="table-scroll"><table><thead><tr><th>对象</th><th>TaxID</th><th>UniProt</th><th>商品覆盖</th></tr></thead><tbody><tr><td>'+button('focus','acvrl1','人 ACVRL1 / ALK1')+'</td><td>9606</td><td>'+link(uni('P37023'),'P37023 ↗')+'</td><td><div class="construct"><i></i></div>D22–Q118 · Fc</td></tr><tr><td>'+button('focus','acvrl1-mouse','鼠 Acvrl1')+'</td><td>10090</td><td>'+link(uni('Q61288'),'Q61288 ↗')+'</td><td><div class="construct"><i></i></div>D23–P119 · Fc</td></tr></tbody></table></div><p class="muted">条带按约 500 aa 的全长蛋白比例展示样例构建体的覆盖区段。</p><div class="review"><b>待审核身份冲突</b><p>演示一条合成的身份冲突。待审核记录需核对标准身份。</p>'+link(uni('Q9UM73'),'ALK Q9UM73 ↗')+'</div></section>'+
    '<section class="panel padded"><h2>表达、疾病与结构</h2><div class="table-scroll"><table><thead><tr><th>RNA 数据集</th><th>内皮细胞</th><th>淋巴内皮细胞</th><th>脂肪细胞</th></tr></thead><tbody><tr><td>HPA v24 · 全身单细胞</td><td class="heat">类型增强</td><td class="heat">类型增强</td><td class="heat">类型增强</td></tr><tr><td>HPA v24 · 脑单核</td><td class="heat strong">类型富集</td><td class="missing">样本未列</td><td class="missing">样本未列</td></tr></tbody></table></div><p class="muted">颜色对应 HPA 定性类别。RNA 表达和商品适用性需分别核对。</p><div class="cards">'+s.nodes.filter(n=>n.type==='context').map(n=>'<article class="card"><p class="eyebrow">'+html(n.detail)+'</p><h3>'+html(n.label)+'</h3>'+nodeOrigin(n)+'<p>'+html(n.note)+'</p>'+link(n.url)+(n.id==='4fao'?'<p>'+link('https://www.rcsb.org/3d-view/4FAO','打开 3D 结构 ↗')+'</p>':'')+'</article>').join('')+'</div></section>';
  const nodes=s.nodes.filter(n=>['protein','complex','family'].includes(n.type));
  return '<section class="panel padded"><h2>身份与研究背景</h2><div class="cards">'+nodes.map(n=>'<article class="card"><p class="eyebrow">'+html(n.detail)+'</p><h3>'+html(n.label)+'</h3><p>'+html(n.note)+'</p>'+button('focus',n.id,'查看关系')+' '+link(n.url)+'</article>').join('')+'</div></section>';
}
function renderWorkspace() {
  const entries=state.saved.map(item=>{
    const scene=scenes.find(s=>s.id===item.scene);
    return {node:findIn(scene,item.id),scene};
  });
  return '<section class="panel padded"><div class="panel-head"><div><h2>研究清单</h2><p>收藏商品、靶点和通路。导出包含关系路径与证据来源。</p></div>'+(entries.length?button('export','','导出 CSV'):'')+'</div>'+
    (entries.length?'<div class="cards">'+entries.map(({node,scene})=>'<article class="card"><p class="eyebrow">'+html(scene.title)+'</p><h3>'+html(node.label)+'</h3><p>'+html([node.sku,node.detail,node.species].filter(Boolean).join(' · '))+'</p>'+
      '<p class="muted">'+scene.edges.filter(e=>e.from===node.id||e.to===node.id).length+' 条关联证据</p><div class="card-actions">'+(node.type==='product'?button('open-saved-product',scene.id+'|'+node.id,'查看 '+node.label+' 商品页'):'')+button('open-saved',scene.id+'|'+node.id,'查看关联')+button('remove',scene.id+'|'+node.id,'移除')+'</div></article>').join('')+'</div>':'<p class="muted">清单为空。可从实体详情或商品比较加入条目。</p>')+'</section>';
}
function persist() {
  localStorage.setItem('scientific-explorer:list',JSON.stringify(state.saved));
}
function exportList() {
  const line = cells => cells.map(cell=>'"'+String(cell??'').replaceAll('"','""')+'"').join(',');
  const output=[line(['演示路线','对象','类型','SKU','内部 ID','物种','关系路径','来源','依据及记录 ID','来源链接','商品或标准链接'])];
  for (const entry of state.saved) {
    const scene=scenes.find(item=>item.id===entry.scene);
    const node=findIn(scene,entry.id);
    const adjacent=scene.edges.filter(edge=>edge.from===node.id||edge.to===node.id);
    for (const edge of adjacent.length?adjacent:[null]) {
      output.push(line([scene.title,node.label,node.detail,node.sku,node.id,node.species,
        edge?findIn(scene,edge.from).label+' → '+edge.label+' → '+findIn(scene,edge.to).label:'',
        edge?.source,edge?.reference,edge?.url,node.url]));
    }
  }
  const url=URL.createObjectURL(new Blob(['\ufeff',output.join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url; a.download='scientific-explorer-research.csv'; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const pageHistory=[];
let trackingPage=false;

function pageSnapshot() {
  const {saved,...current}=state;
  return {current:{...current,history:[...current.history]},pilot:{...pilot},presentation,
    highlight:[...highlight],scroll:window.scrollY,
    expanded:[...byId('body').querySelectorAll('details')].flatMap((element,index)=>element.open?[index]:[]),
    focus:document.activeElement?.dataset.action ? {
      action:document.activeElement.dataset.action,value:document.activeElement.dataset.value
    } : null};
}

function pageKey({current,pilot,presentation}) {
  const {view,scene,focus,discover,edge}=current;
  return JSON.stringify([view,scene.id,focus,discover,edge,view==='pilot'?pilot.id:'',
    view==='pilot'?pilot.page:0,view==='reactome'?current.expPath:null,presentation?.tour.id,presentation?.index]);
}

function updatePageBack() {
  byId('page-back').disabled=!pageHistory.length;
}

function trackPage(change) {
  if(trackingPage) return change();
  const before=pageSnapshot();
  trackingPage=true;
  try {
    const result=change();
    if(pageKey(before)!==pageKey(pageSnapshot())) pageHistory.push(before);
    return result;
  } finally {
    trackingPage=false;
    updatePageBack();
  }
}

function restorePage() {
  const previous=pageHistory.pop();
  if(!previous) return;
  Object.assign(state,previous.current);
  Object.assign(pilot,previous.pilot);
  presentation=previous.presentation;
  highlight=previous.highlight;
  render();
  const details=byId('body').querySelectorAll('details');
  for(const index of previous.expanded) if(details[index]) details[index].open=true;
  window.scrollTo(0,previous.scroll);
  const target=previous.focus&&[...document.querySelectorAll('[data-action]')].find(element=>
    element.dataset.action===previous.focus.action&&element.dataset.value===previous.focus.value&&element.getClientRects().length
  );
  (target||document.querySelector('.pilot-heading h2, .product-intro h2')||byId('search'))?.focus({preventScroll:true});
}

function act(action,value) {
  if(action==='page-back') return restorePage();
  return trackPage(()=>performAction(action,value));
}

function performAction(action,value) {
  if(action.startsWith('reactome-')&&typeof handleReactomeExpansion==='function') return handleReactomeExpansion(action,value);
  if(action==='exp-reactome-graph'){
    if(!reactomeGraphPathways.has(value)) return;
    if(state.scene!==reactomeGraphScene) chooseScene(reactomeGraphScene.id);
    focus(value);
    render();
    return;
  }
  if(action.startsWith('exp-matrix-')) return expansionMatrixAction(action,value);
  if(action==='exp-target-matrix'){
    const node=pilotNodes.get(value);
    if(!node) return;
    Object.assign(state,{view:'matrix',expMatrixQuery:node.standard||node.key,expMatrixCell:node.id+'|',expMatrixPage:0,expMatrixRowPage:0});
    render();
    return;
  }
  if(action==='exp-graph'){
    const target=findExpansionGraphTarget(value);
    if(!target) return;
    chooseScene(target.scene.id);
    focus(target.node.id);
    render();
    return;
  }
  if(action==='family-pick') return pickFamilyNode(value);
  if(action==='scene'){chooseScene(value);if(['workspace','product','pilot','families'].includes(state.view))state.view='network';}
  if(action.startsWith('pilot-')){
    byId('hits').innerHTML='';
    return pilotAction(action,value);
  }
  if(action==='view'&&value==='pilot') return pilotReset();
  if(action==='view') state.view=value;
  if(action==='focus') focus(value);
  if(action==='product'){focus(value);state.view='product';window.scrollTo(0,0);render();document.querySelector('.product-intro h2')?.focus({preventScroll:true});return;}
  if(action==='product-jump'){byId('product-'+value)?.scrollIntoView({block:'start'});return;}
  if(action.startsWith('tour-')) return tourAction(action,value);
  if(action==='highlight'){
    const [start,end]=value.split('|');
    focus(start);
    const path=productRoute(end,routes(start,3),3)||[];
    highlight=path.map(step=>step.edge.id);
    state.hops=Math.max(1,path.length);
  }
  if(action==='discover') state.discover=value;
  if(action==='level'){state.level=Number(value);state.edge='';}
  if(action==='hop'){state.hops=Number(value);state.level=2;state.edge='';}
  if(action==='edge'){
    const edge=state.scene.edges.find(item=>item.id===value);
    if(!edge) return;
    if(state.view!=='network'||!project().edges.includes(edge)) focus(edge.from);
    state.edge=value;state.level=3;state.view='network';
  }
  if(action==='center'){focus(state.scene.focus);state.history=[];networkKey=null;}
  if(action==='back'&&state.history.length){state.focus=state.history.pop();state.level=2;state.edge='';}
  if(action==='save'){
    const removing=isSaved(value);
    if(removing) state.saved=state.saved.filter(item=>item.scene!==state.scene.id||item.id!==value);
    else state.saved.push({scene:state.scene.id,id:value});
    persist();
    explorerAppearance.confirmation(removing?'已移出研究清单':'已加入研究清单');
  }
  if(action==='remove'){
    state.saved=state.saved.filter(item=>item.scene+'|'+item.id!==value);
    persist();
    explorerAppearance.confirmation('已移出研究清单');
  }
  if(action==='open-saved'||action==='open-saved-product'||action==='search'){
    const [scene,id]=value.split('|');chooseScene(scene);state.source='';focus(id);
    if(action==='open-saved-product') return act('product',id);
    if(action==='search'){if(find(id).type==='product')state.view='product';byId('hits').innerHTML='';byId('search').value='';}
  }
  if(action==='export') return exportList();
  render();
}
document.addEventListener('click',event=>{
  const target=event.target.closest('[data-action]');
  if(target) {
    if(target.dataset.action==='page-back') restorePage();
    else trackPage(()=>{
      const activate=()=>performAction(target.dataset.action,target.dataset.value);
      if(!followTourClick(target,activate)) activate();
    });
  } else if(!event.target.closest('.search')) byId('hits').innerHTML='';
});
byId('workspace').addEventListener('click',()=>act('view','workspace'));
document.addEventListener('change',event=>{
  if(event.target.id==='appearance'){
    updateNetworkStyle();
    refreshFamilyChart();
  }
  if(['source','species','type'].includes(event.target.id)){
    state[event.target.id]=event.target.value;state.edge='';render();
  }
});
byId('search').addEventListener('input',event=>{
  const query=event.target.value.trim().toLowerCase();
  const hits=query?scenes.flatMap(scene=>scene.nodes.filter(n=>[n.label,n.id,n.sku,n.detail].join(' ').toLowerCase().includes(query)).map(n=>button('search',scene.id+'|'+n.id,[n.label,n.sku||n.detail,n.id.startsWith('T')?n.id:''].filter(Boolean).join(' · ')))).slice(0,10):[];
  const pilotHits=query?pilotSearch(query,'').slice(0,5).map(node=>pilotButton(node,(pilotCatalogIsVariant?'扩容':'试点')+' · '+pilotKind[node.kind]+' · '+node.name)):[];
  byId('hits').innerHTML=query?([...hits,...pilotHits].join('')||'<p>无匹配项</p>'):'';
  explorerAppearance.rows(byId('hits'),'button');
});
byId('search').addEventListener('keydown',event=>{
  if(event.key==='Escape')byId('hits').innerHTML='';
  if(event.key==='Enter')byId('hits').querySelector('button')?.click();
});
document.addEventListener('keydown',event=>{
  if(event.altKey&&event.key==='ArrowLeft'&&pageHistory.length){event.preventDefault();restorePage();}
});
window.addEventListener('resize',()=>{
  chart?.resize();
  const session=networkExplosionSession(chart);
  if(session) paintNetworkExplosion(chart,session);
  familyChart?.resize();
});
networkReducedMotion.addEventListener('change',()=>{
  updateNetworkStyle();
  const session=networkExplosionSession(chart);
  if(session&&networkReducedMotion.matches) moveNetworkExplosion(chart,session,false);
});
const catalogScript=document.createElement('script');
catalogScript.src=pilotCatalogIsVariant?'demo-variant-catalog.js':'demo-catalog.js';
function reportMissingCatalog(){
  byId('hero').hidden=true;
  byId('body').textContent='无法读取 '+catalogScript.getAttribute('src')+'。请重建对应数据集后重开目录。';
}
catalogScript.addEventListener('load',()=>{
  const data=pilotCatalogIsVariant
    ? (typeof variantPilotData==='undefined'?null:variantPilotData)
    : (typeof pilotData==='undefined'?null:pilotData);
  if(!data) return reportMissingCatalog();
  initializePilotData(data);
  if(pilotCatalogIsVariant){
    document.title='Scientific Explorer | Variant 扩容目录';
    state.view='pilot';
  }
  render();
});
catalogScript.addEventListener('error',reportMissingCatalog);
document.head.append(catalogScript);
