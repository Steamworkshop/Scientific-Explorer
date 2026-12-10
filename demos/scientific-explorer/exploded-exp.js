const networkExplosionDefaults=Object.freeze({
  amount:0,angle:18,dimension:'type',focused:'',hidden:[],order:[],trace:false,entity:''
});
const networkExplosionSessions=new WeakMap();

function explosionLayerKeys(view,nodes,edges){
  const sources=new Map(nodes.map(node=>[node.id,new Set()]));
  if(view.dimension==='source'){
    for(const edge of edges){
      const source=edge.source==='项目'?'project':'public';
      sources.get(edge.from)?.add(source);
      sources.get(edge.to)?.add(source);
    }
  }
  return new Map(nodes.map(node=>{
    if(view.dimension==='type') return [node.id,node.type];
    const found=sources.get(node.id);
    return [node.id,found.size>1?'mixed':found.values().next().value||'unlinked'];
  }));
}

function explosionLayers(view,keys){
  const present=new Set(keys.values());
  const defaultOrder=view.dimension==='type'
    ? ['family','protein','complex','pathway','go','context','product']
    : ['project','mixed','public','unlinked'];
  return [...new Set([...view.order,...defaultOrder,...present])].filter(key=>present.has(key));
}

function explosionLayerName(key){
  return typeName[key]||({project:'项目关系',public:'外部关系',mixed:'多来源关系',unlinked:'无可见关系'}[key])||key;
}

function renderNetworkExplosion(nodes,edges){
  return '<section class="network-explosion" aria-label="图谱探索模式">' +
    '<div class="network-explosion-actions"><div class="levels" role="group" aria-label="布局切换">' +
      '<button type="button" data-explosion-command="assemble">组合</button>' +
      '<button type="button" data-explosion-command="explode">拆解</button>' +
      '<button type="button" data-explosion-command="trace">商品路径</button></div>' +
    '<label class="network-amount">层间距 <input aria-label="层间距" data-explosion-field="amount" type="range" min="0" max="100" value="' +
      Math.round(state.networkExplosion.amount*100)+'"></label>' +
    '<label class="network-amount">投影视角 <input aria-label="投影视角" data-explosion-field="angle" type="range" min="-30" max="30" value="' +
      state.networkExplosion.angle+'"></label>' +
    '<label>分层 <select aria-label="分层维度" data-explosion-field="dimension">' +
      '<option value="type">实体类型</option><option value="source">证据来源</option></select></label></div>' +
    '<div class="network-layer-tools" data-explosion-layers>'+renderExplosionLayers(nodes,edges)+'</div>' +
    '<div class="network-trace" data-explosion-trace hidden></div>' +
    '<p class="network-explosion-note">层间距从组合布局过渡到虚拟平面。网格表示视图层，连线保留原关系和证据。</p></section>';
}

function renderExplosionLayers(nodes,edges){
  const view=state.networkExplosion;
  const keys=explosionLayerKeys(view,nodes,edges);
  const layers=explosionLayers(view,keys);
  const names=layers.map(key=>'<option value="'+html(key)+'">'+html(explosionLayerName(key))+'</option>');
  const toggles=layers.map(key=>{
    const name=html(explosionLayerName(key));
    return '<label><input type="checkbox" data-explosion-layer="'+html(key)+'" aria-label="显示 '+name+'" '+
      (view.hidden.includes(key)?'':'checked')+'>'+name+'</label>';
  }).join('');
  return '<label>聚焦层 <select aria-label="聚焦层" data-explosion-field="focused"><option value="">全部层</option>'+names.join('')+'</select></label>' +
    '<div class="levels" aria-label="移动聚焦层"><button type="button" data-explosion-command="previous" aria-label="向左移层">←</button>' +
    '<button type="button" data-explosion-command="next" aria-label="向右移层">→</button></div>' +
    '<div class="network-layer-toggles" role="group" aria-label="可见层">'+toggles+'</div>';
}

function networkExplosionPaths(nodes,edges){
  const view=state.networkExplosion;
  if(!view.trace) return [];
  const nodeIds=new Set(nodes.map(node=>node.id));
  const edgeIds=new Set(edges.map(edge=>edge.id));
  const entity=nodeIds.has(view.entity)?view.entity:state.focus;
  return productsFrom(entity,state.hops).filter(([product,path])=>
    nodeIds.has(product.id)&&path.every(step=>edgeIds.has(step.edge.id)));
}

