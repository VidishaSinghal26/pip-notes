const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pip', {
  opacity: v => ipcRenderer.send('opacity', v),
  collapse: on => ipcRenderer.send('collapse', on),
  hide: () => ipcRenderer.send('hide'),
  remind: text => ipcRenderer.send('remind', text)
});
