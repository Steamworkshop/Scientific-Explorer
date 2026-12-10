const tours = [
  {id:'alk', title:'从重组蛋白追到科研线索', steps:[
    ['确认商品构建体','客户从已知货号开始，核对 ALK1 商品的身份。',{view:'product',focus:'DEMO-P001',target:'.product-intro [data-action="focus"]',advance:true}],
    ['从受体关系进入功能发现','网络显示商品身份与靶点。侧栏有直接进入功能发现的按钮。',{view:'network',focus:'DEMO-P001',target:'.inspector [data-value="discover"]',advance:true}],
    ['在同一功能下找到不同靶点的商品','血管生成连接多个受体。VEGFR2 / KDR 下有 Axitinib，BMP9 / GDF2 下有重组配体。证据可在每张卡内展开。',{view:'discover',discover:'angio',target:'.discovery-group [data-action="product"][data-value="DEMO-P006"]',advance:true}],
    ['从 Axitinib 跳到另一个商品页','在「继续找商品」可以直接打开同样经样例索引关联 VEGFR2 的 Vandetanib。',{view:'product',focus:'DEMO-P006',target:'#related-products [data-value="DEMO-P007"]',advance:true}],
    ['在同靶点商品之间往返','Vandetanib 的结构、项目关联和公开来源都保留在商品页。可直接打开 Axitinib。',{view:'product',focus:'DEMO-P007',target:'#related-products [data-value="DEMO-P006"]'}]
  ]},
  {id:'egfr', title:'比较同靶点的商品', steps:[
    ['从 Cetuximab 商品页开始','先核对 SKU、规格库存快照和货期缺项。',{view:'product',focus:'DEMO-P016',target:'#tabs [data-value="compare"]',advance:true}],
    ['比较抗体与小分子','比较表把商品、关系和来源放在一行。通路页可核对共同参与者。',{view:'compare',target:'#tabs [data-value="pathway"]',advance:true}],
    ['检查两条通路的共享节点','通路页显示 EGFR 与 ERBB2 的样本交集；可返回商品比较继续筛选。',{view:'pathway',target:'#tabs [data-value="compare"]',advance:true}],
    ['从比较表直达商品','在对应商品行点名称即可打开详情，查看结构图和关联商品。',{view:'compare',target:'#body [data-action="product"][data-value="DEMO-P012"]'}]
  ]},
  {id:'integrin', title:'区分家族、复合物和亚基', steps:[
    ['查看 α4β1 复合物商品','技术资料保留 ITGA4 与 ITGB1 的构建区段和原始蛋白编号。',{view:'product',focus:'DEMO-P017',target:'.product-intro [data-action="focus"]',advance:true}],
    ['看组成和归属关系','两跳网络显示复合物、亚基和家族归类。比较视图可查看各商品对应的对象。',{view:'network',hops:2,target:'#tabs [data-value="compare"]',advance:true}],
    ['直达 β1 抗体商品','从商品名称直接打开 AIIB2，核对其 ITGB1 靶点来源。',{view:'compare',target:'#body [data-action="product"][data-value="DEMO-P020"]'}]
  ]},
  {id:'evidence-review', sceneId:'egfr', title:'审核一条关系是否足以支持选品', steps:[
    ['检查原始商品关联','合成目录中的 DEMO-R003 / DEMO-P016 是原商品关联的出处。证据按钮可用于重新选中该关系。',{view:'network',focus:'DEMO-P016',level:3,edge:'DEMO-P016>egfr:原始商品关联',target:'.inspector [data-action="edge"]'}],
    ['识别需要人工核对的语义锚点','EGFR/ErbB2 并写词条保留原行与待审状态。证据按钮对应这一条语义记录。',{view:'network',focus:'ptr-combined',level:3,edge:'ptr-combined>egfr:Semantic Binding Anchor',target:'.inspector [data-action="edge"]'}],
    ['核对外部实测对象','72 nM 对应 ERBB2/ERBB3 组合测定。论文链接留在证据中，也可从这里直接打开商品页。',{view:'network',focus:'DEMO-P012',level:3,edge:'DEMO-P012>erbb23:活性测定',target:'.inspector [data-action="product"][data-value="DEMO-P012"]'}]
  ]},
  {id:'model-discovery', sceneId:'alk', title:'从内皮研究问题反向找小鼠工具', steps:[
    ['确认研究模型的表达线索','先看人源内皮 RNA 分类。小鼠表达需要独立核对。',{view:'context',target:'#tabs [data-value="discover"]',advance:true}],
    ['从血管生成反查候选工具','功能结果按关联对象分组。进入比较页后用物种进一步收窄。',{view:'discover',discover:'angio',target:'#tabs [data-value="compare"]',advance:true}],
    ['保存鼠源候选商品','小鼠结果包含鼠源构建体和标注鼠反应性的抗体。选择鼠 ALK1 重组蛋白保存。',{view:'compare',species:'鼠',target:'#body [data-action="save"][data-value="DEMO-P002"]'}],
    ['打开研究清单交接','清单可导出带证据的 CSV。它也提供直达商品的按钮。如果清单里没有该候选，先返回比较页加入。',{view:'workspace',target:'#body [data-action="open-saved-product"][data-value="alk|DEMO-P002"]',fallback:'#tabs [data-value="compare"]'}]
  ]}
];

