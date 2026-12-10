let viewer;
let ligand;
let connected=false;

window.addEventListener('message',event=>{
  if(connected||event.source!==window.parent||event.data?.type!=='receptor-structure') return;
  const port=event.ports[0];
  const {id,coordinates,matchPlate,sequenceMode}=event.data;
  if(!port||!['lapatinib','egfr'].includes(id)||typeof coordinates!=='string'||coordinates.length>500000) return;
  connected=true;
  port.onmessage=message=>{
    if(!viewer) return;
    if(message.data==='focus'&&ligand){
      viewer.plugin.managers.camera.focusLoci(ligand,{durationMs:matchMedia('(prefers-reduced-motion: reduce)').matches?0:250});
      port.postMessage({type:'focused'});
    }
    if(id==='egfr'&&['cartoon','gaussian-surface'].includes(message.data)){
      showProteinRepresentation(message.data,port);
    }
    if(id==='egfr'&&sequenceMode===true&&message.data?.type==='sequence-focus'){
      focusProteinSequence(message.data.ids,port,message.data.keepCamera!==true);
    }
    if(message.data?.type==='appearance'){
      const palettes={
        classic:{backgroundColor:0xffffff,selectColor:0x6e9deb},
        ice:{backgroundColor:0xf1f6f8,selectColor:0x67d7f6},
        yellow:{backgroundColor:0xf8f7ef,selectColor:0xffdf33},
        coral:{backgroundColor:0xfff5f5,selectColor:0xdf4850}
      };
      const canvas=viewer.plugin.canvas3d, palette=palettes[message.data.theme];
      if(canvas&&palette&&Object.hasOwn(palettes,message.data.theme)) {
        canvas.setProps({renderer:{...canvas.props.renderer,...palette}});
      }
    }
  };
  loadStructure(id,coordinates,port,matchPlate===true,sequenceMode===true);
});

function focusProteinSequence(ids,port,moveCamera){
  if(!Array.isArray(ids)||ids.length>352||ids.some(n=>!Number.isInteger(n)||n<25||n>352)) return;
  const plugin=viewer.plugin;
  const structure=plugin.managers.structure.hierarchy.current.structures[0]?.cell.obj?.data;
  if(!structure) return;
  if(!ids.length){
    plugin.managers.interactivity.lociSelects.deselectAll();
    return;
  }
  const {StructureElement,StructureProperties}=window.molstar.lib.structure;
  const loci=StructureElement.Loci.fromSchema(structure,{
    prefix:{label_asym_id:'A'},items:{label_seq_id:ids}
  });
  const count=new Set();
  StructureElement.Loci.forEachLocation(loci,location=>count.add(StructureProperties.residue.label_seq_id(location)));
  plugin.managers.interactivity.lociSelects.selectOnly({loci},false);
  if(moveCamera){
    if(count.size) plugin.managers.camera.focusLoci(loci,{durationMs:matchMedia('(prefers-reduced-motion: reduce)').matches?0:300});
    port.postMessage({type:'sequence-highlight',count:count.size});
  }
}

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

async function loadStructure(id,coordinates,port,matchPlate,sequenceMode){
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
      if(sequenceMode){
        const {StructureElement,StructureProperties}=library.lib.structure;
        viewer.plugin.behaviors.interaction.click.subscribe(({current})=>{
          const loci=current?.loci;
          if(!StructureElement.Loci.is(loci)) return;
          const location=StructureElement.Loci.getFirstLocation(loci);
          if(!location||StructureProperties.chain.label_asym_id(location)!=='A') return;
          port.postMessage({type:'sequence-picked',label:StructureProperties.residue.label_seq_id(location)});
        });
      }
      if(matchPlate){
        // Centre and axes from the 1XKK atom projection used to draw the preview.
        const target=[19.22778,42.61909,36.77308];
        const up=[0.472870,0.681407,-0.558640];
        const normal=[0.599340,-0.713481,-0.362955];
        const snapshot=canvas.camera.getSnapshot();
        const distance=canvas.camera.getTargetDistance(snapshot.radius);
        const position=target.map((coordinate,index)=>coordinate+normal[index]*distance);
        canvas.camera.setState({...snapshot,position,target,up},0);
        canvas.tick(performance.now(),{isSynchronous:true,updateControls:true});
      }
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