function networkExplosionVisual(nodes,edges){
  const view=state.networkExplosion;
  const keys=explosionLayerKeys(view,nodes,edges);
  const trace=networkExplosionPaths(nodes,edges);
  const traceEdges=new Set(trace.flatMap(([,path])=>path.map(step=>step.edge.id)));
  const traceNodes=new Set(trace.flatMap(([,path])=>path.flatMap(step=>[step.from,step.to])));
  const selected=nodes.some(node=>node.id===view.entity)?view.entity:state.focus;
  const hidden=id=>view.hidden.includes(keys.get(id));
  const focused=id=>!view.focused||keys.get(id)===view.focused;
  const traced=id=>!view.trace||traceNodes.has(id)||id===selected;
  return {
    selected,hidden,
    nodeOpacity:id=>hidden(id)?0:focused(id)&&traced(id)?1:.27,
    edgeOpacity:edge=>hidden(edge.from)||hidden(edge.to)?0:
      view.trace?(traceEdges.has(edge.id)?1:.14):focused(edge.from)&&focused(edge.to) ? .75 : .18,
    traceEdge:edge=>traceEdges.has(edge.id)
  };
}

function syncNetworkExplosion(){
  const controls=document.querySelector('.network-explosion');
  if(!controls) return;
  const view=state.networkExplosion;
  const {nodes,edges:links}=project();
  controls.querySelector('[data-explosion-field="dimension"]').value=view.dimension;
  controls.querySelector('[data-explosion-field="amount"]').value=Math.round(view.amount*100);
  const angle=controls.querySelector('[data-explosion-field="angle"]');
  angle.value=view.angle;
  angle.disabled=view.amount===0;
  controls.querySelector('[data-explosion-field="focused"]').value=view.focused;
  controls.querySelector('[data-explosion-command="assemble"]').setAttribute('aria-pressed',String(view.amount===0));
  controls.querySelector('[data-explosion-command="explode"]').setAttribute('aria-pressed',String(view.amount>0));
  controls.querySelector('[data-explosion-command="trace"]').setAttribute('aria-pressed',String(view.trace));
  const layerKeys=explosionLayers(view,explosionLayerKeys(view,nodes,links));
  const activeIndex=layerKeys.indexOf(view.focused);
  controls.querySelector('[data-explosion-command="previous"]').disabled=activeIndex<=0;
  controls.querySelector('[data-explosion-command="next"]').disabled=activeIndex<0||activeIndex===layerKeys.length-1;
  const trace=controls.querySelector('[data-explosion-trace]');
  trace.hidden=!view.trace;
  if(view.trace){
    const records=networkExplosionPaths(nodes,links);
    trace.innerHTML=records.length
      ? '<span class="muted">'+records.length+' 个可见商品路径</span>'+records.map(([product])=>productButton(product)).join('')
      : '<span class="muted">当前范围没有可达的商品。可切换焦点或扩大跳数。</span>';
  }
}

function networkExplosionSession(instance){
  if(!instance||instance.isDisposed()) return null;
  return networkExplosionSessions.get(instance)||null;
}

function captureNetworkExplosion(instance){
  const series=instance.getModel().getSeriesByIndex(0);
  const positions=new Map();
  series.getGraph().eachNode(node=>{
    const point=node.getLayout();
    if(point?.every(Number.isFinite)) positions.set(node.id,{
      base:[...point],current:[...point],velocity:[0,0],target:[...point]
    });
  });
  const orientation=[0,state.networkExplosion.angle];
  const session={positions,layers:[],projection:{current:[...orientation],target:[...orientation],velocity:[0,0]},
    frame:0,last:0,revealing:true};
  networkExplosionSessions.set(instance,session);
  return session;
}

function networkPlanePoint(rect,column,count,angle,u,v){
  const depth=(column+.5)/count-.5;
  const tilt=angle*Math.PI/180;
  return [
    rect.x+rect.width*(.5+.84*depth*Math.cos(tilt)+u*(.15+.18*Math.abs(Math.sin(tilt)))+.065*v),
    rect.y+rect.height*(.5+.56*depth*Math.sin(tilt)-.19*u+.70*v)
  ];
}

