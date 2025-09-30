import { defineConfig } from '@rspack/cli';
import { rspack } from '@rspack/core';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import fg from 'fast-glob';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(new URL(import.meta.url).pathname);

// Target browsers, see: https://github.com/browserslist/browserslist
const targets = ['> 0.5%', 'last 2 versions', 'not dead', 'not op_mini all'];

// Pug変数
import siteData from './src/views/data/siteData.js';
// 出力ファイル名を変更フラグ "index" または "flat" を選択
const outputHtmlType = 'index';
// pugファイルを取得
const viewsDir = path.resolve(__dirname, 'src/views/pages');
const pugFiles = fg.sync(path.join(viewsDir, '**/*.pug'), {
  ignore: ['**/_*'], //_ で始まるファイルを除外
});

// PUGファイルからpubPath変数を抽出する関数
const extractPubPath = (filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf8');

    // pubPathを抽出
    const pubPathMatch = content.match(/- pubPath = ['"]([^'"]+)['"]/);
    if (pubPathMatch) {
      return pubPathMatch[1];
    }

    return null;
  } catch (error) {
    console.error(`Error reading PUG file: ${filePath}`, error);
    return null;
  }
};

// TypeScriptを使用するかどうか（環境変数で制御可能）
const isTypeScript = process.env.USE_TYPESCRIPT === 'true';

// 複数のpugを自動出力
const htmlPlugins = pugFiles.map((file) => {
  const relativePath = path.relative(viewsDir, file).replace(/\.pug$/, '');
  // PUGファイルからcssPathを抽出
  const pubPath = extractPubPath(file);
  // cssPathが設定されている場合はそれを使用、そうでなければデフォルト
  const publicPath = pubPath || '/';

  let filename;
  if (relativePath === 'index') {
    filename = 'index.html';
  } else if (outputHtmlType === 'index') {
    filename = path.join(relativePath, 'index.html');
  } else {
    filename = `${relativePath}.html`;
  }
  return new HtmlWebpackPlugin({
    template: file,
    filename: `./${filename}`,
    publicPath: publicPath,
    minify: process.env.NODE_ENV === 'production',
    templateParameters: {
      ...siteData,
    },
    scriptLoading: 'blocking',
    inject: 'body',
  });
});

export default defineConfig({
  entry: {
    main: [
      './src/style/app.scss',
      isTypeScript ? './src/scripts/app.ts' : './src/scripts/app.js',
    ],
  },
  output: {
    filename: 'assets/scripts/app.js',
    assetModuleFilename: 'assets/images/[name][ext]',
    hotUpdateChunkFilename: '/hot/main.js',
    hotUpdateMainFilename: '/hot/main.json',
    clean: process.env.NODE_ENV === 'production',
  },
  devServer: {
    static: path.join(__dirname, 'dist'),
    compress: false,
    hot: true,
    port: 8080,
    open: true,
    watchFiles: ['src/**/*'],
    devMiddleware: {
      writeToDisk: true,
    },
  },

  module: {
    rules: [
      {
        test: /\.(png|jpg|jpeg|gif|svg|webp)$/i,
        type: 'asset/resource',
      },
      {
        test: /\.scss$/,
        use: [
          rspack.CssExtractRspackPlugin.loader,
          {
            loader: 'css-loader',
            options: {
              url: false,
            },
          },
          'postcss-loader',
          {
            loader: 'sass-loader',
            options: {
              sourceMap: process.env.NODE_ENV !== 'production',
            },
          },
        ],
      },
      {
        test: /\.pug$/,
        use: [
          {
            loader: '@webdiscus/pug-loader',
            options: {
              mode: 'compile',
            },
          },
        ],
      },
      {
        test: isTypeScript ? /\.ts$/ : /\.js$/,
        use: [
          {
            loader: 'builtin:swc-loader',
            options: {
              jsc: {
                parser: {
                  syntax: isTypeScript ? 'typescript' : 'ecmascript',
                },
              },
              env: { targets },
            },
          },
        ],
      },
    ],
  },
  plugins: [
    ...htmlPlugins,
    new rspack.CssExtractRspackPlugin({
      filename: 'assets/style/app.css',
    }),
    new rspack.CopyRspackPlugin({
      patterns: [
        {
          from: 'src/images',
          to: 'assets/images',
        },
      ],
    }),
  ],
  optimization: {
    minimizer: [
      new rspack.SwcJsMinimizerRspackPlugin(),
      new rspack.LightningCssMinimizerRspackPlugin({
        minimizerOptions: { targets },
      }),
    ],
  },
  experiments: {
    css: false, // CSS関連の実験的機能を無効にする
  },
});
