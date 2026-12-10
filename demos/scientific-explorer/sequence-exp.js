const egfrObserved = new Map(egfrSequenceData.mapping.map(entry=>[entry[0],entry]));
const egfrLabelToCanonical = new Map(egfrSequenceData.mapping.map(entry=>[entry[1],entry[0]]));
const sequenceDefaults={start:712,end:730,windowStart:700,zoom:64,topology:true,domain:true,coverage:true};
const sequenceState=()=>state.expSequence||sequenceDefaults;
const seqBlockNames={
  'Signal peptide':'信号肽',
  'Extracellular':'胞外区',
  'Transmembrane helix':'跨膜螺旋',
  'Cytoplasmic':'胞内区',
  'Protein kinase':'蛋白激酶结构域'
};
const selectedStructureRows=(start,end)=>egfrSequenceData.mapping.filter(([position])=>position>=start&&position<=end);

function sequenceRail(selection){
  const length=egfrSequenceData.sequence.length;
  const bar=(start,end,caption,category,interactive=true)=>{
    const geometry='--seq-start:'+((start-1)/length*100)+'%;--seq-length:'+((end-start+1)/length*100)+'%';
    return interactive
      ? '<button type="button" data-seq-start="'+start+'" data-seq-end="'+end+'" class="seq-block '+category+'" style="'+geometry+'" title="'+html(caption)+'" aria-label="'+html(caption)+'">'+html(caption)+'</button>'
      : '<i class="seq-block '+category+'" style="'+geometry+'" aria-hidden="true"></i>';
  };
  const featureTrack=(label,kind)=>selection[kind]?'<div class="seq-track"><b>'+label+'</b><div class="seq-runway">'+egfrSequenceData.features
    .filter(f=>f.kind===kind).map(f=>bar(f.start,f.end,seqBlockNames[f.name]+' · '+f.start+'–'+f.end,kind)).join('')+'</div></div>':'';
  const spans=[];
  for(const [position] of egfrSequenceData.mapping){
    const last=spans.at(-1);
    if(last&&position===last[1]+1) last[1]=position;
    else spans.push([position,position]);
  }
  return '<div class="seq-track seq-ruler"><b>UniProt 位点</b><div class="seq-ruler-ticks"><span>1</span><span>300</span><span>600</span><span>900</span><span>'+length+'</span></div></div>'+
    '<div class="seq-track"><b>已选区间</b><div class="seq-runway">'+bar(selection.start,selection.end,'','selected',false)+'</div></div>'+
    featureTrack('拓扑','topology')+featureTrack('结构域','domain')+
    (selection.coverage?'<div class="seq-track"><b>1XKK · A 链</b><div class="seq-runway">'+spans.map(([a,b])=>bar(a,b,'已观测 '+a+'–'+b,'observed')).join('')+'</div></div>':'');
}

function sequenceResidues(selection){
  const {windowStart,zoom,start,end}=selection;
  const last=Math.min(egfrSequenceData.sequence.length,windowStart+zoom-1);
  return '<p class="muted seq-window-label">显示 '+windowStart+'–'+last+' · 选中 '+start+'–'+end+'</p><div class="seq-residues">'+
    [...egfrSequenceData.sequence.slice(windowStart-1,last)].map((letter,index)=>{
      const position=windowStart+index;
      return '<button type="button" data-seq-start="'+position+'" data-seq-end="'+position+'" aria-pressed="'+(position>=start&&position<=end)+'" aria-label="'+position+' '+letter+'"><small>'+position+'</small><b>'+letter+'</b>'+
        (egfrObserved.has(position)?'<i aria-hidden="true"></i>':'')+'</button>';
    }).join('')+'</div>';
}

function sequenceEvidence(selection){
  const {start,end}=selection;
  const selected=selectedStructureRows(start,end);
  const first=selected[0],last=selected.at(-1);
  const authorLabel=([, ,author,insertion])=>author+insertion;
  const features=egfrSequenceData.features.filter(feature=>feature.start<=end&&feature.end>=start);
  return '<div class="seq-readout"><b>'+start+'–'+end+'</b><span>canonical · '+(end-start+1)+' aa</span></div>'+
    '<p>1XKK A 链已观测 '+selected.length+' / '+(end-start+1)+' 个所选残基'+
    (first?' · 首末 mmCIF label '+first[1]+'–'+last[1]+' · 首末作者编号 '+authorLabel(first)+'–'+authorLabel(last):' · 当前范围没有可高亮的原子')+'</p>'+
    (features.length?'<ul class="seq-features">'+features.map(f=>'<li>'+html(seqBlockNames[f.name])+' '+f.start+'–'+f.end+(f.codes.length?' · '+html(f.codes.join(', ')):'')+'</li>').join('')+'</ul>':'')+
    '<div class="chips seq-actions"><button type="button" data-seq-focus '+(!selected.length?'disabled':'')+'>在 1XKK 中定位</button>'+
    '<button type="button" data-seq-copy>复制所选序列</button></div>';
}

