# linuxdo-bable

把 LINUX DO 的前端 JS 转译成 iOS Safari 16.3 更容易解析的版本，并通过 GitHub Pages 托管给 Loon 使用。

## 使用流程

1. 把这个目录推到 GitHub 仓库，仓库名建议保持 `linuxdo-bable`。
2. 在 GitHub 仓库设置里开启 Pages，来源选择 GitHub Actions。
3. 运行 `Build Legacy JS` workflow。
4. 构建完成后，访问：

```text
https://你的用户名.github.io/linuxdo-bable/manifest.json
```

5. 修改 `loon/serve-legacy-js.js` 里的：

```js
const BASE_URL = "https://YOUR_GITHUB_USERNAME.github.io/linuxdo-bable";
```

改成你的 GitHub Pages 地址。

## Loon 配置

MitM 域名只保留静态 CDN：

```text
cdn3.ldstatic.com
```

不要 MitM `linux.do` 主站，否则容易触发 Cloudflare / HTTP2 链路问题。

添加一个 `http-request` 脚本规则：

```regex
^https:\/\/cdn3\.ldstatic\.com\/.*\.js$
```

脚本选择：

```text
serve-legacy-js.js
```

参数：

```text
需要 Body：关
二进制 Body：关
超时：30
```

`serve-legacy-js.js` 使用 302 响应跳转到 GitHub Pages，不在 Loon 脚本里二次下载大文件。这样比 `$httpClient.get` 中转稳定。

脚本内部目前只重写非 0 字节的已知文件，避免把 `vendor-gvfzcitk.digested.js` 这种构建时抓到空内容的文件替换掉。

如果还需要单独禁用浏览器检测，可以再添加：

```regex
^https:\/\/cdn3\.ldstatic\.com\/assets\/br\/browser-(?:detect|update)-.*\.js$
```

脚本选择：

```text
disable-browser-check.js
```

## 更新资源

LINUX DO 更新后，文件名 hash 可能会变。用 Loon 请求记录查新的 JS URL，然后更新 `targets.json`，重新运行 GitHub Actions。

构建脚本会从 `targets.json` 的入口递归扫描相对 JS import，并一起转译依赖 chunk。
