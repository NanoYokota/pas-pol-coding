import fs from 'fs';
import path from 'path';
import { sync as globSync } from 'glob';

const outputDir = path.resolve('./dist');
const htmlFiles = globSync(`${outputDir}/**/*.html`);
const cssFiles = globSync(`${outputDir}/assets/style/app.css`);
const imagesUsed = new Set();

// === ステップ1: HTMLファイルから使用画像のパスを収集 ===
htmlFiles.forEach((htmlFile) => {
  const htmlContent = fs.readFileSync(htmlFile, 'utf-8');

  const srcRegex = /src=["']([^"']+\.(?:jpg|jpeg|png|gif|svg|webp))["']/gi;
  const hrefRegex = /href=["']([^"']+\.(?:jpg|jpeg|png|gif|svg|webp))["']/gi;
  const srcsetRegex =
    /srcset=["']([^"']+\.(?:jpg|jpeg|png|gif|svg|webp))["']/gi;
  const urlRegex =
    /url\(["']?([^"')]+\.(?:jpg|jpeg|png|gif|svg|webp))["']?\)/gi;

  let match;
  while ((match = srcRegex.exec(htmlContent)) !== null) {
    const imagePath = match[1];
    // 相対パスを正規化してファイル名を取得
    const normalizedPath = imagePath.startsWith('./') ? imagePath.slice(2) : imagePath;
    imagesUsed.add(path.basename(normalizedPath));
  }
  while ((match = hrefRegex.exec(htmlContent)) !== null) {
    const imagePath = match[1];
    const normalizedPath = imagePath.startsWith('./') ? imagePath.slice(2) : imagePath;
    imagesUsed.add(path.basename(normalizedPath));
  }
  while ((match = srcsetRegex.exec(htmlContent)) !== null) {
    const imagePath = match[1];
    const normalizedPath = imagePath.startsWith('./') ? imagePath.slice(2) : imagePath;
    imagesUsed.add(path.basename(normalizedPath));
  }
  while ((match = urlRegex.exec(htmlContent)) !== null) {
    const imagePath = match[1];
    const normalizedPath = imagePath.startsWith('./') ? imagePath.slice(2) : imagePath;
    imagesUsed.add(path.basename(normalizedPath));
  }
});

// === ステップ1.5: CSSファイルから使用画像のパスを収集 ===
cssFiles.forEach((cssFile) => {
  const cssContent = fs.readFileSync(cssFile, 'utf-8');

  const urlRegex =
    /url\(["']?([^"')]+\.(?:jpg|jpeg|png|gif|svg|webp))["']?\)/gi;
  let match;
  while ((match = urlRegex.exec(cssContent)) !== null) {
    const imagePath = match[1];
    const normalizedPath = imagePath.startsWith('./') ? imagePath.slice(2) : imagePath;
    imagesUsed.add(path.basename(normalizedPath));
  }
});

// === ステップ2: すべての画像をチェックし、未使用のものを削除 ===
const allImages = globSync(`${outputDir}/assets/images/**/*.{jpg,jpeg,png,gif,svg,webp}`);

allImages.forEach((imagePath) => {
  const imageName = path.basename(imagePath);

  if (!imagesUsed.has(imageName)) {
    console.log(`🗑️ 削除される未使用画像: ${imagePath}`);
    fs.unlinkSync(imagePath);
  } else {
    console.log(`✅ 使用中の画像: ${imagePath}`);
  }
});

console.log(`📊 使用中の画像数: ${imagesUsed.size}`);
console.log(`📊 総画像数: ${allImages.length}`);
console.log('✨ 未使用画像の整理が完了しました！');
