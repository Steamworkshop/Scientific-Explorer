const egfrReactionTour={
  id:'egfr-mechanism',sceneId:'egfr',title:'从 EGFR 反应找到 Lapatinib 和实验依据',
  question:'从 EGFR 二聚反应出发，能找到有靶点与测定依据的小分子商品吗？',
  context:'从反应识别受体，沿可追溯的关系找到商品，再核对同一研究的测定对象和参数。',
  steps:[
    ['定位 EGFR 二聚反应','要确认这个反应在通路图中连接哪些输入与产物。点击图中的反应节点。',
      {view:'reactome',expPath:'R-HSA-177929',expEntity:'',expAccession:'',expOverlay:true,expAssayKind:'parameter',expAssayScale:'log',
        target:'.reactome-event[data-rx-stable="R-HSA-177922"]',advance:'live',
        evidence:'点击后看右侧反应详情中的 Reactome R-HSA-177922，以及「图中关联」的输入与产物。'}],
    ['把反应上下文带到关系图','要确认这个反应对应的通路，在项目网络中连接哪些有标准身份的蛋白。',
      {view:'reactome',expPath:'R-HSA-177929',expEntity:'',expAccession:'',expOverlay:true,
        target:'.reactome-panel [data-action="exp-reactome-graph"]',advance:'live',
        evidence:'先看「通路证据与商品」的 EGFR 映射，再在关系图检查 Signaling by EGFR 的参与通路记录。'}],
    ['从通路聚焦 EGFR','要确认网络中的 EGFR 与通路里的蛋白身份一致，再从靶点查找商品。',
      {view:'network',focus:'R-HSA-177929',
        target:'.inspector [data-action="focus"][data-value="egfr"]',advance:'live',
        evidence:'看右侧「关联证据」里的 Reactome R-HSA-177929 与 UniProt P00533。'}],
    ['从 EGFR 选择 Lapatinib','要确认 Lapatinib 是哪一条有记录的商品关联。',
      {view:'network',focus:'egfr',
        target:'.inspector [data-action="product"][data-value="DEMO-P012"]',advance:'live',
        evidence:'看右侧「关联证据」中的样例索引 entity_product(DEMO-R003, DEMO-P012)。该条目记录商品关联。'}],
    ['从商品页打开实验参数','要核对实际商品编号，再看论文在哪种测定体系中报告了这个分子的活性。',
      {view:'product',focus:'DEMO-P012',expAssayKind:'parameter',expAssayScale:'log',
        target:'.product-intro [data-value="analytical"]',advance:'live',
        evidence:'看商品页「供应与身份」中的 DEMO-SKU-012，以及「关联受体与证据」里的 EGFR 记录。'}],
    ['核对发表的 EGFR 测定','要判断哪一个 IC₅₀ 对应 EGFR，并核对参数的实验条件。',
      {view:'analytical',focus:'DEMO-P012',expAssayKind:'parameter',expAssayScale:'log',
        target:'.exp-inspector [data-assay-target="EGFR"] a',
        evidence:'在「发表参数与证据」看 EGFR 305 nM，点实验原文核对 split TEV 研究 Fig. 5。当前缺少原始剂量–响应观测。'}]
  ]
};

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
  ]},
  egfrReactionTour
];

const tourPilot = {alk:'p:DEMO-P001',egfr:'r:DEMO-R003',integrin:'r:a4b1',
  'evidence-review':'r:DEMO-R005','model-discovery':'w:GO:0001525','egfr-mechanism':'p:DEMO-P012'};
const existingTourEvidence={
  alk:[
    '查看商品页「技术资料」中的 HEK293、Fc 构建与来源。',
    '查看网络侧栏的商品身份关联，核对项目记录与供应商描述各自支持的结论。',
    '展开功能结果商品卡的「查看关联依据」，对照血管生成注释与 VEGFR2 商品关系。',
    '查看「继续找商品」里的共享靶点和样例索引出处。',
    '在 Vandetanib 商品页核对 SKU、化学结构及 VEGFR2 关联，确认这是另一个商品条目。'
  ],
  egfr:[
    '在「供应与身份」核对 DEMO-SKU-016，规格与供应区标注实际可用的库存和货期数据。',
    '看比较页「靶点与来源」列，区分项目原始关联与供应商机制资料。',
    '在通路参与者表核对两条 Reactome 分支及 SHC1 / GRB2 / SOS1 的样本交集。',
    '在 Lapatinib 行核对 DEMO-SKU-012 和靶点记录。打开详情后可继续查实验参数。'
  ],
  integrin:[
    '在「技术资料」核对 ITGA4、ITGB1 的蛋白编号与构建区段。',
    '用关系图连线或下方列表检查组成亚基和家族归类的来源记录。',
    '在 AIIB2 行核对 ITGB1 靶点，打开商品页确认 SKU 和抗体资料。'
  ],
  'evidence-review':[
    '右侧关系详情显示合成目录和 CANON–TSID 配对。',
    '看关系详情中的待审标签及 合成来源编号。',
    '看关系详情里的 split TEV Fig. 5 和 ERBB2/ERBB3 测定对象。'
  ],
  'model-discovery':[
    '在「表达、疾病与结构」核对 HPA 人源数据及表达类别。',
    '在功能结果卡展开证据，区分 GO 功能注释、物种关系和商品关联。',
    '核对比较表中 DEMO-P002 的鼠源条目，查看关系与来源列。',
    '研究清单可导出当前候选与依据，打开商品可进一步核对构建。'
  ]
};
let presentation = null;

