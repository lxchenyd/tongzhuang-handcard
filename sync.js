/* 把源「童装产品手卡.html」同步成 app/index.html，免得两份内容走散。
   源文件查找顺序：
     1. 上一层的 童装产品手卡.html  ← 本地工作区（在知识库目录里直接改那一份）
     2. src/童装产品手卡.html      ← 仓库单独 clone 时用这份快照
   用法：npm run sync（打包前会自动跑一次） */
const fs = require('fs');
const path = require('path');

const candidates = [
  path.join(__dirname, '..', '童装产品手卡.html'),
  path.join(__dirname, 'src', '童装产品手卡.html')
];
const src = candidates.find(p => fs.existsSync(p));
const dir = path.join(__dirname, 'app');
const dst = path.join(dir, 'index.html');

if(!src){
  console.error('找不到源文件，试过：\n  ' + candidates.join('\n  '));
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(src, dst);
const kb = (fs.statSync(dst).size / 1024).toFixed(1);
console.log('已同步 ' + path.relative(__dirname, src) + ' -> app/index.html (' + kb + ' KB)');
