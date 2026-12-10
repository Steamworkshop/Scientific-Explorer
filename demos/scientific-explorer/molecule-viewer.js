let viewer;
let ligand;
let connected=false;

window.addEventListener('message',event=>{
  if(connected||event.source!==window.parent||event.data?.type!=='receptor-structure') return;
  const port=event.ports[0];
  const {id,coordinates}=event.data;
  if(!port||!['lapatinib','egfr'].includes(id)||typeof coordinates!=='string'||coordinates.length>500000) return;
  connected=true;
  port.onmessage=message=>{
    if(!viewer) return;
    if(message.data==='focus'&&ligand){
      viewer.plugin.managers.camera.focusLoci(ligand,{durationMs:250});
      port.postMessage({type:'focused'});
    }
    if(id==='egfr'&&['cartoon','gaussian-surface'].includes(message.data)){
      showProteinRepresentation(message.data,port);
    }
  };
  loadStructure(id,coordinates,port);
});

function proteinComponent(plugin){
  return plugin.managers.structure.hierarchy.current.structures[0]?.components.find(component=>
    component.cell.transform.tags?.includes('structure-component-static-polymer'));
}

function proteinRepresentation(component,type){
  return component?.representations.find(representation=>representation.cell.params?.values.type.name===type);
}

async function showProteinRepresentation(type,port){
  try{
    const plugin=viewer.plugin;
    let protein=proteinComponent(plugin);
    if(type==='gaussian-surface'&&!proteinRepresentation(protein,type)){
      await plugin.builders.structure.representation.addRepresentation(protein.cell,{
        type,typeParams:{alpha:0.42,tryUseGpu:false},color:'uniform',colorParams:{value:0x579bc7}
      });
      protein=proteinComponent(plugin);
    }
    const selected=proteinRepresentation(protein,type);
    if(!selected?.cell.obj?.data.repr.renderObjects.length) throw new Error('Protein geometry unavailable');
    const otherType=type==='cartoon'?'gaussian-surface':'cartoon';
    const previous=proteinRepresentation(protein,otherType);
    const manager=plugin.managers.structure.component;
    if(selected.cell.state.isHidden) manager.toggleVisibility([protein],selected);
    if(previous&&!previous.cell.state.isHidden) manager.toggleVisibility([protein],previous);
    plugin.canvas3d.tick(performance.now(),{isSynchronous:true,updateControls:true});
    port.postMessage({type:'protein-view',representation:type});
  }catch(error){
    console.error('Protein view failed:',error);
    port.postMessage({type:'protein-view-error'});
  }
}

async function loadStructure(id,coordinates,port){
  try{
    const library=window.molstar;
    if(!library?.Viewer) throw new Error('Mol* unavailable');
    const probe=document.createElement('canvas');
    const webgl=probe.getContext('webgl2');
    if(!webgl) throw new Error('WebGL unavailable');
    webgl.getExtension('WEBGL_lose_context')?.loseContext();
    viewer=await library.Viewer.create('molstar',{
      extensions:[],layoutIsExpanded:false,layoutShowControls:false,layoutShowSequence:false,
      layoutShowLog:false,layoutShowLeftPanel:false,layoutShowRemoteState:false,
      viewportShowExpand:false,viewportShowToggleFullscreen:false,viewportShowSelectionMode:false,
      volumeStreamingDisabled:true,viewportBackgroundColor:'white'
    });
    const complex=id==='egfr';
    await viewer.loadStructureFromData(coordinates,complex?'mmcif':'sdf',{
      dataLabel:complex?'1XKK · EGFR / Lapatinib':'PubChem 208908 · Lapatinib'
    });
    const structure=viewer.plugin.managers.structure.hierarchy.current.structures[0]?.cell.obj?.data;
    if(!structure||!viewer.plugin.canvas3d) throw new Error('Structure or renderer unavailable');
    const canvas=viewer.plugin.canvas3d;
    canvas.tick(performance.now(),{isSynchronous:true,updateControls:true});
    if(canvas.reprCount.value===0) throw new Error('3D geometry unavailable');
    if(complex){
      const {Loci}=library.lib.structure.StructureElement;
      const selection=Loci.fromSchema(structure,{label_comp_id:'FMM',label_asym_id:'D'});
      if(!Loci.isEmpty(selection)) ligand=selection;
    }
    const canShowProtein=complex&&Boolean(proteinRepresentation(proteinComponent(viewer.plugin),'cartoon'));
    port.postMessage({type:'loaded',canFocus:Boolean(ligand),canShowProtein});
  }catch(error){
    console.error('3D viewer failed:',error);
    viewer?.dispose();
    viewer=null;
    port.postMessage({type:'error'});
  }
}

window.addEventListener('pagehide',()=>viewer?.dispose());
