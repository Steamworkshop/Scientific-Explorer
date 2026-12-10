const reactomeDefaultPath='R-HSA-177929';
const reactomeIndex=Object.fromEntries(Object.values(reactomeExpansionData).map(path=>[
  path.id,{
    nodes:new Map(path.nodes.map(node=>[String(node[0]),node])),
    events:new Map(path.events.map(event=>[String(event[0]),event]))
  }
]));
const reactomeKinds={
  Protein:'蛋白',Complex:'复合物',Chemical:'小分子',EntitySet:'实体集合',
  EncapsulatedNode:'子通路',ComplexDrug:'药物复合物',EntitySetDrug:'药物集合',ProcessNode:'过程'
};
const reactomeRoles={INPUT:'输入',OUTPUT:'产物',CATALYST:'催化',ACTIVATOR:'激活',INHIBITOR:'抑制'};
let reactomeViewport;

const reactomeGraphScene=scenes.find(scene=>scene.id==='egfr');
const reactomeGraphPathways=new Map();
for(const path of Object.values(reactomeExpansionData)){
  const accessions=new Set(path.nodes.map(row=>path.references[row[1]])
    .filter(ref=>ref?.[5]===48887&&ref[1].startsWith('uniprot:')).map(ref=>ref[1].slice(8)));
  const participants=reactomeGraphScene.nodes.filter(node=>node.type==='protein'&&node.species==='人'&&accessions.has(node.detail));
  if(!participants.length) continue;
  reactomeGraphPathways.set(path.id,path);
  const url=reactomeRecord(path.id);
  reactomeGraphScene.nodes.push(entity(path.id,path.title,'pathway',path.id,url,'Reactome 人源通路 · Release '+path.release,'人'));
  for(const participant of participants){
    reactomeGraphScene.edges.push(relation(participant.id,path.id,'参与通路','外部',
      'Reactome '+path.id+' · UniProt '+participant.detail,url,
      'Reactome 离线示意图含同一人源 UniProt 登录号的蛋白实体。'));
  }
}

function reactomeGraphButton(path){
  return reactomeGraphPathways.has(path.id)
    ? button('exp-reactome-graph',path.id,'在关系图中查看 '+path.title,{glyph:'network'})
    : '';
}

function reactomePath(){
  return reactomeExpansionData[state.expPath]||reactomeExpansionData[reactomeDefaultPath];
}

function reactomeRecord(stableId){
  return stableId?'https://reactome.org/content/detail/'+encodeURIComponent(stableId):'';
}

function reactomeIndexEntry(path,id){
  const index=reactomeIndex[path.id];
  return index.nodes.get(String(id))||index.events.get(String(id));
}

function reactomePicked(path){
  if(state.expEntity && reactomeIndexEntry(path,state.expEntity)) return String(state.expEntity);
  if(state.expAccession&&reactomeNodeChoices(path,state.expAccession).length>1) return '';
  return String(path.events.find(event=>event[2]==='R-HSA-177922')?.[0]||path.events[0]?.[0]||'');
}

function reactomeTargetMatches(path,dbId){
  const evidence=new Map();
  function traverse(currentId,depth,visited){
    if(visited.has(currentId)) return;
    const item=path.references[currentId];
    if(!item) return;
    const [stableId,identifier,name,kind,children,species]=item;
    const accession=identifier.startsWith('uniprot:')?identifier.slice('uniprot:'.length):'';
    if(accession && species===48887){
      for(const target of activePilotData.nodes){
        if(target.kind!=='receptor'||target.species!=='人'||target.standard!==accession) continue;
        const previous=evidence.get(target.id);
        if(!previous||previous.depth>depth) evidence.set(target.id,{target, accession, stableId, name, depth});
      }
    }
    const next=new Set(visited).add(currentId);
    for(const child of children) traverse(child,depth+1,next);
  }
  traverse(dbId,0,new Set());
  return [...evidence.values()];
}

function reactomeEntriesForTarget(node){
  if(!node||node.species!=='人'||!node.standard) return [];
  return Object.values(reactomeExpansionData).filter(path=>
    path.nodes.some(row=>reactomeTargetMatches(path,row[1]).some(mapping=>mapping.target.id===node.id))
  ).map(path=>({id:path.id,title:path.title,accession:node.standard}));
}

