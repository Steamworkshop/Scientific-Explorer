const moleculeModels={
  lapatinib:{
    label:'独立小分子构象',
    title:'PubChem CID 208908 · Lapatinib 游离体',
    description:'计算构象用于观察分子形状。本记录没有受体或结合位姿。',
    source:'https://pubchem.ncbi.nlm.nih.gov/compound/208908',
    loaded:'已加载计算构象 · PubChem CID 208908'
  },
  egfr:{
    label:'EGFR 实验复合物',
    title:'PDB 1XKK · 人源 EGFR 激酶结构域与 Lapatinib（FMM）',
    description:'X 射线晶体结构，2.40 Å。配体坐标来自实验沉积，蛋白只显示该实验构建体。',
    source:'https://www.rcsb.org/structure/1XKK',
    loaded:'已加载实验复合物 · PDB 1XKK'
  }
};

let moleculeSession=null;

function hasLapatinibModel(node){
  return node.sku==='DEMO-SKU-012'&&!node.skuAmbiguous;
}

function renderMoleculePanel(kind){
  const modes=kind==='product'?['lapatinib','egfr']:['egfr'];
  return '<section id="product-3d" class="panel padded molecule-3d" aria-label="三维结构">'+
    '<div class="panel-head"><div><h2>三维结构</h2><p>打开模型后，可拖动旋转并滚动缩放。</p></div></div>'+
    '<div class="chips" role="group" aria-label="结构视图">'+modes.map(id=>
      '<button type="button" data-molecule-model="'+id+'" aria-pressed="false">'+moleculeModels[id].label+'</button>'
    ).join('')+'</div>'+

    '<div class="molecule-3d-body" hidden>'+
      '<div class="molecule-3d-caption"></div>'+
      '<div class="chips" role="group" aria-label="蛋白显示方式" data-molecule-protein hidden>'+
        '<button type="button" data-molecule-representation="cartoon" aria-pressed="true">蛋白丝带</button>'+
        '<button type="button" data-molecule-representation="gaussian-surface" aria-pressed="false">高斯表面</button>'+
      '</div>'+
      '<div class="chips molecule-3d-actions">'+
        '<button type="button" data-molecule-focus hidden disabled>定位配体 FMM</button>'+
        '<button type="button" data-molecule-close>收起 3D</button>'+
      '</div>'+
      '<p class="molecule-3d-status" role="status" aria-live="polite"></p>'+
      '<div class="molecule-3d-canvas" aria-label="可旋转的分子模型"></div>'+
    '</div></section>';
}

function releaseMoleculeViewer(){
  const session=moleculeSession;
  moleculeSession=null;
  if(!session) return;
  clearTimeout(session.timeout);
  session.port?.close();
  session.frame.remove();
}

function activeMolecule(session){
  return session===moleculeSession&&session.panel.isConnected;
}

