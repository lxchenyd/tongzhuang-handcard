# 童装产品手卡

一个单文件的 A4 横向「产品手卡」生成器：**一行填一款**，从 Excel 导入，自动排版成「一页一款」的手卡，直接打印或导出 PDF。给直播间、商品部、样衣间这类需要「一屏看全一款商品信息」的场景用。

- 网页版：`src/童装产品手卡.html` 单文件，双击就能开，不需要服务器
- 本地版：同内容打包成 Windows 免安装 exe（Electron），多一个「导出 PDF」菜单

## 功能

- **Excel 一行一款**：自带 26 列模板，模板首行就是填写说明，第二行一条完整示例
- **带图导入**：主图 / 色1 / 色2 / 详情四张图，WPS 的「嵌入单元格」和普通插入都认；也能把「款号.jpg」直接拖进页面
- **卖点最多 5 条**：一条里留一个空格，空格后面的字在手卡上自动变红（如「内里加绒 不扎皮肤」）
- **尺码自动适配**：尺码填在「尺码明细」表，按款号自动对上，裤装 / 上衣 / 裙装三种量法自动切换，不用自己算
- **A4 横向满版**：无页边距，一页一款；打印前自动清掉宿主环境注入的页边距，不会多出半页白纸
- **存档与恢复**：可把当前全部款式导出成 JSON 存档，下次导入继续用

## 目录

```
.
├─ src/
│  ├─ 童装产品手卡.html     主程序（单文件，含内嵌模板）
│  └─ 手卡数据表模板.xlsx   26 列导入模板
├─ app/index.html           由 sync.js 生成，不要手改
├─ main.js                  Electron 主进程：窗口、菜单、导出 PDF、打印
├─ preload.js               预加载脚本
├─ sync.js                  把 src 的 HTML 同步成 app/index.html
├─ build/
│  ├─ icon.ico              程序图标
│  └─ icon.png
└─ package.json             打包配置（electron-builder，portable 单文件 exe）
```

## 快速开始

只想看效果，直接双击 `src/童装产品手卡.html`。

走本地 exe 版：

```powershell
npm install
npm start                # 开发态跑一下
npm run build            # 出 dist\童装产品手卡.exe（单文件、免安装）
```

改页面的流程：

```powershell
# 改的永远是 src\童装产品手卡.html
npm run sync             # 同步成 app\index.html
npm start                # 看效果
npm run build            # 重新出 exe
```

## 模板

`src/手卡数据表模板.xlsx`，两张表：

**「手卡数据」** 26 列固定表头，一行一款：

```
品牌 / 款号 / 品名 / 模板品类 / 款式类型 / 季节 / 版型 / 颜色 / 尺码范围 /
面料成分 / 执行标准 / 安全类别 / 发货时效 / 吊牌价 / 售价 / 现货数量 / 预售数量 /
卖点1 / 卖点2 / 卖点3 / 卖点4 / 卖点5 / 主图 / 色1 / 色2 / 细节图
```

- 模板品类只写「裤装 / 上衣 / 裙装」，它决定尺码量法和手卡表头
- 卖点最多 5 条，一条一格，不够就空着
- 图片插在最后四列的格子里，每款最多 4 张

**「尺码明细」**：款号 / 尺码 / 身高 / 衣长 / 胸围 / 肩宽 / 裙长 / 裤长 / 腰围 / 臀围 / 直播价。一个尺码一行，A 列款号要和「手卡数据」一致，只填该品类对应的三列，其余留空。

填完存 `.xlsx`，回页面点「导入 Excel」，有几行就生成几页。

## 导出 PDF 的两个坑

- 目标打印机选 **「另存为 PDF」**、边距「无」、缩放 100%，出来的就是 A4 横向满版
- 不要用 WPS 的 PDF 虚拟打印机：它不读 `@page`，会按驱动自己的默认纸向出成纵向，那是驱动的问题，不是页面的问题

## 依赖版本

- Electron 45.6.0（Chromium 内核，打印结果与 Chrome 一致）
- electron-builder 26.x

国内网络下载慢可以换镜像：

```powershell
$env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
$env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"
```

## 许可

[MIT](LICENSE) © 2026 chenyudong01
