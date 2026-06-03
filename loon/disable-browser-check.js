// Loon http-request 脚本。
// 用于替换 browser-detect / browser-update 这两个小文件。

$done({
  response: {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store"
    },
    body: `
window.unsupportedBrowser = false;
window.browserUpdate = false;

if (window.CSS && CSS.supports) {
  const rawSupports = CSS.supports.bind(CSS);
  CSS.supports = function (...args) {
    const text = args.join(" ");
    if (
      text.includes("hsl(from") ||
      text.includes("relativeColor") ||
      text.includes("relative-color")
    ) {
      return true;
    }
    return rawSupports(...args);
  };
}
`
  }
});
