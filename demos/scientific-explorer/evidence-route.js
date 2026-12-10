const evidenceRouteIds = {
  go:'w:GO:0001525',
  receptor:'r:DEMO-R007',
  axitinib:'p:DEMO-P006',
  vandetanib:'p:DEMO-P007'
};

function angiogenesisRoute() {
  const {go, receptor, axitinib, vandetanib} = evidenceRouteIds;
  const annotation = pilotAdjacency.get(go)?.find(edge =>
    edge.category === 'participant' && edge.source === '公开来源' && pilotOther(edge, go).id === receptor);
  const relation = id => pilotAdjacency.get(receptor)?.find(edge =>
    edge.category === 'product' && edge.source === '项目原始索引' && pilotOther(edge, receptor).id === id);
  const entries = [
    ['go', 'GO 生物过程', annotation],
    ['receptor', '人源受体', annotation],
    ['axitinib', '索引商品', relation(axitinib)],
    ['vandetanib', '索引商品', relation(vandetanib)]
  ].map(([step, label, edge]) => ({step, label, edge, node:pilotNodes.get(evidenceRouteIds[step])}));
  return entries.every(entry => entry.node && entry.edge) ? entries : [];
}

function renderEvidenceInspection(entries, entry, pageId) {
  const {node, edge} = entry;
  const isGoAnnotation = edge.category === 'participant';
  const [go, receptor] = entries;
  return `<div class="evidence-route-inspection-content">
    <div class="evidence-route-provenance">${pilotBadge(edge.source)} ${pilotStatus(edge.status)}</div>
    <h3>${isGoAnnotation ? 'GO 注释来源审核' : '受体与商品关系审核'}</h3>
    <p class="evidence-route-endpoints">${html(isGoAnnotation
      ? go.node.name + ' → ' + receptor.node.name : receptor.node.name + ' → ' + node.name)}</p>
    <p class="evidence-route-reference"><code>${html(edge.reference)}</code></p>
    ${edge.note ? '<p class="muted">' + html(edge.note) + '</p>' : ''}
    <div class="evidence-route-actions">
      ${isGoAnnotation ? link(go.node.url, 'GO 术语 ↗') + link(edge.url, 'UniProt 注释 ↗') : ''}
      ${node.id === pageId ? '' : pilotButton(node, '打开 ' + node.name + ' 页面')}
    </div>
  </div>`;
}

function renderEvidenceRoute(node) {
  if (!Object.values(evidenceRouteIds).includes(node.id)) return '';
  const entries = angiogenesisRoute();
  if (!entries.length) return '';
  const selected = entries.find(entry => entry.node.id === pilot.evidenceStep) ||
    entries.find(entry => entry.node.id === node.id);
  const stepButton = entry => `<div class="evidence-route-stop" data-route-stop="${entry.step}">
    <button type="button" data-evidence-step="${entry.step}" aria-controls="angiogenesis-evidence"
      aria-label="${html(entry.node.name)} · 查看依据" aria-pressed="${entry === selected}">
      <span class="evidence-route-type">${html(entry.label)}</span>
      <strong>${html(entry.node.name)}</strong>
      <small>${html([entry.node.key, entry.node.standard !== entry.node.key && entry.node.standard, entry.node.sku]
        .filter(Boolean).join(' · '))}</small>
    </button>
  </div>`;

  return `<section class="panel padded evidence-route" aria-labelledby="angiogenesis-route-title"
      data-route-selection="${selected.step}">
    <h2 id="angiogenesis-route-title">血管生成证据路径</h2>
    <div class="evidence-route-layout">
      <div class="evidence-route-diagram" role="group" aria-label="从 GO 注释经受体查看两条商品关联">
        ${stepButton(entries[0])}
        <div class="evidence-route-join" aria-hidden="true"></div>
        ${stepButton(entries[1])}
        <div class="evidence-route-branches">${entries.slice(2).map(stepButton).join('')}</div>
      </div>
      <div class="evidence-route-inspection" id="angiogenesis-evidence" aria-live="polite" aria-atomic="true">
        ${renderEvidenceInspection(entries, selected, node.id)}
      </div>
    </div>
  </section>`;
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-evidence-step]');
  if (!control || control.getAttribute('aria-pressed') === 'true') return;
  const entries = angiogenesisRoute();
  const selected = entries.find(entry => entry.step === control.dataset.evidenceStep);
  if (!selected) return;
  const panel = control.closest('.evidence-route');
  panel.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
  control.setAttribute('aria-pressed', 'true');
  pilot.evidenceStep = selected.node.id;
  panel.dataset.routeSelection = selected.step;
  panel.querySelector('.evidence-route-inspection').innerHTML = renderEvidenceInspection(entries, selected, pilot.id);
});