function reactomeNodeChoices(path,accession){
  const direct=path.nodes.filter(node=>path.references[node[1]]?.[1]==='uniprot:'+accession&&
    path.references[node[1]][5]===48887);
  const matching=direct.length?direct:path.nodes.filter(node=>
    reactomeTargetMatches(path,node[1]).some(mapping=>mapping.accession===accession));
  return matching.map(node=>String(node[0]));
}

function reactomeTargetProducts(mapping){
  const products=new Map();
  for(const edge of pilotRelated(mapping.target,'product','product')){
    const node=pilotOther(edge,mapping.target.id);
    if(!products.has(node.id)) products.set(node.id,{node,evidence:[]});
    products.get(node.id).evidence.push(edge);
  }
  return [...products.values()];
}

function reactomeMappedTargets(path,ids){
  const matches=new Map();
  for(const id of ids){
    const selected=reactomeIndex[path.id].nodes.get(String(id));
    if(!selected) continue;
    for(const match of reactomeTargetMatches(path,selected[1])){
      const previous=matches.get(match.target.id);
      if(!previous||previous.depth>match.depth) matches.set(match.target.id,match);
    }
  }
  return [...matches.values()];
}

function renderReactomeProducts(products,expanded=false){
  const visible=expanded?products:products.slice(0,12);
  return '<p class="reactome-count">显示 '+visible.length+' / '+products.length+' 个项目靶点关联商品</p>'+
    (products.length?visible.map(({node,evidence})=>'<details class="reactome-product"><summary>'+html(node.name)+' · '+
      html(node.sku||node.key)+'</summary>'+pilotProductButton(node)+evidence.map(pilotEvidence).join('')+'</details>').join(''):
      '<p class="muted">当前筛选没有项目靶点关联商品记录。</p>')+
    (visible.length<products.length?'<button type="button" data-rx-more>显示全部 '+products.length+' 个</button>':'');
}

function renderReactomeTargets(mappings){
  if(!mappings.length) return '<p class="muted">当前节点没有已核对的项目靶点映射。</p>';
  return '<div class="reactome-targets">'+mappings.map(mapping=>{
    const products=reactomeTargetProducts(mapping);
    return '<section class="reactome-target" data-rx-target="'+html(mapping.target.id)+'"><h4>'+expansionGlyph('receptor')+html(mapping.target.name)+' · '+html(mapping.accession)+'</h4>'+
      '<p class="muted">'+(mapping.depth?'复合物或实体集合中的成员。':'人源 UniProt 登录号一致。保留 Reactome 的区室和修饰状态。')+'</p>'+
      '<div class="chips">'+pilotButton(mapping.target,'打开 '+mapping.target.name+' 靶点页')+
      link(reactomeRecord(mapping.stableId),'映射源记录 ↗')+'</div>'+
      (state.expOverlay?'<label class="reactome-product-search">筛选商品 <input type="search" data-rx-search placeholder="名称或 SKU"></label>'+
        '<div class="reactome-product-results">'+renderReactomeProducts(products)+'</div>':'')+'</section>';
  }).join('')+'</div>';
}

function filterReactomeProducts(section,expanded=false){
  if(!section) return;
  const target=pilotNodes.get(section.dataset.rxTarget);
  if(!target) return;
  const query=pilotFold(section.querySelector('[data-rx-search]').value);
  const products=reactomeTargetProducts({target}).filter(({node})=>
    [node.name,node.sku,node.key].some(field=>pilotFold(field).includes(query)));
  section.querySelector('.reactome-product-results').innerHTML=renderReactomeProducts(products,expanded);
}

