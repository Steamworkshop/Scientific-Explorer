const {contextBridge,ipcRenderer}=require('electron');

contextBridge.exposeInMainWorld('receptorStructures',{
  read: model=>ipcRenderer.invoke('receptor:read-structure',model)
});
