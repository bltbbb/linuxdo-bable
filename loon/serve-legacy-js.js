// Loon http-request 脚本。
// 把 cdn3.ldstatic.com 的 JS 请求替换为 GitHub Pages 上的转译版本。

const BASE_URL = "https://YOUR_GITHUB_USERNAME.github.io/linuxdo-bable";
const SOURCE_ORIGIN = "https://cdn3.ldstatic.com";

let targetUrl = null;

try {
  const requestUrl = new URL($request.url);
  if (
    requestUrl.origin === SOURCE_ORIGIN &&
    requestUrl.pathname.endsWith(".js")
  ) {
    targetUrl = BASE_URL + requestUrl.pathname;
  }
} catch {}

if (!targetUrl) {
  $done({});
} else {
  $httpClient.get(
    {
      url: targetUrl,
      headers: {
        "Cache-Control": "no-cache"
      }
    },
    (error, response, body) => {
      if (error || !body || response.status >= 400) {
        $done({});
        return;
      }

      $done({
        response: {
          status: 200,
          headers: {
            "Content-Type": "application/javascript; charset=utf-8",
            "Cache-Control": "no-store",
            "Access-Control-Allow-Origin": "*"
          },
          body
        }
      });
    }
  );
}
