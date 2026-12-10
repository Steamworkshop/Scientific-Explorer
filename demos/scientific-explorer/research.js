function guideRelation(from,to) {
  return pilotAdjacency.get(from)?.find(edge=>pilotOther(edge,from)?.id===to);
}

function guidedResearchScenario(journey) {
  const ids=journey.path;
  const steps=ids.map((id,index)=>{
    const node=pilotNodes.get(id), next=pilotNodes.get(ids[index+1]);
    if(!node) throw Error('Research step has no entity: '+id);
    if(!next) return [
      '查看 '+node.name+' 商品资料',
      '已到达真实商品页。可查看规格、结构或技术资料，也可以打开商品关联依据。',
      {view:'pilot',pilotId:id,target:'.pilot-product-info a',fallback:'#page-back:not([disabled])'}
    ];
    const relation=guideRelation(id,next.id);
    const shared=node.kind==='product'&&next.kind==='product'
      ? pilotRelated(node,'product','receptor').map(edge=>pilotOther(edge,id)).find(target=>guideRelation(target.id,next.id))
      : null;
    if(!relation&&!shared) throw Error('Research step has no evidence: '+id+' → '+next.id);
    const buttonTarget=next.kind==='product'
      ? (node.kind==='product'?'.product-next':'.pilot-results')
      : '.pilot-neighbor';
    const instruction=shared
      ? '两个商品通过 '+shared.name+' 相连。商品页「继续找商品」提供此入口。'
      : '沿「'+relation.label+'」打开 '+next.name+'。可展开查看来源与审核状态。';
    const entry=index===0&&journey.id==='gene-panel'
      ? '预设清单为 SHC1、GRB2 和 SOS1；这里从 SHC1 进入。'+instruction
      : instruction;
    return [
      node.name+' → '+next.name,entry,
      {view:'pilot',pilotId:id,target:buttonTarget+' button[data-action="pilot-open"][data-value='+JSON.stringify(next.id)+']',advance:true}
    ];
  });
  return {id:journey.id,title:journey.question,question:journey.question,profiles:journey.profiles,mode:journey.mode,
    context:journey.context,steps};
}
