const { app, BrowserWindow, ipcMain, net, protocol, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const structureFiles=new Map([['lapatinib','lapatinib-208908.sdf'],['egfr','1xkk.cif']]);
const expandedCatalog=app.commandLine.hasSwitch('explorer-variant');

const viewerScheme='receptor-3d';
const viewerAssets=new Map([
  ['/molecule-viewer.html','molecule-viewer.html'],
  ['/molecule-viewer.css','molecule-viewer.css'],
  ['/molecule-viewer.js','molecule-viewer.js'],
  ['/vendor/molstar/molstar.js','vendor/molstar/molstar.js'],
  ['/vendor/molstar/molstar.css','vendor/molstar/molstar.css']
]);
protocol.registerSchemesAsPrivileged([{scheme:viewerScheme,privileges:{standard:true,secure:true}}]);

if (!app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', path.join(app.getPath('appData'), expandedCatalog?'Scientific-Explorer-Release-Variant':'Scientific-Explorer-Release'));
}
app.whenReady().then(() => {
  protocol.handle(viewerScheme,request=>{
    const url=new URL(request.url);
    const file=viewerAssets.get(url.pathname);
    if(request.method!=='GET'||url.host!=='viewer'||!file) return new Response(null,{status:404});
    return net.fetch(pathToFileURL(path.join(__dirname,file)).href);
  });
  const window = new BrowserWindow({
    width: 1440, height: 940, minWidth: 630, minHeight: 560,
    backgroundColor: '#edf3f7', autoHideMenuBar: true,
    title: 'Scientific Explorer | Receptor',
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, preload: path.join(__dirname, "structure-preload.cjs") }
  });
  window.webContents.on('will-navigate', event => event.preventDefault());
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (new URL(url).protocol === 'https:') shell.openExternal(url).catch(console.error);
    return { action: 'deny' };
  });
  const entry=path.join(__dirname,'index.html');
  const entryUrl=pathToFileURL(entry);
  if(expandedCatalog) entryUrl.searchParams.set('catalog','variant');
  ipcMain.handle('receptor:read-structure',(event,id)=>{
    const file=structureFiles.get(id);
    if(!file||event.sender!==window.webContents||event.senderFrame!==window.webContents.mainFrame
      ||event.senderFrame.url!==entryUrl.href) throw Error('Invalid structure request');
    return fs.readFile(path.join(__dirname,'structures-3d',file),'utf8');
  });
  window.on('closed',()=>ipcMain.removeHandler('receptor:read-structure'));
  window.loadURL(entryUrl.href);
});
app.on('window-all-closed', () => app.quit());
