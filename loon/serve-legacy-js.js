// Loon http-request 脚本。
// 把 cdn3.ldstatic.com 的 JS 请求用 302 重定向到 GitHub Pages。
// 不使用 $httpClient.get 中转大文件，避免大包超时或返回残缺内容。

const BASE_URL = "https://bltbbb.github.io/linuxdo-bable";
const SOURCE_ORIGIN = "https://cdn3.ldstatic.com";
const ENABLED_PATHS = new Set([
  "/assets/br/discourse-noxmkrwq.digested.js",
  "/assets/br/google-tag-manager-00fbfe51.js",
  "/assets/plugins/footnote_extra-b1daff43.js"
]);

try {
  const requestUrl = new URL($request.url);

  if (
    requestUrl.origin === SOURCE_ORIGIN &&
    ENABLED_PATHS.has(requestUrl.pathname)
  ) {
    $done({
      response: {
        status: 302,
        headers: {
          Location: BASE_URL + requestUrl.pathname,
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*"
        }
      }
    });
  } else {
    $done({});
  }
} catch {
  $done({});
}
