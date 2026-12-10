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
      {view:'pilot',pilotId:id,target:'.pilot-product-info a',fallback:'#page-back:not([disabled])',evidence:journey.productCheck}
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
    const evidence=shared
      ? '在「继续找商品」展开同靶点商品的「查看关联依据」，核对 '+shared.name+' 与两件商品的关系。'
      : next.kind==='product'
        ? '在「候选商品」展开 '+next.name+' 的关联依据，核对「'+relation.label+'」、来源和审核标签。'
        : '展开 '+next.name+' 旁的依据，核对「'+relation.label+'」记录及来源与审核标签。';
    return [
      node.name+' → '+next.name,entry,
      {view:'pilot',pilotId:id,candidateId:next.kind==='product'&&node.kind!=='product'?next.id:null,
        target:buttonTarget+' button[data-action="pilot-open"][data-value='+JSON.stringify(next.id)+']',advance:true,evidence}
    ];
  });
  return {id:journey.id,title:journey.question,question:journey.question,profiles:journey.profiles,mode:journey.mode,
    context:journey.context,steps};
}
