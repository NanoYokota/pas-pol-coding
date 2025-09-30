import chokidar from 'chokidar';
import fs from 'fs';
import sharp from 'sharp';
import path from 'path';

const inputDir = './dist/assets/images/';

// サポートされている画像形式
const SUPPORTED_FORMATS = ['.jpg', '.jpeg', '.png', '.gif', '.svg'];
const SKIP_FORMATS = ['.svg', '.gif'];

const watcher = chokidar.watch(`${inputDir}`, {
  ignored: (filePath, stats) =>
    stats?.isFile() && !SUPPORTED_FORMATS.some((ext) => filePath.endsWith(ext)),
  persistent: true,
});

const processImage = async (file) => {
  try {
    // エラーになるので少し待つ
    await new Promise((resolve) => setTimeout(resolve, 100));

    const ext = path.extname(file).toLowerCase();
    const webpPath = file + '.webp';

    // 既にWebPが存在する場合はスキップ
    if (fs.existsSync(webpPath)) {
      console.log(`✅ 既にWebP生成済み（スキップ）: ${path.basename(file)}`);
      return;
    }

    // SVG/GIFの場合はスキップ
    if (SKIP_FORMATS.includes(ext)) {
      console.log(
        `📄 ${ext.toUpperCase()}ファイル（スキップ）: ${path.basename(file)}`
      );
      return;
    }

    const image = sharp(file);
    const metadata = await image.metadata();
    let processed = image;

    // 画像形式に応じた最適化
    switch (metadata.format) {
      case 'jpeg':
        processed = image.jpeg({ mozjpeg: true, quality: 85 });
        break;
      case 'png':
        processed = image.png({ compressionLevel: 9 });
        break;
      default:
        console.log(`⚠️ 未対応の形式: ${metadata.format}`);
        return;
    }

    // 元画像を圧縮
    const tempPath = file + '.temp';
    await processed.toFile(tempPath);
    fs.renameSync(tempPath, file);
    console.log(`🔧 元画像を圧縮: ${path.basename(file)}`);

    // WebP変換
    await sharp(file).webp({ quality: 85 }).toFile(webpPath);
    console.log(`🆕 WebP生成: ${path.basename(webpPath)}`);
  } catch (err) {
    console.error(`❌ 変換エラー: ${path.basename(file)}`, err.message);
  }
};

watcher.on('add', processImage);

console.log(`🔄 画像監視中: ${inputDir}`);
console.log(`📁 サポート形式: ${SUPPORTED_FORMATS.join(', ')}`);