function renderSequenceExpansion(){
  const selection=sequenceState(), full=egfrSequenceData.sequence.length;
  const lapatinib=pilotNodes.get('p:DEMO-P012'),cetuximab=pilotNodes.get('p:DEMO-P016');
  return '<div class="seq-exp" data-sequence-surface><section class="panel padded seq-main">'+
    '<div class="panel-head"><div><h2>EGFR 蛋白序列</h2><p>人源 · UniProt P00533 · Canonical isoform 1 · 条目 v'+egfrSequenceData.entryVersion+' / 序列 v'+egfrSequenceData.sequenceVersion+'</p></div>'+
    '<b class="seq-length">'+full+' aa</b></div>'+
    '<div class="seq-rails">'+sequenceRail(selection)+'</div>'+
    '<div class="seq-tools"><form class="seq-range" data-seq-range><label>起点 <input name="start" type="number" min="1" max="'+full+'" required value="'+selection.start+'"></label>'+
    '<label>终点 <input name="end" type="number" min="1" max="'+full+'" required value="'+selection.end+'"></label><button type="submit">定位区间</button></form>'+
    '<form class="seq-search" data-seq-search><label>序列片段 <input name="query" type="search" placeholder="例如 LGSGAFG" autocomplete="off" required></label><button type="submit">搜索序列</button></form></div>'+
    '<div class="seq-search-results" aria-live="polite"></div>'+
    '<div class="seq-window-controls"><div class="chips"><button type="button" data-seq-window="-1">上一段</button><button type="button" data-seq-window="1">下一段</button></div>'+
    '<label>窗口大小 <select data-seq-zoom>'+[32,64,128].map(n=>'<option value="'+n+'"'+(n===selection.zoom?' selected':'')+'>'+n+' aa</option>').join('')+'</select></label>'+
    '<fieldset><legend>注释轨道</legend>'+[['topology','拓扑'],['domain','结构域'],['coverage','PDB 覆盖']].map(([key,label])=>
    '<label><input type="checkbox" data-seq-track="'+key+'" '+(selection[key]?'checked':'')+'>'+label+'</label>').join('')+'</fieldset></div>'+
    '<div class="seq-residue-panel">'+sequenceResidues(selection)+'</div>'+
    '<section class="seq-evidence" aria-label="序列选择详情">'+sequenceEvidence(selection)+'</section>'+
    '<p class="seq-status" role="status"></p>'+
    '<details><summary>序列与映射来源</summary><p>SIFTS 对齐 '+egfrSequenceData.alignment.join('–')+'。PDBe 观测记录证实 '+egfrSequenceData.mapping.length+' 个残基，并与本地 mmCIF 的原子、链、作者编号及插入码核对。</p>'+
    '<div class="chips">'+link(egfrSequenceData.sources[0],'UniProt canonical ↗')+link(egfrSequenceData.sources[1],'PDBe SIFTS ↗')+link(egfrSequenceData.sources[2],'PDBe 观测残基 ↗')+'</div></details></section>'+
    '<div class="seq-context">'+renderMoleculePanel('receptor')+
    '<section class="panel padded"><h2>关联商品</h2><p>1XKK 中的 FMM 对应 Lapatinib 分子。商品关联范围为该结构中的激酶域，不代表当前选中残基都直接接触配体。</p>'+
    (lapatinib?pilotProductButton(lapatinib):'')+
    '<p>试点中 Cetuximab 为 EGFR 靶点关联，当前未接入商品区间映射。</p>'+(cetuximab?pilotProductButton(cetuximab):'')+
    '<p class="muted">当前样本没有已验证的重组蛋白商品序列覆盖。</p></section></div></div>';
}

function refreshSequenceSelection(patch,{center=false,status=''}={}){
  const container=document.querySelector('[data-sequence-surface]');
  if(!container) return;
  const next={...sequenceState(),...patch};
  const length=egfrSequenceData.sequence.length;
  if(center) next.windowStart=next.start-Math.floor(next.zoom/4);
  next.windowStart=Math.max(1,Math.min(length-next.zoom+1,next.windowStart));
  state.expSequence=next;
  container.querySelector('.seq-rails').innerHTML=sequenceRail(next);
  container.querySelector('.seq-residue-panel').innerHTML=sequenceResidues(next);
  const evidence=container.querySelector('.seq-evidence');
  evidence.innerHTML=sequenceEvidence(next);
  if(patch.start!==undefined) revealExpansionSelection(evidence);
  const form=container.querySelector('[data-seq-range]');
  form.elements.start.value=next.start;
  form.elements.end.value=next.end;
  container.querySelector('.seq-status').textContent=status;
  if(patch.start!==undefined&&!status&&moleculeSession?.sequenceReady&&
    moleculeSession.panel.closest('[data-sequence-surface]')){
    if(selectedStructureRows(next.start,next.end).length) focusSequenceInStructure();
    else moleculeSession.port?.postMessage({type:'sequence-focus',ids:[]});
  }
}