function tourControl(step) {
  return [...document.querySelectorAll(step.target)].find(element=>element.getClientRects().length&&!element.disabled)||
    (step.fallback&&document.querySelector(step.fallback))||null;
}

function followTourClick(control,activate) {
  if(!presentation) return false;
  const {tour,index}=presentation;
  const step=tour.steps[index][2];
  if(!step.advance||control!==tourControl(step)) return false;
  if(step.advance==='live'){
    activate();
    presentation={tour,index:index+1};
    renderTour();
    focusTourTarget(tour.steps[index+1][2]);
  } else goToTour(tour.id,index+1);
  return true;
}

function renderTour() {
  const dock=byId('tour-dock');
  const formerTarget=document.querySelector('.tour-highlight');
  if(formerTarget){
    formerTarget.classList.remove('tour-highlight');
    if(formerTarget.dataset.benchMotion==='tour-target') delete formerTarget.dataset.benchMotion;
  }
  if (!presentation) {dock.innerHTML=''; explorerAppearance.tour(dock,null,null); return;}
  const {tour,index}=presentation;
  const [title,copy,step]=tour.steps[index];
  const last=index===tour.steps.length-1;
  const customer=customers[tour.id];
  const target=tourControl(step);
  const action=target?.getAttribute('aria-label')||target?.textContent.trim();
  const option=item=>'<option value="'+item.id+'"'+(item.id===tour.id?' selected':'')+'>'+html(item.question||item.title)+'</option>';
  const goal=customer?.goal||tour.question;
  const outcome=customer?.outcome||tour.context;
  const evidence=step.evidence||existingTourEvidence[tour.id]?.[index];
  dock.innerHTML='<section class="tour-box" aria-label="演示控制">'+
    '<div class="tour-meta"><label>用例 <select id="tour-choose"><optgroup label="现有用例">'+tours.map(option).join('')+
    '</optgroup><optgroup label="从研究问题出发">'+researchJourneys.map(option).join('')+
    '</optgroup></select></label><span>'+ (index+1)+' / '+tour.steps.length+'</span>'+(tour.mode?'<small>'+html(researchModes[tour.mode]+' · '+tour.profiles.map(id=>researchProfiles[id]).join(' / '))+'</small>':'')+'</div>'+
    '<div class="tour-copy" aria-live="polite"><strong>'+html(title)+'</strong><p>'+html(copy)+'</p>'+
    (action?'<p class="tour-instruction"><b>点击或按 Enter</b>「'+html(action)+'」</p>':'<p class="tour-instruction">可使用底部的翻页按钮继续。</p>')+
    (evidence?'<p class="tour-customer tour-evidence"><b>证据位置</b> '+html(evidence)+'</p>':'')+
    '<p class="tour-customer"><b>客户目标</b> '+html(goal)+'</p>'+
    '<p class="tour-customer"><b>搜索价值</b> '+html(outcome)+'</p></div>'+
    '<div class="tour-actions">'+(tourPilot[tour.id]?button('pilot-open',tourPilot[tour.id],'在试点中验证')+button('view','audit','用例与来源'):'')+
    (index?button('tour-prev','','上一步'):'')+
    button(last?'tour-replay':'tour-next','',last?'重播用例':'下一步',{active:true})+button('tour-exit','','退出演示')+'</div></section>';
  target?.classList.add('tour-highlight');
  explorerAppearance.tour(dock,tour.id+'|'+index,target);
}

function goToTour(id, index=0) {
  const legacy=tours.find(item=>item.id===id);
  const journey=!legacy&&researchJourneys.find(item=>item.id===id);
  const tour=legacy||(journey&&guidedResearchScenario(journey));
  const step=tour?.steps[index]?.[2];
  if(!step) return;
  presentation={tour,index};
  if(step.pilotId) pilotOpen(step.pilotId,step.candidateId);
  else {
    chooseScene(tour.sceneId||tour.id);
    const {target,advance,fallback,evidence,...page}=step;
    Object.assign(state,{source:'',...page});
    if(tour===egfrReactionTour) state.networkExplosion=networkExplosionDefaults;
    render();
  }
  focusTourTarget(step);
}

function focusTourTarget(step){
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