const tourPilot = {alk:'p:DEMO-P001',egfr:'r:DEMO-R003',integrin:'r:a4b1',
  'evidence-review':'r:DEMO-R005','model-discovery':'w:GO:0001525'};
let presentation = null;

function tourControl(step) {
  return [...document.querySelectorAll(step.target)].find(element=>element.getClientRects().length&&!element.disabled)||
    (step.fallback&&document.querySelector(step.fallback))||null;
}

function followTourClick(control) {
  if(!presentation) return false;
  const {tour,index}=presentation;
  const step=tour.steps[index][2];
  if(!step.advance||control!==tourControl(step)) return false;
  goToTour(tour.id,index+1);
  return true;
}

function renderTour() {
  const dock=byId('tour-dock');
  document.querySelector('.tour-highlight')?.classList.remove('tour-highlight');
  if (!presentation) {dock.innerHTML=''; return;}
  const {tour,index}=presentation;
  const [title,copy,step]=tour.steps[index];
  const last=index===tour.steps.length-1;
  const customer=customers[tour.id];
  const target=tourControl(step);
  const action=target?.textContent.trim();
  const option=item=>'<option value="'+item.id+'"'+(item.id===tour.id?' selected':'')+'>'+html(item.question||item.title)+'</option>';
  const goal=customer?.goal||tour.question;
  const outcome=customer?.outcome||tour.context;
  dock.innerHTML='<section class="tour-box" aria-label="演示控制">'+
    '<div class="tour-meta"><label>用例 <select id="tour-choose"><optgroup label="现有用例">'+tours.map(option).join('')+
    '</optgroup><optgroup label="从研究问题出发">'+researchJourneys.map(option).join('')+
    '</optgroup></select></label><span>'+ (index+1)+' / '+tour.steps.length+'</span>'+(tour.mode?'<small>'+html(researchModes[tour.mode]+' · '+tour.profiles.map(id=>researchProfiles[id]).join(' / '))+'</small>':'')+'</div>'+
    '<div class="tour-copy" aria-live="polite"><strong>'+html(title)+'</strong><p>'+html(copy)+'</p>'+
    (action?'<p class="tour-instruction"><b>点击或按 Enter</b>「'+html(action)+'」</p>':'<p class="tour-instruction">可使用底部的翻页按钮继续。</p>')+
    '<p class="tour-customer"><b>客户目标</b> '+html(goal)+'</p>'+
    '<p class="tour-customer"><b>搜索价值</b> '+html(outcome)+'</p></div>'+
    '<div class="tour-actions">'+(tourPilot[tour.id]?button('pilot-open',tourPilot[tour.id],'在试点中验证')+button('view','audit','用例与来源'):'')+
    (index?button('tour-prev','','上一步'):'')+
    button(last?'tour-replay':'tour-next','',last?'重播用例':'下一步',{active:true})+button('tour-exit','','退出演示')+'</div></section>';
  target?.classList.add('tour-highlight');
}

function goToTour(id, index=0) {
  const legacy=tours.find(item=>item.id===id);
  const journey=!legacy&&researchJourneys.find(item=>item.id===id);
  const tour=legacy||(journey&&guidedResearchScenario(journey));
  const step=tour?.steps[index]?.[2];
  if(!step) return;
  presentation={tour,index};
  if(step.pilotId) pilotOpen(step.pilotId);
  else {
    chooseScene(tour.sceneId||tour.id);
    Object.assign(state,{source:'', ...Object.fromEntries(Object.entries(step).filter(([key])=>!['target','advance','fallback'].includes(key)))});
    render();
  }
  const target=tourControl(step);
  if(target){
    const bounds=target.getBoundingClientRect();
    const dockTop=byId('tour-dock').getBoundingClientRect().top;
    if(bounds.top<16 || bounds.bottom>dockTop-10) target.scrollIntoView({block:'center'});
    target.focus({preventScroll:true});
  } else {
    byId('tour-dock').querySelector('[data-action="tour-next"], [data-action="tour-replay"]')?.focus({preventScroll:true});
  }
}

function tourAction(action,value) {
  if(action==='tour-start') goToTour(state.scene.id);
  if(action==='tour-select') goToTour(value);
  if(action==='tour-next'&&presentation) goToTour(presentation.tour.id,presentation.index+1);
  if(action==='tour-prev'&&presentation) goToTour(presentation.tour.id,presentation.index-1);
  if(action==='tour-replay'&&presentation) goToTour(presentation.tour.id);
  if(action==='tour-exit'){
    presentation=null;
    renderTour();
    byId('tour-start').focus({preventScroll:true});
  }
}

document.addEventListener('change',event=>{
  if(event.target.id==='tour-choose') act('tour-select',event.target.value);
});
document.addEventListener('keydown',event=>{
  if(event.altKey||!presentation || event.target.closest('input,select,textarea')) return;
  const action={ArrowRight:'tour-next',ArrowLeft:'tour-prev',Escape:'tour-exit'}[event.key];
  if(action){event.preventDefault();act(action);}
});