function paintNetworkPlanes(instance,session){
  const svg=instance.getDom().parentElement.querySelector('.network-planes');
  if(!svg) return;
  const amount=Math.min(1,Math.max(0,session.projection.current[0]/100));
  if(amount<.015||!session.layers.length){
    svg.replaceChildren();
    return;
  }
  const view=state.networkExplosion;
  const coordinateSystem=instance.getModel().getSeriesByIndex(0).coordinateSystem;
  const rect=coordinateSystem.getBoundingRect();
  svg.setAttribute('viewBox','0 0 '+instance.getWidth()+' '+instance.getHeight());
  svg.innerHTML=session.layers.map((key,index)=>{
    if(view.hidden.includes(key)) return '';
    const point=(u,v)=>{
      const [x,y]=networkPlanePoint(rect,index,session.layers.length,session.projection.current[1],u,v);
      return coordinateSystem.dataToPoint([
        rect.x+rect.width/2+(x-rect.x-rect.width/2)*amount,
        rect.y+rect.height/2+(y-rect.y-rect.height/2)*(.5+.5*amount)
      ]).map(value=>value.toFixed(1));
    };
    const polygon=[point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5)].join(' ');
    const grid=[-.25,0,.25].flatMap(offset=>[
      [point(-.5,offset),point(.5,offset)],
      [point(offset,-.5),point(offset,.5)]
    ]).map(([start,end])=>'M'+start+'L'+end).join('');
    const [labelX,labelY]=point(-.44,-.41);
    const focused=view.focused===key;
    const subdued=view.focused&&!focused;
    const opacity=(Math.min(1,amount*1.7)*(subdued?.33:1)).toFixed(2);
    return '<g data-layer-plane="'+html(key)+'"'+(focused?' class="is-focused"':'')+' opacity="'+opacity+'">'+
      '<polygon points="'+polygon+'"/><path d="'+grid+'"/>'+
      '<text x="'+labelX+'" y="'+labelY+'">'+html(explosionLayerName(key))+'</text></g>';
  }).join('');
}

function paintNetworkExplosion(instance,session){
  const series=instance.getModel().getSeriesByIndex(0);
  const graph=series.getGraph();
  const seen=new Map();
  graph.eachNode(node=>{
    const current=session.positions.get(node.id)?.current;
    if(current) node.setLayout([...current]);
  });
  graph.eachEdge(edge=>{
    const from=edge.node1.getLayout();
    const to=edge.node2.getLayout();
    const pair=[edge.node1.id,edge.node2.id].sort().join('|');
    const offset=seen.get(pair)||0;
    seen.set(pair,offset+1);
    const bend=offset*.12;
    const layout=[[...from],[...to]];
    if(bend) layout.push([(from[0]+to[0])/2-(from[1]-to[1])*bend,(from[1]+to[1])/2-(to[0]-from[0])*bend]);
    edge.setLayout(layout);
  });
  // The existing ECharts canvas, node IDs and hit areas are retained. Pin this
  // tiny view-model adapter to the bundled ECharts graph API.
  instance.getViewOfSeriesModel(series).updateLayout(series);
  paintNetworkPlanes(instance,session);
}

