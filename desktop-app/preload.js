const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('markitDesktop', {
  getServerUrl: () => ipcRenderer.invoke('get-server-url'),
  setServerUrl: (url) => ipcRenderer.invoke('set-server-url', url),
  retryLoad: () => ipcRenderer.invoke('retry-load'),
});
