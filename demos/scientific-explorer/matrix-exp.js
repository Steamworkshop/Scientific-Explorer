const matrixProfiles={
  products:{label:'靶点 × 商品',category:'product',kind:'product',glyph:'product'},
  pathways:{label:'靶点 × 通路',category:'participant',kind:'pathway',glyph:'pathway'},
  provenance:{label:'靶点 × 证据来源',glyph:'database'}
};
const expansionMatrixPage=10;
const expansionMatrixRows=20;

function expansionMatrixData(){
  const mode=state.expMatrixMode||'products';
  const profile=matrixProfiles[mode];
  const needle=(state.expMatrixQuery||'').trim().toLowerCase();
  const nodeMatches=node=>[node.name,node.key,node.standard,node.sku].some(value=>value?.toLowerCase().includes(needle));
  const matchingEdge=(node,edge)=>{
    const other=pilotOther(edge,node.id);
    const source=edge.source.includes('公开')?'外部':'项目';
    return (!state.source||state.source===source)&&(mode==='provenance'||edge.category===profile.category&&other.kind===profile.kind);
  };
  const columnId=(node,edge)=>mode==='provenance'?edge.source:pilotOther(edge,node.id).id;
  const fields=new Map();
  const rows=[];
  for(const node of activePilotData.nodes.filter(node=>node.kind==='receptor')){
    const cells=new Map();
    for(const edge of pilotAdjacency.get(node.id).filter(edge=>matchingEdge(node,edge))){
      const id=columnId(node,edge);
      const other=mode==='provenance'?null:pilotOther(edge,node.id);
      if(needle&&!nodeMatches(node)&&!(other?nodeMatches(other):id.toLowerCase().includes(needle))) continue;
      fields.set(id,{id,name:other?.name||id,node:other});
      if(!cells.has(id)) cells.set(id,[]);
      cells.get(id).push(edge);
    }
    if(cells.size||!needle||nodeMatches(node)) rows.push({node,cells});
  }
  if(state.expMatrixSort==='name') rows.sort((a,b)=>a.node.name.localeCompare(b.node.name));
  else rows.sort((a,b)=>b.cells.size-a.cells.size||a.node.name.localeCompare(b.node.name));
  const columns=[...fields.values()].sort((a,b)=>a.name.localeCompare(b.name));
  const page=Math.min(state.expMatrixPage||0,Math.max(0,Math.ceil(columns.length/expansionMatrixPage)-1));
  const rowPage=Math.min(state.expMatrixRowPage||0,Math.max(0,Math.ceil(rows.length/expansionMatrixRows)-1));
  return {rows,columns,page,rowPage,
    visible:columns.slice(page*expansionMatrixPage,(page+1)*expansionMatrixPage),
    visibleRows:rows.slice(rowPage*expansionMatrixRows,(rowPage+1)*expansionMatrixRows),profile};
}

function expansionMatrixInspector(matrix){
  const [rowId,columnId]=(state.expMatrixCell||'').split('|');
  const row=matrix.rows.find(item=>item.node.id===rowId);
  const column=matrix.columns.find(item=>item.id===columnId);
  if(!row) return '<p>选择靶点、列或单元格查看记录。</p>';
  const graphLink=findExpansionGraphTarget(row.node.id)?button('exp-graph',row.node.id,'在关系图中查看'):'';
  if(!column) return '<h3>'+html(row.node.name)+'</h3>'+pilotButton(row.node,'打开靶点')+
    ' '+graphLink+renderExpansionNavigation(row.node);
  const edges=row.cells.get(columnId)||[];
  return '<h3>'+html(row.node.name)+' × '+html(column.name)+'</h3><div class="exp-links">'+
    pilotButton(row.node,'打开靶点')+graphLink+
    (column.node?pilotButton(column.node,'打开 '+column.node.name):'')+'</div>'+
    renderExpansionNavigation(row.node)+
    (!edges.length?'<p>当前视图未收录对应关系，关系状态未知。</p>':edges.map(pilotEvidence).join(''));
}

