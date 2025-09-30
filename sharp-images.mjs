import fs from "fs";
import sharp from "sharp";
import path from "path";

const inputDir = "./dist/assets/images";
const tempDir = "./dist/assets/temp_images";

if (!fs.existsSync(inputDir)) {
  console.error(`❌ 書き出された画像が見つかりません: ${inputDir}`);
  process.exit(1);
}

fs.mkdirSync(tempDir, { recursive: true });

async function compressImages() {
  try {
    const files = await fs.promises.readdir(inputDir);

    for (const file of files) {
      const inputPath = path.join(inputDir, file);
      const tempPath = path.join(tempDir, file);

      if (!/\.(jpe?g|png|webp|gif|svg)$/i.test(file)) {
        console.log(`⚠ スキップ: ${file}`);
        continue;
      }

      const image = sharp(inputPath);
      const metadata = await image.metadata();
      let processed = image;

      switch (metadata.format) {
        case "jpeg":
          processed = image.jpeg({ mozjpeg: true, quality: 85 });
          break;
        case "png":
          processed = image.png({ compressionLevel: 9 });
          break;
        case "webp":
          processed = image.webp({ quality: 85 });
          break;
        case "gif":
          processed = image.gif();
          break;
        case "svg":
          fs.copyFileSync(inputPath, tempPath);
          console.log(`✅ SVGコピー: ${file}`);
          continue;
      }

      await processed.toFile(tempPath);
      console.log(`✅ 圧縮完了: ${file}`);
    }

    const tempFiles = await fs.promises.readdir(tempDir);
    for (const file of tempFiles) {
      fs.renameSync(path.join(tempDir, file), path.join(inputDir, file));
    }

    fs.rmSync(tempDir, { recursive: true, force: true });
    console.log("🎉 すべての画像を圧縮 & 上書きしました！");
  } catch (error) {
    console.error("❌ 圧縮エラー:", error);
  }
}

compressImages();
