let expansionChart;
const analyticalCompound='p:DEMO-P012';
const analyticalRegistry={
  parameter:{label:'已发表 IC₅₀',simulation:false},
  model:{label:'模拟曲线',simulation:true}
};

function analyticalData(){
  const scene=scenes.find(item=>item.id==='egfr');
  return scene.edges.filter(edge=>edge.from==='DEMO-P012'&&edge.label==='活性测定').flatMap(edge=>{
    const match=edge.note.match(/(\d+)\s*nM/);
    const entity=scene.nodes.find(node=>node.id===edge.to);
    return match&&entity?[{name:entity.label,ic50:Number(match[1]),evidence:edge}]:[];
  });
}

function renderAnalyticalSummary(){
  const data=analyticalData().sort((left,right)=>left.name.localeCompare(right.name));
  if(!data.length) return '';
  return '<section class="panel padded"><h2>Lapatinib 活性矩阵</h2>'+
    '<p>人源 ERBB 受体构建 · 细胞 split TEV · SH2(GRB2) 招募报告 · IC₅₀（nM） · Fig. 5 · '+
    link(data[0].evidence.url,'实验原文 ↗')+'</p><div class="table-scroll"><table><thead><tr><th>商品 / 测定对象</th>'+
    data.map(item=>'<th>'+html(item.name)+'</th>').join('')+'</tr></thead><tbody><tr><td>Lapatinib</td>'+
    data.map(item=>'<td class="heat">'+item.ic50+' nM</td>').join('')+
    '</tr><tr><td>Erlotinib / Cetuximab</td><td colspan="'+data.length+'" class="missing">同一测定的记录未收录</td></tr></tbody></table></div>'+
    '<div class="exp-links">'+button('view','analytical','查看 Lapatinib 实验参数',{glyph:'assay'})+'</div></section>';
}

function renderAnalyticalExpansion(){
  const data=analyticalData();
  return '<section class="panel padded exp-panel"><h1>分析曲线 · Lapatinib</h1>'+
    '<p>人源 ERBB 受体构建 · 细胞 split TEV · SH2(GRB2) 招募报告 · Fig. 5</p>'+
    '<div class="exp-toolbar"><label>数据层 <select id="analytical-kind">'+Object.entries(analyticalRegistry)
      .map(([key,item])=>'<option value="'+key+'"'+((state.expAssayKind||'parameter')===key?' selected':'')+'>'+item.label+'</option>').join('')+
    '</select></label><label>横轴 <select id="analytical-scale"><option value="log">对数</option><option value="value"'+
    (state.expAssayScale==='value'?' selected':'')+'>线性</option></select></label>'+
    '<button id="analytical-reset">重置视图</button><button id="analytical-export">导出图表</button>'+
    pilotProductButton(pilotNodes.get(analyticalCompound))+'</div>'+
    (data.length?'<p id="analytical-status" class="exp-note" role="status"></p><div class="exp-chart" id="analytical-chart" aria-label="实验参数与模拟曲线"></div>':
      '<p>当前试点没有可用的定量记录。</p>')+
    '<div class="exp-inspector"><h2>发表参数与证据</h2><ul>'+data.map(item=>
      '<li data-assay-target="'+html(item.name)+'">'+html(item.name)+' · '+item.ic50+' nM · '+link(item.evidence.url,'实验原文 ↗')+'</li>').join('')+
    '</ul></div></section>';
}

function drawAnalyticalExpansion(){
  if(!expansionChart) return;
  const el=expansionChart.getDom();
  const colors=expansionColors(el);
  const evidence=analyticalData();
  const model=state.expAssayKind==='model';
  const scale=state.expAssayScale||'log';
  const note=model?'模拟曲线 · 假设响应 = 100 × 浓度 / (浓度 + IC₅₀)，Hill 斜率 1，无拟合。':
    '原始剂量–响应观测未接入。当前显示论文报告的 IC₅₀ 参数。';
  document.getElementById('analytical-status').textContent=note;
  const palette=['#3d74bb','#14786c','#a14f69'];
  const axis={axisLabel:{color:colors.ink},splitLine:{lineStyle:{color:colors.line}}};
  expansionChart.setOption({
    color:palette,backgroundColor:colors.paper,textStyle:{color:colors.ink},animation:false,
    title:{text:model?'模拟曲线 · 无原始观测':'发表的 IC₅₀ 参数',left:'center',textStyle:{color:colors.ink,fontSize:14}},
    grid:{top:72,left:112,right:35,bottom:80},legend:{top:29,textStyle:{color:colors.ink}},
    xAxis:{...axis,type:scale,name:model?'浓度 (nM)':'IC₅₀ (nM)',nameLocation:'middle',nameGap:32,
      min:scale==='log'?1:0,max:model?10000:1000},
    yAxis:{...axis,...(model?{type:'value',min:0,max:100,name:'模拟抑制 (%)'}:{type:'category',data:evidence.map(item=>item.name)})},
    dataZoom:[{type:'inside'},{type:'slider',bottom:14,height:14}],
    tooltip:{trigger:'axis',axisPointer:{type:'cross'},confine:true,formatter:items=>{
      if(!items.length) return '';
      const kind=model?'模型输出':'发表参数';
      return kind+' · '+items.map(item=>html(item.seriesName)+'<br>'+Number(item.value[0]).toPrecision(4)+' nM'+
        (model?' · '+Number(item.value[1]).toFixed(1)+'%':'')).join('<br>');
    }},
    series:evidence.map((item,index)=>{
      if(!model) return {name:item.name,type:'scatter',symbolSize:12,data:[[item.ic50,index]]};
      const x=Array.from({length:81},(_,sample)=>10**(sample/20));
      return {name:item.name,type:'line',showSymbol:false,lineStyle:{type:'dashed',width:2},
        data:x.map(concentration=>[concentration,100*concentration/(concentration+item.ic50)])};
    })
  },{notMerge:true});
}

function mountAnalyticalExpansion(){
  const el=document.getElementById('analytical-chart');
  if(!el) return;
  expansionChart=echarts.init(el);
  drawAnalyticalExpansion();
  animateExpansion(el,[{clipPath:'inset(0 90% 0 0)'},{clipPath:'inset(0 0 0 0)'}]);
}
function disposeAnalyticalExpansion(){
  expansionChart?.dispose();
  expansionChart=null;
}

function expansionDownload(url,name){
  const linkNode=document.createElement('a');
  linkNode.href=url;
  linkNode.download=name;
  linkNode.click();
}

document.addEventListener('change',event=>{
  if(event.target.id==='analytical-kind') state.expAssayKind=event.target.value;
  else if(event.target.id==='analytical-scale') state.expAssayScale=event.target.value;
  else if(event.target.id!=='appearance') return;
  drawAnalyticalExpansion();
  if(event.target.id==='analytical-kind') revealExpansionSelection(expansionChart?.getDom());
});
document.addEventListener('click',event=>{
  if(event.target.closest('#analytical-reset')) drawAnalyticalExpansion();
  if(event.target.closest('#analytical-export')&&expansionChart){
    const type=state.expAssayKind==='model'?'simulated':'published-ic50';
    expansionDownload(expansionChart.getDataURL({type:'png',pixelRatio:2}),
      'lapatinib-'+type+'.png');
  }
});
window.addEventListener('resize',()=>expansionChart?.resize());
