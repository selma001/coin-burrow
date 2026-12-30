const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('burrow', {
  load: () => ipcRenderer.invoke('load'),
  save: data => ipcRenderer.invoke('save', data),
  exportCSV: csv => ipcRenderer.invoke('export-csv', csv),
});
