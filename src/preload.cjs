const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('burrow', {
  load: () => ipcRenderer.invoke('load'),
  ready: () => ipcRenderer.send('ready'),
  save: data => ipcRenderer.invoke('save', data),
  exportCSV: csv => ipcRenderer.invoke('export-csv', csv),
});