function renderReactomeInspector(path){
  const id=reactomePicked(path);
  if(!id) return '<h3>选择图中的科研记录</h3><p class="muted">同一个 UniProt 登录号可对应多个区室、修饰状态或复合物节点。</p>';
  const index=reactomeIndex[path.id];
  const entity=index.nodes.get(id);
  const event=index.events.get(id);
  const connector=path.wires.filter(wire=>String(event?wire[1]:wire[0])===id);
  const stableId=event?.[2]||path.references[entity?.[1]]?.[0];
  const name=event?.[3]||path.references[entity?.[1]]?.[2]||entity?.[2]||path.title;
  const category=event?'反应 · '+event[5]:reactomeKinds[entity?.[3]]||'科研实体';
  const targets=reactomeMappedTargets(path,event?connector.map(wire=>wire[0]):[id]);
  const connected=event?connector.map(wire=>{
    const other=index.nodes.get(String(wire[0]));
    return other?button('reactome-select',other[0],(reactomeRoles[wire[2]]||wire[2])+' · '+other[2]):'';
  }):connector.map(wire=>{
    const other=index.events.get(String(wire[1]));
    return other?button('reactome-select',other[0],(reactomeRoles[wire[2]]||wire[2])+' · '+other[3]):'';
  });
  const eventLinks=event?[['前置反应',event[7]],['后续反应',event[8]]].map(([role,ids])=>
    path.events.filter(row=>ids.includes(row[1])).map(row=>button('reactome-select',row[0],role+' · '+row[3])).join('')
  ).join(''):'';
  return '<p class="eyebrow">'+html(category)+'</p><h3>'+html(name)+'</h3><p class="identity">'+html(stableId||'')+'</p>'+
    link(reactomeRecord(stableId),'查看 Reactome 原始记录 ↗')+
    (connected.length?'<h4>图中关联</h4><div class="chips">'+[...new Set(connected)].join('')+'</div>':'')+
    (eventLinks?'<details><summary>按已记录方向查看前后反应</summary><div class="chips">'+eventLinks+'</div></details>':'')+
    '<h4>项目映射与证据</h4>'+renderReactomeTargets(targets);
}

function reactomeSegments(lines){
  return lines.map(([x1,y1,x2,y2])=>'M'+x1+' '+y1+'L'+x2+' '+y2).join(' ');
}

function reactomeEndShape(shape){
  if(!shape) return '';
  const xy=['a','b','c'].filter(key=>shape[key]).map(key=>shape[key].x+','+shape[key].y).join(' ');
  if(shape.type==='ARROW'&&shape.a&&shape.b&&shape.c) return '<polygon points="'+xy+'" class="reactome-arrow'+(shape.empty?' is-open':'')+'"/>';
  if(shape.type==='STOP'&&shape.a&&shape.b) return '<polyline points="'+xy+'"/>';
  const center=shape.centre||shape.c;
  if(shape.type==='CIRCLE'&&center) return '<circle cx="'+center.x+'" cy="'+center.y+'" r="'+shape.r+'"/>';
  return '';
}

