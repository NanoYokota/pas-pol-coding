module.exports = {
  plugins: [
    require("autoprefixer")({
      // 対応するブラウザの設定
      overrideBrowserslist: ["> 0.5%", "last 2 versions", "not dead", "not op_mini all"],
    }),
  ],
};
