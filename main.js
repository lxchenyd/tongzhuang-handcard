const { app, BrowserWindow, Menu, dialog, shell, screen, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let win = null;

const PDF_OPTS = {
  printBackground: true,
  preferCSSPageSize: true,
  pageSize: 'A4',
  landscape: true,
  margins: { marginType: 'none' }
};

function pad(n){ return String(n).padStart(2, '0'); }
function today(){
  const d = new Date();
  return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}

async function suggestName(){
  let code = '';
  try{
    code = await win.webContents.executeJavaScript(`(function(){
      if (window.DECK && DECK.length) return '多款' + DECK.length;
      var el = document.querySelector('#c1 .code');
      var v = el ? (el.textContent || '').trim() : '';
      return v && v !== '000000' ? v : '手卡';
    })()`, true);
  }catch(e){ code = '手卡'; }
  code = String(code || '手卡').replace(/[\\/:*?"<>|\s]/g, '');
  return '手卡_' + code + '_' + today() + '.pdf';
}

async function exportPDF(){
  if(!win) return;
  const name = await suggestName();
  const res = await dialog.showSaveDialog(win, {
    title: '导出 PDF',
    defaultPath: path.join(app.getPath('documents'), name),
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  });
  if(res.canceled || !res.filePath) return;
  try{
    const data = await win.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true,
      pageSize: 'A4',
      landscape: true,
      margins: { marginType: 'none' }
    });
    await fs.promises.writeFile(res.filePath, data);
    const r = await dialog.showMessageBox(win, {
      type: 'info',
      title: '导出完成',
      message: 'PDF 已保存',
      detail: res.filePath,
      buttons: ['打开文件夹', '关闭'],
      defaultId: 0,
      cancelId: 1
    });
    if(r.response === 0) shell.showItemInFolder(res.filePath);
  }catch(err){
    dialog.showErrorBox('导出失败', String(err && err.message ? err.message : err));
  }
}

function printNow(){
  previewPrint();
}

/* Electron 的 webContents.print() 弹的是 Chromium 原生对话框，天生没有预览。
   改成：先按打印参数生成 PDF，再用系统 PDF 阅读器打开——那份就是最终打印效果，
   在阅读器里确认后按 Ctrl+P 出纸。 */
async function previewPrint(){
  if(!win) return;
  try{
    const data = await win.webContents.printToPDF(PDF_OPTS);
    const name = await suggestName();
    const tmp = path.join(app.getPath('temp'), name.replace(/\.pdf$/i, '') + '_打印预览.pdf');
    await fs.promises.writeFile(tmp, data);
    const err = await shell.openPath(tmp);
    if(err) throw new Error(err);
  }catch(e){
    dialog.showErrorBox('生成打印预览失败', String(e && e.message ? e.message : e));
  }
}

ipcMain.handle('print-preview', async function(){
  try{
    if(!win) return { ok: false, error: '窗口未就绪' };
    const data = await win.webContents.printToPDF(PDF_OPTS);
    const name = await suggestName();
    const tmp = path.join(app.getPath('temp'), name.replace(/\.pdf$/i, '') + '_打印预览.pdf');
    await fs.promises.writeFile(tmp, data);
    const err = await shell.openPath(tmp);
    if(err) throw new Error(err);
    return { ok: true, path: tmp };
  }catch(e){
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});

function buildMenu(){
  const template = [
    {
      label: '文件',
      submenu: [
        { label: '导出 PDF…', accelerator: 'CmdOrCtrl+E', click: exportPDF },
        { label: '打印预览…', accelerator: 'CmdOrCtrl+P', click: printNow },
        { type: 'separator' },
        { role: 'quit', label: '退出' }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '刷新' },
        { role: 'resetZoom', label: '实际大小' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' }
      ]
    },
    {
      label: '帮助',
      submenu: [
        { label: '使用说明', click: function(){ if(win) win.webContents.executeJavaScript('toggleHelp()'); } },
        { label: '打开文件所在文件夹', click: function(){ shell.showItemInFolder(path.join(__dirname, 'app', 'index.html')); } }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow(){
  const area = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: Math.min(1400, area.width),
    height: Math.min(940, area.height),
    minWidth: 1280,
    minHeight: 700,
    backgroundColor: '#ece7dc',
    title: '童装产品手卡',
    /* 不要系统那条白标题栏：整条工具栏自己就是标题栏（页面里 body.is-app 会把 .tb 变成拖拽区，
       右侧留 152px 给下面的窗口按钮）。titleBarOverlay 用的是系统原生按钮，
       所以最小化/最大化/关闭的手感、Win11 的贴边布局、双击最大化全都还是系统的，
       不是我们自己画三个假按钮 */
    titleBarStyle: 'hidden',
    /* overlay 只负责那三个原生按钮，底色必须透明。之前填 #fff 想跟工具栏同色，
       结果这块底色不跟着工具栏走：它按系统缩放比单独铺了一块，在 200% 缩放的屏幕上
       比工具栏高出一倍，右上角就多出一块白补丁。透明之后只留按钮本体 */
    titleBarOverlay: { color: 'rgba(0,0,0,0)', symbolColor: '#2c241d', height: 53 },
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  /* 隐藏 Electron 模板菜单「文件 / 编辑 / 视图 / 帮助」——那是 Win32 时代的外观，
     而且功能全在自己的工具栏和右键里都有了，重复且割裂。
     用 autoHide 而不是删菜单：accelerator（Ctrl+E 导出、Ctrl+P 打印预览）
     和复制粘贴等 role 全部保留，按一下 Alt 还能临时唤出 */
  win.setAutoHideMenuBar(true);
  win.setMenuBarVisibility(false);
  /* 一屏放下整张 A4 横版（高 DPI / 小屏时窗口会挤，直接最大化） */
  win.once('ready-to-show', function(){ win.maximize(); win.show(); });
  /* ready-to-show 万一没来（某些显卡/远程桌面），页面加载完也照样显示 */
  win.webContents.once('did-finish-load', function(){
    setTimeout(function(){
      if(!win || win.isDestroyed()) return;
      if(!win.isVisible()){ win.maximize(); win.show(); }
    }, 400);
  });
  win.on('closed', function(){ win = null; });
  win.webContents.setWindowOpenHandler(function(){ return { action: 'deny' }; });
  win.webContents.on('will-navigate', function(e, url){
    if(url.indexOf('file://') !== 0) e.preventDefault();
  });
}

if(!app.requestSingleInstanceLock()){
  app.quit();
}else{
  app.on('second-instance', function(){
    if(!win) return;
    if(win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(function(){
    buildMenu();
    createWindow();
  });
  app.on('window-all-closed', function(){ app.quit(); });
}
