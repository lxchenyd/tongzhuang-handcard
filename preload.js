/* 页面和主进程之间的唯一通道：自动保存用。
   页面里读 window.handcard；浏览器打开时没有这个对象，页面会自己跳过自动保存。 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('handcard', {
  save: function(json){ ipcRenderer.send('handcard:save', json); },
  load: function(){ return ipcRenderer.invoke('handcard:load'); },
  clear: function(){ ipcRenderer.send('handcard:clear'); },
  where: function(){ return ipcRenderer.invoke('handcard:where'); },
  /* 打印预览：主进程生成 PDF 后用系统阅读器打开（Electron 原生打印对话框没有预览） */
  printPreview: function(){ return ipcRenderer.invoke('print-preview'); }
});