function focusSequenceInStructure(){
  const panel=document.querySelector('[data-sequence-surface] .molecule-3d');
  if(!panel) return;
  const {start,end}=sequenceState();
  const mapped=selectedStructureRows(start,end);
  if(!mapped.length) return;
  openMolecule(panel,'egfr');
  if(moleculeSession?.panel!==panel) return;
  moleculeSession.sequenceLabels=mapped.map(row=>row[1]);
  if(moleculeSession.sequenceReady) moleculeSession.port?.postMessage({type:'sequence-focus',ids:moleculeSession.sequenceLabels});
}

document.addEventListener('submit',event=>{
  const form=event.target.closest('[data-seq-range],[data-seq-search]');
  if(!form) return;
  event.preventDefault();
  if(form.hasAttribute('data-seq-range')){
    const start=form.elements.start.valueAsNumber,end=form.elements.end.valueAsNumber;
    if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end>egfrSequenceData.sequence.length||end<start){
      form.closest('.seq-main').querySelector('.seq-status').textContent='请输入正确的区间，起点不能大于终点。';
      return;
    }
    refreshSequenceSelection({start,end},{center:true});
    return;
  }
  const query=form.elements.query.value.replace(/\s+/g,'').toUpperCase();
  const sequence=egfrSequenceData.sequence;
  const matches=[];
  if(/^[A-Z]+$/.test(query)){
    for(let at=sequence.indexOf(query);at>=0;at=sequence.indexOf(query,at+1)) matches.push(at+1);
  }
  form.closest('.seq-main').querySelector('.seq-search-results').innerHTML=matches.length
    ? '<p>'+matches.length+' 个匹配'+(matches.length>12?' · 显示前 12 个':'')+'</p><div class="chips">'+matches.slice(0,12).map(start=>
      '<button type="button" data-seq-start="'+start+'" data-seq-end="'+(start+query.length-1)+'">'+start+'–'+(start+query.length-1)+'</button>').join('')+'</div>'
    : '<p>未找到该序列片段。</p>';
});

document.addEventListener('change',event=>{
  const element=event.target;
  if(element.matches('[data-seq-zoom]')) refreshSequenceSelection({zoom:Number(element.value)},{center:true});
  if(element.matches('[data-seq-track]')) refreshSequenceSelection({[element.dataset.seqTrack]:element.checked});
});

document.addEventListener('click',event=>{
  const control=event.target.closest('[data-seq-start],[data-seq-window],[data-seq-focus],[data-seq-copy]');
  if(!control||control.disabled) return;
  if(control.hasAttribute('data-seq-start')){
    const {seqStart,seqEnd}=control.dataset;
    const shouldRestoreFocus=document.activeElement===control&&control.closest('.seq-residue-panel,.seq-rails');
    refreshSequenceSelection({start:Number(seqStart),end:Number(seqEnd)},{center:!control.closest('.seq-residue-panel')});
    if(shouldRestoreFocus){
      const replacement=[...document.querySelectorAll('button[data-seq-start]')].find(el=>
        el.dataset.seqStart===seqStart&&el.dataset.seqEnd===seqEnd&&el.className===control.className);
      replacement?.focus({preventScroll:true});
    }
  }
  if(control.hasAttribute('data-seq-window')){
    const current=sequenceState();
    refreshSequenceSelection({windowStart:current.windowStart+Number(control.dataset.seqWindow)*current.zoom});
  }
  if(control.hasAttribute('data-seq-focus')) focusSequenceInStructure();
  if(control.hasAttribute('data-seq-copy')){
    const status=control.closest('.seq-main').querySelector('.seq-status');
    const {start,end}=sequenceState();
    navigator.clipboard.writeText(egfrSequenceData.sequence.slice(start-1,end))
      .then(()=>{status.textContent='已复制 '+(end-start+1)+' 个氨基酸。';})
      .catch(()=>{status.textContent='剪贴板不可用。';});
  }
});

window.addEventListener('sequence-structure',event=>{
  const data=event.detail;
  const panel=document.querySelector('[data-sequence-surface]');
  if(!panel) return;
  if(data.type==='sequence-picked'){
    const position=egfrLabelToCanonical.get(data.label);
    if(position){
      refreshSequenceSelection({start:position,end:position},{center:true,status:'已从 1XKK 定位到 UniProt '+position});
      moleculeSession?.port?.postMessage({type:'sequence-focus',ids:[data.label],keepCamera:true});
    }
  } else if(data.type==='sequence-highlight'){
    panel.querySelector('.seq-status').textContent=data.count
      ?'已在 1XKK 高亮 '+data.count+' 个残基':'当前构建体未找到所选残基';
  }
});
