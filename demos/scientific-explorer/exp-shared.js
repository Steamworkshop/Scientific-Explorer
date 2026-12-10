const expansionGlyphs={
  receptor:'M2 7h12M8 2v12M5 2l3 3 3-3',gpcr:'M2 4h12M2 12h12M3 2v12l3-2V4l4-2v12l3-2V2',
  channel:'M2 4h12M2 12h12M5 2v12M11 2v12M8 5v6',rtk:'M3 2l5 5 5-5M8 7v7M2 9h12',
  nuclear:'M8 1l6 3.5v7L8 15l-6-3.5v-7zM5 6h6v4H5z',protein:'M8 1a7 7 0 1 0 0 14A7 7 0 1 0 8 1zM5 9l2-3 2 4 2-3',
  complex:'M3 3h6v6H3zM7 7h6v6H7z',gene:'M2 5h12M2 11h12M4 5v6M8 5v6M12 5v6',
  compound:'M8 1l6 3.5v7L8 15l-6-3.5v-7zM8 4l3 2v4l-3 2-3-2V6z',antibody:'M8 14V8L3 2M8 8l5-6M3 5l-2-2M13 5l2-2',
  pathway:'M1 8h6l5-5m-5 5l5 5m-2-10h3v3m-3 7h3v-3',reaction:'M6 5h5v6H6zM1 8h5m5 0h4m-3-2l3 2-3 2',
  structure:'M2 5l6-3 6 3v6l-6 3-6-3zM2 5l6 3 6-3M8 8v6',literature:'M3 2h8l2 2v10H3zM5 6h6m-6 3h6m-6 3h4',
  assay:'M2 2v12h12M4 10l3-4 3 2 4-5',database:'M2 4q6-5 12 0v8q-6 5-12 0zM2 4q6 5 12 0M2 8q6 5 12 0',
  product:'M2 4l6-2 6 2v8l-6 2-6-2zM2 4l6 2 6-2M8 6v8',
  network:'M6 7l4-3M6 9l4 3M4 6a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM12 1a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM12 11a2 2 0 1 0 0 4 2 2 0 1 0 0-4z',
  matrix:'M2 2h12v12H2zM2 6h12M2 10h12M6 2v12M10 2v12'
};
const expansionGlyphLabels={
  receptor:'受体',gpcr:'GPCR',channel:'离子通道',rtk:'RTK',nuclear:'核受体',protein:'蛋白',complex:'复合物',
  gene:'基因',compound:'小分子',antibody:'抗体',pathway:'通路',reaction:'反应',structure:'结构',literature:'文献',
  assay:'测定',database:'数据库',product:'商品'
};
const expansionMotion=matchMedia('(prefers-reduced-motion: reduce)');
function expansionDuration(){return expansionMotion.matches?0:state.expMotion==='showcase'?360:190;}
const expansionEasing='cubic-bezier(.16,1,.3,1)';
const expansionFeedback=new WeakMap();
function cancelExpansionAnimation(el){
  expansionFeedback.get(el)?.cancel();
}
function animateExpansion(el,keyframes,options={}){
  if(!el) return;
  cancelExpansionAnimation(el);
  const duration=expansionDuration();
  if(duration) expansionFeedback.set(el,el.animate(keyframes,{duration,easing:expansionEasing,...options}));
}
function revealExpansionSelection(el){
  animateExpansion(el,[{opacity:.52},{opacity:1}]);
}
function expansionColors(el){
  const style=getComputedStyle(el);
  return Object.fromEntries(['ink','muted','line','blue','paper'].map(key=>[key,style.getPropertyValue('--'+key).trim()]));
}
function expansionGlyph(type){
  return '<svg class="exp-glyph" viewBox="0 0 16 16" aria-hidden="true"><path d="'+
    (expansionGlyphs[type]||'M8 7v2')+'"></path></svg>';
}
function findExpansionPilotTarget(graphNode){
  return activePilotData.nodes.find(node=>node.kind==='receptor'&&node.standard&&node.standard===graphNode.detail);
}
const expansionSpecimens={
  reactome:['Reactome 通路示意','pathway'],
  network:['力图与空间拆解','graph'],
  sequence:['EGFR 序列与结构','sequence'],
  analytical:['Lapatinib 测定','curve'],
  matrix:['连接矩阵','matrix']
};
function findExpansionGraphTarget(id){
  const node=pilotNodes.get(id);
  if(!node) return null;
  for(const scene of scenes){
    const target=scene.nodes.find(item=>item.type!=='product'&&
      (item.detail===node.standard||item.detail===node.key||item.id===id.slice(2)));
    if(target) return {scene,node:target};
  }
  return null;
}
function renderExpansionNavigation(node){
  const target=node.id==='r:DEMO-R003'||node.standard==='P00533';
  const lapatinib=node.id==='p:DEMO-P012';
  const links=[];
  if(lapatinib) links.push(button('view','analytical','查看 Lapatinib 实验参数',{glyph:'assay'}));
  if(target){
    links.push(button('view','sequence','打开 EGFR 序列与结构',{glyph:'structure'}));
    links.push(button('view','analytical','查看 EGFR 测定',{glyph:'assay'}));
  }
  if(target||lapatinib) links.push(button('reactome-open','R-HSA-177929|P00533','查看 EGFR Reactome 通路图',{glyph:'reaction'}));
  if(node.kind==='receptor'&&typeof reactomeEntriesForTarget==='function'){
    for(const pathway of reactomeEntriesForTarget(node)){
      if(target&&pathway.id==='R-HSA-177929') continue;
      links.push(button('reactome-open',pathway.id+'|'+pathway.accession,'查看 '+pathway.title));
    }
  }
  if(node.kind==='pathway'&&typeof reactomeEntryForPilot==='function'){
    const entry=reactomeEntryForPilot(node.id);
    if(entry) links.push(button('reactome-open',typeof entry==='string'?entry:entry.id,'查看 Reactome 通路图'));
  }
  return links.length?'<div class="exp-links">'+links.join('')+'</div>':'';
}
function renderVisualLab(){
  return '<section class="panel padded exp-panel"><h1>可视实验室</h1><p>当前视图复用科研页面、试点数据与主题。</p>'+
    '<div class="exp-toolbar"><label>交互动效 <select id="exp-motion"><option value="research">Research</option><option value="showcase"'+
    (state.expMotion==='showcase'?' selected':'')+'>Showcase</option></select></label></div>'+
    '<div class="exp-gallery">'+Object.entries(expansionGlyphLabels).map(([type,label])=>
      '<span>'+expansionGlyph(type)+html(label)+'</span>').join('')+'</div><h2>真实案例</h2>'+
    '<div class="exp-links" role="group" aria-label="实测样张">'+Object.entries(expansionSpecimens).map(([view,[label]])=>
      '<button type="button" data-exp-specimen="'+view+'" aria-pressed="false">'+label+'</button>').join('')+'</div>'+
    '<section id="exp-lab-specimen" aria-label="实测样张预览"></section>'+
    '<h2>动效预览</h2><div class="exp-toolbar">'+
    '<button type="button" id="exp-replay">播放层间分离</button><div class="exp-motion-specimen" aria-label="三个示意层">'+
    '<i></i><i></i><i></i></div></div></section>';
}
document.addEventListener('change',event=>{
  if(event.target.id==='exp-motion') state.expMotion=event.target.value;
});
document.addEventListener('click',event=>{
  const specimen=event.target.closest('[data-exp-specimen]');
  if(specimen){
    const view=specimen.dataset.expSpecimen;
    const [label]=expansionSpecimens[view];
    const target=document.getElementById('exp-lab-specimen');
    for(const control of document.querySelectorAll('[data-exp-specimen]')){
      control.setAttribute('aria-pressed',String(control===specimen));
    }
    target.innerHTML='<p>'+html(label)+' · 可打开合成示例。</p>'+button('view',view,'打开交互视图');
    return;
  }
  if(!event.target.closest('#exp-replay')) return;
  for(const [index,el] of [...document.querySelectorAll('.exp-motion-specimen i')].entries()){
    animateExpansion(el,[{transform:'translateX(0)'},{transform:'translateX('+index*20+'px)'}],{fill:'forwards'});
  }
});