async function openMolecule(panel,id){
  const model=moleculeModels[id];
  if(!model) return;
  if(moleculeSession?.id===id&&moleculeSession.panel===panel) return;
  releaseMoleculeViewer();
  const body=panel.querySelector('.molecule-3d-body');
  const canvas=panel.querySelector('.molecule-3d-canvas');
  const status=panel.querySelector('.molecule-3d-status');
  const focus=panel.querySelector('[data-molecule-focus]');
  const caption=panel.querySelector('.molecule-3d-caption');
  const protein=panel.querySelector('[data-molecule-protein]');
  protein.hidden=true;
  protein.removeAttribute('aria-busy');
  for(const button of protein.querySelectorAll('button')){
    button.removeAttribute('aria-disabled');
    button.setAttribute('aria-pressed',String(button.dataset.moleculeRepresentation==='cartoon'));
  }
  for(const button of panel.querySelectorAll('[data-molecule-model]')){
    button.setAttribute('aria-pressed',String(button.dataset.moleculeModel===id));
  }
  caption.innerHTML='<h3>'+html(model.title)+'</h3><p>'+html(model.description)+' '+link(model.source,'查看原始结构记录 ↗')+'</p>';
  body.hidden=false;
  focus.hidden=id!=='egfr';
  focus.disabled=true;
  canvas.hidden=false;
  status.textContent='正在加载 3D…';
  const frame=document.createElement('iframe');
  frame.className='molecule-3d-mount';
  frame.title=model.title;
  frame.setAttribute('sandbox','allow-scripts');
  const session={id,panel,frame,port:null,timeout:null};
  moleculeSession=session;
  function fallback(){
    if(!activeMolecule(session)) return;
    releaseMoleculeViewer();
    canvas.hidden=true;
    status.textContent=id==='lapatinib'||panel.querySelector('[data-molecule-model="lapatinib"]')
      ?'当前无法显示 3D。可继续查看二维结构或打开原始结构记录。'
      :'当前无法显示 3D。可打开原始结构记录。';
    for(const button of panel.querySelectorAll('[data-molecule-model]')) button.setAttribute('aria-pressed','false');
  }
  try{
    if(!window.receptorStructures) throw new Error('Model bridge unavailable');
    const coordinates=await window.receptorStructures.read(id);
    if(!activeMolecule(session)) return;
    const channel=new MessageChannel();
    session.port=channel.port1;
    session.port.onmessage=event=>{
      if(!activeMolecule(session)) return;
      if(event.data?.type==='error') fallback();
      if(event.data?.type==='loaded'){
        clearTimeout(session.timeout);
        focus.disabled=!event.data.canFocus;
        protein.hidden=!event.data.canShowProtein;
        status.textContent=model.loaded;
      }
      if(event.data?.type==='protein-view'||event.data?.type==='protein-view-error'){
        protein.removeAttribute('aria-busy');
        const representation=event.data.representation;
        for(const button of protein.querySelectorAll('button')){
          button.removeAttribute('aria-disabled');
          if(representation) button.setAttribute('aria-pressed',String(button.dataset.moleculeRepresentation===representation));
        }
        status.textContent=event.data.type==='protein-view-error'?'切换蛋白显示失败，可以重试。':
          representation==='cartoon'?'已显示蛋白丝带':'已显示高斯表面 · 由 1XKK 蛋白坐标生成';
      }
      if(event.data?.type==='focused'){
        status.textContent='已定位 FMM · Lapatinib 的实验结合位姿';
      }
    };
    frame.addEventListener('load',()=>{
      if(activeMolecule(session)) frame.contentWindow.postMessage({
        type:'receptor-structure',id,coordinates
      },'*',[channel.port2]);
    },{once:true});
    session.timeout=setTimeout(fallback,10000);
    frame.src='receptor-3d://viewer/molecule-viewer.html';
    canvas.replaceChildren(frame);
  }catch{
    fallback();
  }
}

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-molecule-model],[data-molecule-focus],[data-molecule-close],[data-molecule-representation]');
  if(!button) return;
  const panel=button.closest('.molecule-3d');
  if(button.dataset.moleculeModel) return openMolecule(panel,button.dataset.moleculeModel);
  if(button.hasAttribute('data-molecule-close')){
    releaseMoleculeViewer();
    panel.querySelector('.molecule-3d-body').hidden=true;
    const controls=[...panel.querySelectorAll('[data-molecule-model]')];
    const previous=controls.find(control=>control.getAttribute('aria-pressed')==='true');
    controls.forEach(control=>control.setAttribute('aria-pressed','false'));
    (previous||controls[0])?.focus();
    return;
  }
  if(moleculeSession?.panel!==panel||button.disabled) return;
  const representation=button.dataset.moleculeRepresentation;
  if(!representation){
    moleculeSession.port?.postMessage('focus');
    return;
  }
  if(button.getAttribute('aria-disabled')==='true'||button.getAttribute('aria-pressed')==='true') return;
  const protein=button.closest('[data-molecule-protein]');
  protein.setAttribute('aria-busy','true');
  for(const control of protein.querySelectorAll('button')) control.setAttribute('aria-disabled','true');
  panel.querySelector('.molecule-3d-status').textContent=representation==='gaussian-surface'
    ?'正在生成蛋白高斯表面…':'正在切换蛋白显示…';
  moleculeSession.port?.postMessage(representation);
});
