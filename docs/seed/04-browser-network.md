# 浏览器与网络

## Q：从输入 URL 到页面展示发生了什么？

链路：DNS 解析（浏览器缓存→系统→运营商）→ TCP 三次握手 → TLS 握手（非对称算法交换出对称密钥，之后对称加密传输）→ 发 HTTP 请求过 Nginx 反代到应用 → 响应回来先看缓存：强缓存命中直接用本地，没命中带 ETag 走协商缓存 304 不下载 body → 解析：HTML 建 DOM、CSS 建 CSSOM，合成渲染树 → layout 布局算几何 → paint 绘制 → composite 合成层上屏。前端要能往自己项目上挂：Nginx proxy_buffering off 是"代理缓冲"环节的逆向应用，监控 SDK 挂在 fetch/XHR 和渲染异常环节上。

## Q：强缓存和协商缓存？

强缓存：Cache-Control（max-age、immutable）控制，不发请求直接用本地；协商缓存：本地副本过期了，带 If-None-Match/If-Modified-Since 问服务器，没变 304 只回 header 不回 body。实战策略：html 入口文件设 no-cache 或短缓存，hash 命名的静态资源设超长强缓存——文件内容一变 hash 就变，URL 变了缓存自然失效。

## Q：跨域怎么解决？CORS 预检是什么？

协议、域名、端口任一不同就是跨域，是浏览器的安全策略。生产主用 CORS：服务端回 Access-Control-Allow-Origin 等头。关键两点：带 cookie 必须前后端都声明 credentials 且 origin 不能用 *；非简单请求（带自定义头、PUT/DELETE 等）浏览器先发 OPTIONS 预检探路，通过才发真请求——网关要放行 OPTIONS。开发环境用 devServer 代理同源化。WebSocket 不受同源策略限制。

## Q：HTTP 1.1、2、3 的区别？

1.1 问题：文本协议 + 一个连接同时只能跑一个请求，TCP 层队头阻塞，浏览器只能开 6 个并发硬扛。HTTP/2：二进制分帧 + 多路复用——同域名同连接上无数个流并行，header 用 HPACK 压缩；但 TCP 层丢包还是会拖住所有流。HTTP/3 把传输层换成 QUIC（UDP 上重建可靠+多路复用+合并 TLS 1.3 握手），丢包只影响对应的流，握手还快。

## Q：XSS 和 CSRF 的区别？各自怎么防？

XSS 是"偷执行权"，CSRF 是"借身份"。XSS：攻击者把恶意脚本注入页面执行——防御靠输出转义（按上下文）、CSP、白名单过滤（模型输出的 Markdown 渲染成 HTML 是高危面，用 xss/DOMPurify 白名单过滤）。CSRF：诱导用户浏览器带着目标站点 cookie 自动发请求——防御靠 SameSite cookie、token 放 header（CSRF 拿不到 header）、敏感操作二次校验。

> AI生成
