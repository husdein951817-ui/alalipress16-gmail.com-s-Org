const { contextBridge, ipcRenderer } = require('electron');

// Expose safe, bounded platform APIs to the React renderer
contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  getPlatform: () => ipcRenderer.invoke('app:get-platform'),
  printDocument: (options) => ipcRenderer.invoke('app:print', options),
});