function moveNetworkExplosion(instance,session,animate){
  const view=state.networkExplosion;
  const {nodes,edges:links}=project();
  const groups=explosionLayerKeys(view,nodes,links);
  session.layers=explosionLayers(view,groups);
  const layers=session.layers.map(key=>nodes.filter(node=>groups.get(node.id)===key));
  const rect=instance.getModel().getSeriesByIndex(0).coordinateSystem.getBoundingRect();
  session.projection.target=[view.amount*100,view.angle];
  const moving=[...session.positions.values(),session.projection];
  layers.forEach((layer,column)=>layer.forEach((node,row)=>{
    const point=session.positions.get(node.id);
    if(!point) return;
    // The vertical spacing is for legibility. Neither axis encodes a measure.
    const u=layer.length===1?0:row%2?.16:-.16;
    const v=layer.length===1?0:.76*row/(layer.length-1)-.38;
    const desired=networkPlanePoint(rect,column,layers.length,view.angle,u,v);
    point.target=point.base.map((coordinate,index)=>coordinate+(desired[index]-coordinate)*view.amount);
    const stagger=state.expMotion==='showcase'?.032:.018;
    point.delay=session.revealing?Math.min(.14,column*stagger):0;
  }));
  session.revealing=false;
  if(session.frame&&(!animate||networkReducedMotion.matches)){
    cancelAnimationFrame(session.frame);
    session.frame=0;
  }
  const finish=()=>{
    session.last=0;
    session.frame=0;
    paintNetworkExplosion(instance,session);
    if(state.networkExplosion.amount!==0) return;
    const series=instance.getModel().getSeriesByIndex(0);
    series.preservedPoints=Object.fromEntries([...session.positions].map(([id,point])=>[id,[...point.base]]));
    networkExplosionSessions.delete(instance);
    updateNetworkStyle();
  };
  if(!animate||networkReducedMotion.matches){
    for(const point of moving){
      point.current=[...point.target];
      point.velocity=[0,0];
    }
    finish();
    return;
  }
  if(session.frame) return;
  const tick=time=>{
    if(instance.isDisposed()||chart!==instance) return;
    const dt=session.last?Math.min((time-session.last)/1000,.05):1/60;
    session.last=time;
    const rate=state.expMotion==='showcase'?12:16;
    const decay=Math.exp(-rate*dt);
    let pending=false;
    for(const point of [...session.positions.values(),session.projection]){
      if(point.delay>0){
        point.delay-=dt;
        pending=true;
        continue;
      }
      for(let index=0;index<2;index++){
        const displacement=point.current[index]-point.target[index];
        const tangent=point.velocity[index]+rate*displacement;
        point.velocity[index]=(point.velocity[index]-rate*tangent*dt)*decay;
        point.current[index]=point.target[index]+(displacement+tangent*dt)*decay;
        if(Math.abs(point.current[index]-point.target[index])>.3||Math.abs(point.velocity[index])>3) pending=true;
      }
    }
    if(pending){
      paintNetworkExplosion(instance,session);
      session.frame=requestAnimationFrame(tick);
    }else{
      for(const point of [...session.positions.values(),session.projection]) point.current=[...point.target];
      finish();
    }
  };
  session.frame=requestAnimationFrame(tick);
}

function applyNetworkExplosionLayout(){
  let session=networkExplosionSession(chart);
  const fresh=!session;
  if(!session&&state.networkExplosion.amount>0) session=captureNetworkExplosion(chart);
  if(!session) return;
  if(fresh) updateNetworkStyle();
  moveNetworkExplosion(chart,session,true);
}

function updateNetworkExplosionSettings(change,{move=false,replaceLayerControls=false}={}){
  state.networkExplosion={...state.networkExplosion,...change};
  if(move) applyNetworkExplosionLayout();
  updateNetworkStyle();
  const controls=document.querySelector('.network-explosion');
  if(replaceLayerControls&&controls){
    const {nodes,edges:links}=project();
    controls.querySelector('[data-explosion-layers]').innerHTML=renderExplosionLayers(nodes,links);
  }
  syncNetworkExplosion();
}

document.addEventListener('input',event=>{
  const field=event.target.dataset.explosionField;
  if(field==='amount') updateNetworkExplosionSettings({amount:Number(event.target.value)/100},{move:true});
  if(field==='angle') updateNetworkExplosionSettings({angle:Number(event.target.value)},{move:true});
});

document.addEventListener('change',event=>{
  const field=event.target.dataset.explosionField;
  const layer=event.target.dataset.explosionLayer;
  const view=state.networkExplosion;
  if(field==='dimension'){
    updateNetworkExplosionSettings({
      dimension:event.target.value,order:[],hidden:[],focused:''
    },{move:true,replaceLayerControls:true});
  }
  if(field==='focused') updateNetworkExplosionSettings({focused:event.target.value});
  if(layer){
    const hidden=view.hidden.filter(key=>key!==layer);
    if(!event.target.checked) hidden.push(layer);
    updateNetworkExplosionSettings({hidden});
  }
});

document.addEventListener('click',event=>{
  const command=event.target.closest('[data-explosion-command]')?.dataset.explosionCommand;
  if(!command) return;
  const view=state.networkExplosion;
  if(command==='explode') updateNetworkExplosionSettings({amount:1},{move:true});
  if(command==='assemble') updateNetworkExplosionSettings({amount:0},{move:true});
  if(command==='trace') updateNetworkExplosionSettings({trace:!view.trace});
  if(command==='previous'||command==='next'){
    const {nodes,edges:links}=project();
    const order=explosionLayers(view,explosionLayerKeys(view,nodes,links));
    const index=order.indexOf(view.focused);
    const next=index+(command==='previous'?-1:1);
    if(index>=0&&next>=0&&next<order.length){
      [order[index],order[next]]=[order[next],order[index]];
      updateNetworkExplosionSettings({order},{move:true,replaceLayerControls:true});
    }
  }
});