function renderMatrixExpansion(){
  const matrix=expansionMatrixData();
  const mode=state.expMatrixMode||'products';
  const [rowId,columnId]=(state.expMatrixCell||'').split('|');
  return '<section class="panel padded exp-panel"><h1>连接矩阵</h1>'+
    '<div class="exp-toolbar"><label>矩阵模式 <select id="exp-matrix-mode">'+Object.entries(matrixProfiles)
      .map(([key,profile])=>'<option value="'+key+'"'+(key===mode?' selected':'')+'>'+profile.label+'</option>').join('')+
    '</select></label>'+selectFilter('exp-matrix-source','证据来源',[['','全部'],['项目','项目'],['外部','外部']],state.source)+
    '<form id="exp-matrix-query"><label>筛选名称或标识 <input type="search" value="'+html(state.expMatrixQuery||'')+'"></label> <button>筛选</button></form>'+
    '<label>行排序 <select id="exp-matrix-sort"><option value="degree">关系覆盖</option><option value="name"'+
      (state.expMatrixSort==='name'?' selected':'')+'>名称</option></select></label>'+
    '<button id="exp-matrix-export">导出 CSV</button></div>'+
    '<p class="exp-note">数字为已收录的关系记录数。斜线表示关系状态未知。打开格子可查证据。CSV 导出当前筛选下所有页的已收录关系。</p>'+
    (matrix.visible.length?'<div class="exp-toolbar" aria-label="矩阵分页"><span>靶点 '+(matrix.rowPage*expansionMatrixRows+1)+'–'+
      Math.min(matrix.rows.length,(matrix.rowPage+1)*expansionMatrixRows)+' / '+matrix.rows.length+'</span>'+
      (matrix.rowPage?button('exp-matrix-row-page',matrix.rowPage-1,'上一组行'):'')+
      ((matrix.rowPage+1)*expansionMatrixRows<matrix.rows.length?button('exp-matrix-row-page',matrix.rowPage+1,'下一组行'):'')+
      '<span>列 '+(matrix.page*expansionMatrixPage+1)+'–'+Math.min(matrix.columns.length,(matrix.page+1)*expansionMatrixPage)+' / '+matrix.columns.length+'</span>'+
      (matrix.page?button('exp-matrix-page',matrix.page-1,'上一组列'):'')+
      ((matrix.page+1)*expansionMatrixPage<matrix.columns.length?button('exp-matrix-page',matrix.page+1,'下一组列'):'')+'</div>'+
      '<div class="exp-matrix-shell"><table class="exp-matrix"><thead><tr><th scope="col">靶点</th>'+
      matrix.visible.map(column=>'<th scope="col"'+(column.id===columnId?' data-picked':'')+'>'+expansionGlyph(matrix.profile.glyph)+
        (column.node?pilotButton(column.node):html(column.name))+'</th>').join('')+
      '</tr></thead><tbody>'+matrix.visibleRows.map(row=>'<tr'+(row.node.id===rowId?' data-picked':'')+'><th scope="row">'+
      button('exp-matrix-cell',row.node.id+'|',row.node.name)+'</th>'+matrix.visible.map(column=>{
        const count=row.cells.get(column.id)?.length;
        const id=row.node.id+'|'+column.id;
        return '<td><button data-action="exp-matrix-cell" data-value="'+html(id)+'" data-status="'+(count?'existing':'missing')+
          '" aria-pressed="'+String(state.expMatrixCell===id)+'" aria-label="'+html(row.node.name+' × '+column.name+' · '+(count?count+' 条记录':'未收录'))+
          '">'+(count||'／')+'</button></td>';
      }).join('')+'</tr>').join('')+'</tbody></table></div>':'<p role="status">没有匹配的矩阵列，可以清除筛选。</p>')+
    '<section class="exp-inspector" aria-label="矩阵证据">'+expansionMatrixInspector(matrix)+'</section></section>';
}