function renderReactomeDiagram(path){
  const index=reactomeIndex[path.id];
  const selected=reactomePicked(path);
  const related=new Set(path.wires.filter(wire=>wire.slice(0,2).some(id=>String(id)===selected)).flatMap(wire=>wire.slice(0,2).map(String)));
  const active=id=>String(id)===selected?' is-selected':related.has(String(id))?' is-related':'';
  const aria=(id,name)=>' data-rx-id="'+id+'" role="button" tabindex="0" aria-label="'+html(name)+'" aria-pressed="'+String(String(id)===selected)+'"';
  const compartment=path.compartments.map(([name,[x,y,w,h],[tx,ty]],i)=>
    '<g class="reactome-compartment"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="24"/>'+
    '<text x="'+tx+'" y="'+ty+'">'+html(name)+'</text></g>').join('');
  const notes=path.notes.map(([name,[x,y]])=>'<text class="reactome-note" x="'+x+'" y="'+y+'">'+html(name)+'</text>').join('');
  const wires=path.wires.filter(w=>index.events.has(String(w[1]))).map(([node,event,role,lines,shape])=>
    '<g class="reactome-wire reactome-'+html(role.toLowerCase())+(String(node)===selected||String(event)===selected?' is-selected':'')+
    '" data-rx-wire="'+node+' '+event+'"><path d="'+reactomeSegments(lines)+'"/>'+reactomeEndShape(shape)+'</g>').join('');
  const events=path.events.map(([id,db,stId,name,[x,y],kind,segments])=>
    '<g class="reactome-event'+active(id)+'"'+aria(id,name)+' data-rx-stable="'+html(stId)+'"><title>'+html(name)+'</title>'+
    '<path d="'+reactomeSegments(segments)+'"/><rect x="'+(x-15)+'" y="'+(y-15)+'" width="30" height="30" class="reactome-hit"/>'+
    (kind==='binding'||kind==='dissociation'?'<circle cx="'+x+'" cy="'+y+'" r="6"/>':
      '<rect x="'+(x-6)+'" y="'+(y-6)+'" width="12" height="12"/>')+'</g>').join('');
  const nodes=path.nodes.map(([id,db,name,kind,[x,y,w,h]])=>{
    const hasProduct=state.expOverlay&&reactomeTargetMatches(path,db).some(match=>reactomeTargetProducts(match).length);
    const label=name.length>31?name.slice(0,29)+'…':name;
    return '<g class="reactome-node reactome-'+html(kind.toLowerCase())+active(id)+'"'+aria(id,name)+'><title>'+html(name)+'</title>'+
      (kind==='Chemical'?'<ellipse cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" rx="'+w/2+'" ry="'+h/2+'"/>':
      '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(kind==='Complex'?4:8)+'"/>')+
      '<text x="'+(x+w/2)+'" y="'+(y+h/2)+'" dominant-baseline="middle" text-anchor="middle">'+html(label)+'</text>'+
      (hasProduct?'<circle class="reactome-overlay-mark" cx="'+(x+w)+'" cy="'+y+'" r="6"/>':'')+'</g>';
  }).join('');
  return '<svg id="reactome-schematic" class="reactome-svg" role="group" aria-label="Reactome 可交互通路图">'+compartment+notes+wires+events+nodes+'</svg>';
}

function renderReactomeExpansion(){
  const path=reactomePath();
  const candidates=state.expAccession?reactomeNodeChoices(path,state.expAccession):[];
  const subpaths=path.subpaths.map(([id,name,events])=>{
    const native=path.events.find(event=>events.includes(event[1]));
    return native?button('reactome-select',native[0],name):link(reactomeRecord(id),name+' ↗');
  }).join('');
  return '<section class="panel padded exp-panel reactome-panel"><div class="panel-head"><div><h2>Reactome 通路图</h2>'+
    '<p>'+html(path.title)+' · '+html(path.id)+' · 人源 · Reactome '+path.release+'</p></div>'+
    '<div class="chips">'+reactomeGraphButton(path)+link(reactomeRecord(path.id),'Reactome 原始通路 ↗')+'</div></div>'+
    '<div class="chips reactome-paths">'+Object.values(reactomeExpansionData).map(row=>
      button('reactome-open',row.id,row.title,{active:row.id===path.id})).join('')+'</div>'+
    (subpaths?'<details class="reactome-hierarchy"><summary>子通路定位</summary><div class="chips">'+subpaths+'</div></details>':'')+
    (candidates.length>1?'<section class="reactome-candidates"><h3>选择 '+html(state.expAccession)+' 的图中记录</h3><div class="chips">'+
      candidates.map(id=>{
        const node=reactomeIndex[path.id].nodes.get(id);
        return button('reactome-select',id,path.references[node[1]]?.[2]||node[2]);
      }).join('')+'</div></section>':'')+
    '<div class="reactome-split"><div><div class="chips reactome-tools">'+button('reactome-zoom','in','放大')+
    button('reactome-zoom','out','缩小')+button('reactome-fit','','适配全图')+button('reactome-focus','','聚焦所选')+
    button('reactome-overlay','','商品图层',{active:Boolean(state.expOverlay)})+'</div>'+
    '<details class="reactome-compartment-control"><summary>聚焦区室</summary><div class="chips">'+
    path.compartments.map(([name],i)=>button('reactome-compartment',i,name)).join('')+'</div></details>'+
    '<div class="reactome-frame">'+renderReactomeDiagram(path)+'</div>'+
    '<p class="muted reactome-legend">圆角框：蛋白与集合 · 双线框：复合物 · 椭圆：小分子 · 反应点连接输入与产物 · 高亮表示当前选择。</p>'+
    (state.expOverlay?'<p class="muted">商品标记只表示项目靶点有关联商品。点选实体可检查实际关系和审核状态。</p>':'')+
    '<details><summary>用列表找反应</summary><div class="chips">'+path.events.map(event=>button('reactome-select',event[0],event[3])).join('')+
    '</div></details></div><aside class="reactome-inspector" aria-label="通路证据与商品" aria-live="polite">'+renderReactomeInspector(path)+'</aside></div>'+
    '<p class="muted">原始布局与实体图来自 Reactome；离线图保留已支持的实体、关系、区室和入口。'+
    link('https://reactome.org/license','数据授权 ↗')+'</p></section>';
}

function reactomeBounds(path,focus=false){
  const [x1,y1,x2,y2]=path.bounds;
  const entity=focus&&reactomeIndexEntry(path,reactomePicked(path));
  if(!entity) return [x1-35,y1-35,x2-x1+70,y2-y1+70];
  const isEvent=reactomeIndex[path.id].events.has(String(entity[0]));
  const coords=entity[4];
  const x=coords[0]+(isEvent?0:coords[2]/2), y=coords[1]+(isEvent?0:coords[3]/2);
  const width=Math.min(x2-x1+70,780),height=Math.min(y2-y1+70,530);
  return [x-width/2,y-height/2,width,height];
}

function setReactomeViewport(box,animate=false){
  const view=reactomeViewport;
  if(!view) return;
  cancelAnimationFrame(view.frame);
  const current=view.box.slice();
  const paint=next=>{
    view.box=next;
    view.svg.setAttribute('viewBox',next.join(' '));
    view.svg.classList.toggle('reactome-overview',next[2]>1400);
  };
  const duration=expansionDuration()*1.4;
  if(!animate||!duration){paint(box);return;}
  const start=performance.now();
  const step=now=>{
    if(view!==reactomeViewport) return;
    const fraction=Math.min(1,(now-start)/duration);
    const eased=1-(1-fraction)**3;
    paint(box.map((value,i)=>current[i]+(value-current[i])*eased));
    if(fraction<1) view.frame=requestAnimationFrame(step);
  };
  view.frame=requestAnimationFrame(step);
}

function zoomReactome(scale,screenX,screenY){
  if(!reactomeViewport) return;
  const {svg,box}=reactomeViewport;
  const [x,y,w,h]=box;
  if(w*scale<160||w*scale>7600) return;
  const matrix=svg.getScreenCTM();
  const pointer=matrix&&Number.isFinite(screenX)?new DOMPoint(screenX,screenY).matrixTransform(matrix.inverse()):null;
  const px=pointer?.x??(x+w/2),py=pointer?.y??(y+h/2);
  setReactomeViewport([px+(x-px)*scale,py+(y-py)*scale,w*scale,h*scale]);
}

function markReactomeSelection(){
  if(!reactomeViewport) return;
  const path=reactomePath();
  const selected=reactomePicked(path);
  const related=new Set(path.wires.filter(wire=>wire.slice(0,2).some(id=>String(id)===selected)).flatMap(wire=>wire.slice(0,2).map(String)));
  for(const element of reactomeViewport.svg.querySelectorAll('[data-rx-id]')){
    element.classList.toggle('is-selected',element.dataset.rxId===selected);
    element.classList.toggle('is-related',element.dataset.rxId!==selected&&related.has(element.dataset.rxId));
    element.setAttribute('aria-pressed',String(element.dataset.rxId===selected));
  }
  for(const element of reactomeViewport.svg.querySelectorAll('[data-rx-wire]')){
    const active=element.dataset.rxWire.split(' ').includes(selected);
    element.classList.toggle('is-selected',active);
    if(active) revealExpansionSelection(element);
    else cancelExpansionAnimation(element);
  }
  const inspector=document.querySelector('.reactome-inspector');
  if(inspector){
    inspector.innerHTML=renderReactomeInspector(path);
    revealExpansionSelection(inspector);
  }
}

function mountReactomeExpansion(){
  const svg=document.getElementById('reactome-schematic');
  if(!svg) return;
  const path=reactomePath();
  reactomeViewport={svg,box:reactomeBounds(path),frame:0};
  setReactomeViewport(reactomeBounds(path,Boolean(reactomePicked(path))));
  let drag=null;
  svg.addEventListener('wheel',event=>{event.preventDefault();zoomReactome(event.deltaY>0?1.15:.87,event.clientX,event.clientY);},{passive:false});
  svg.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('[data-rx-id]')) return;
    const matrix=svg.getScreenCTM();
    if(!matrix) return;
    drag={pointer:event.pointerId,x:event.clientX,y:event.clientY,scale:matrix.a,box:reactomeViewport.box.slice()};
    svg.setPointerCapture(event.pointerId);
    svg.classList.add('is-panning');
  });
  svg.addEventListener('pointermove',event=>{
    if(drag?.pointer!==event.pointerId) return;
    const [x,y,w,h]=drag.box;
    setReactomeViewport([x+(drag.x-event.clientX)/drag.scale,y+(drag.y-event.clientY)/drag.scale,w,h]);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']) svg.addEventListener(type,()=>{
    drag=null;svg.classList.remove('is-panning');
  });
  const pick=event=>{
    const node=event.target.closest('[data-rx-id]');
    if(!node) return;
    trackPage(()=>{
      const activate=()=>handleReactomeExpansion('reactome-select',node.dataset.rxId);
      if(!followTourClick(node,activate)) activate();
    });
  };
  svg.addEventListener('click',pick);
  const inspector=document.querySelector('.reactome-inspector');
  inspector.addEventListener('input',event=>{
    if(event.target.matches('[data-rx-search]')) filterReactomeProducts(event.target.closest('[data-rx-target]'));
  });
  inspector.addEventListener('click',event=>{
    const more=event.target.closest('[data-rx-more]');
    if(more) filterReactomeProducts(more.closest('[data-rx-target]'),true);
  });
  svg.addEventListener('keydown',event=>{
    if(event.target.closest('[data-rx-id]')&&['Enter',' '].includes(event.key)){event.preventDefault();pick(event);}
  });
}