function expansionMatrixAction(action,value){
  if(action==='exp-matrix-cell'){
    state.expMatrixCell=value;
    const panel=document.querySelector('.exp-panel');
    const [rowId,columnId]=value.split('|');
    const matrix=expansionMatrixData();
    for(const row of panel.querySelectorAll('tbody tr')) row.toggleAttribute('data-picked',row.querySelector('th button')?.dataset.value===rowId+'|');
    for(const [index,column] of matrix.visible.entries()){
      panel.querySelectorAll('thead th')[index+1]?.toggleAttribute('data-picked',column.id===columnId);
    }
    for(const cell of panel.querySelectorAll('td button')) cell.setAttribute('aria-pressed',String(cell.dataset.value===value));
    const inspector=panel.querySelector('.exp-inspector');
    inspector.innerHTML=expansionMatrixInspector(matrix);
    if(columnId) revealExpansionSelection(inspector);
    return;
  }
  if(action==='exp-matrix-row-page') state.expMatrixRowPage=Number(value);
  else state.expMatrixPage=Number(value);
  render();
}

function expansionMatrixExport(){
  const matrix=expansionMatrixData();
  const quote=value=>'"'+String(value??'').replaceAll('"','""')+'"';
  const rows=[['靶点','列','状态','关系','来源','审核','依据','靶点ID','关系对象ID','商品SKU','商品TSID',
    '证据URL','Variant原页','Variant审核来源','Variant原记录审核与采用','Variant原审核依据']];
  const columns=new Map(matrix.columns.map((column,index)=>[column.id,{...column,index}]));
  for(const row of matrix.rows){
    const cells=[...row.cells].sort(([left],[right])=>columns.get(left).index-columns.get(right).index);
    for(const [id,links] of cells){
      for(const edge of links){
        const other=pilotOther(edge,row.node.id);
        const proof=edge.variantEvidence||[];
        const skus=other.kind!=='product'?'':other.skuAmbiguous?[...new Set(proof.map(item=>item.sku))].join(' | '):other.sku;
        const evidence=select=>[...new Set(proof.map(select).filter(Boolean))].join(' | ');
        rows.push([row.node.name,columns.get(id).name,'已收录',edge.label,edge.source,edge.status,edge.reference,
          row.node.key,other.key,skus,other.kind==='product'?other.tsid:'',edge.url,evidence(item=>item.url),
          evidence(item=>[item.basis,item.rel,'索引行 '+item.indexRow,item.sourceSheet&&item.sourceSheet+' 行 '+item.sourceRow].filter(Boolean).join(' · ')),
          evidence(item=>[item.rel,item.reviewState,item.adopted&&'采用 '+item.adopted,item.action].filter(Boolean).join(' · ')),
          evidence(item=>item.original)]);
      }
    }
  }
  const url=URL.createObjectURL(new Blob(['\ufeff',rows.map(row=>row.map(quote).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));
  expansionDownload(url,'scientific-explorer-connectivity.csv');
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}

function resetMatrixPages(){
  Object.assign(state,{expMatrixCell:'',expMatrixPage:0,expMatrixRowPage:0});
}

document.addEventListener('change',event=>{
  if(event.target.id==='exp-matrix-mode'){
    state.expMatrixMode=event.target.value;
  }else if(event.target.id==='exp-matrix-source'){
    state.source=event.target.value;
  }else if(event.target.id==='exp-matrix-sort') state.expMatrixSort=event.target.value;
  else return;
  resetMatrixPages();
  render();
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='exp-matrix-query') return;
  event.preventDefault();
  state.expMatrixQuery=event.target.querySelector('input').value;
  resetMatrixPages();
  render();
});
document.addEventListener('click',event=>{
  if(event.target.closest('#exp-matrix-export')) expansionMatrixExport();
});