function disposeReactomeExpansion(){
  if(!reactomeViewport) return;
  cancelAnimationFrame(reactomeViewport.frame);
  reactomeViewport=null;
}

function handleReactomeExpansion(action,value){
  if(action==='reactome-resume'&&state.expPath===value){
    state.view='reactome';
    render();
    return;
  }
  if(action==='reactome-open'||action==='reactome-resume'){
    const [id,accession]=String(value).split('|');
    const path=reactomeExpansionData[id];
    if(!path) return;
    const choices=accession?reactomeNodeChoices(path,accession):[];
    state.expPath=id;
    state.expEntity=choices.length===1?choices[0]:'';
    state.expAccession=accession||'';
    state.expOverlay=true;
    state.view='reactome';
    render();
    return;
  }
  const path=reactomePath();
  if(action==='reactome-select'){
    if(!reactomeIndexEntry(path,value)) return;
    state.expEntity=String(value);
    markReactomeSelection();
    setReactomeViewport(reactomeBounds(path,true),true);
  }
  if(action==='reactome-overlay'){
    state.expOverlay=!state.expOverlay;
    const box=reactomeViewport?.box;
    render();
    if(box) setReactomeViewport(box);
    if(state.expOverlay){
      for(const mark of reactomeViewport.svg.querySelectorAll('.reactome-overlay-mark')) revealExpansionSelection(mark);
    }
  }
  if(action==='reactome-compartment'){
    const coordinates=path.compartments[Number(value)]?.[1];
    if(coordinates){
      const [x,y,w,h]=coordinates;
      setReactomeViewport([x-20,y-20,w+40,h+40],true);
    }
  }
  if(action==='reactome-fit') setReactomeViewport(reactomeBounds(path),true);
  if(action==='reactome-focus') setReactomeViewport(reactomeBounds(path,true),true);
  if(action==='reactome-zoom') zoomReactome(value==='out'?1.25:.8);
}
