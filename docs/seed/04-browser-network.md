# 浏览器与网络

## Q：从输入 URL 到页面展示，中间发生了什么？
核心结论：整个过程可分为 URL 解析、DNS 查询、TCP/TLS 连接、HTTP 请求响应、浏览器解析渲染五大阶段。首先浏览器解析 URL 并检查缓存（强缓存、协商缓存），未命中则进行 DNS 查询把域名转成 IP，接着建立 TCP 三次握手（HTTPS 还需 TLS 握手），然后发送 HTTP 请求，服务器返回响应后浏览器解析 HTML 构建 DOM，遇到 CSS/JS 资源继续请求，最终构建渲染树并布局绘制。实际面试常追问各阶段的优化点，如 DNS 预解析、连接复用、资源预加载，以及渲染阻塞的原因。

## Q：DNS 解析的过程是怎样的？如何优化？
核心结论：DNS 解析按浏览器缓存、系统缓存、hosts 文件、本地 DNS 服务器、根域名服务器、顶级域、权威域名服务器的顺序逐级查询。本地 DNS 服务器通常采用递归查询，而它向根、顶级域查询时用迭代方式。优化手段包括：使用 dns-prefetch 预解析、减少域名数量以复用连接、配置合理的 TTL 平衡缓存与切换、使用 HTTPDNS 绕过运营商 LocalDNS 劫持并提升调度精度。实际场景中移动端 DNS 劫持和解析延迟是常见问题，HTTPDNS 是主流解法。

## Q：TCP 三次握手和四次挥手的过程？为什么需要三次？
核心结论：三次握手是 SYN、SYN+ACK、ACK，目的是同步双方序列号并确认双方收发能力正常，防止历史重复连接请求造成资源浪费。四次挥手是 FIN、ACK、FIN、ACK，因为 TCP 是全双工，一方关闭发送方向后另一方可能还有数据要发，所以需要半关闭状态。握手三次而非两次是为了避免失效的连接请求突然到达服务端导致错误建立连接；挥手四次是因为双方关闭方向独立。常追问 TIME_WAIT 的作用：保证最后一个 ACK 到达、让旧报文在网络中消散，通常等待 2MSL。

## Q：HTTP 和 HTTPS 的区别？TLS 握手过程？
核心结论：HTTPS 是 HTTP 加上 TLS 加密层，提供机密性、完整性和身份认证。TLS 握手大致为：客户端发送 ClientHello（支持的版本、加密套件、随机数），服务端回 ServerHello 和证书，客户端验证证书链并用公钥加密预主密钥（或走 ECDHE 密钥交换），双方根据随机数和预主密钥生成会话密钥，之后用对称加密通信。TLS1.3 简化为 1-RTT 甚至 0-RTT。HTTPS 相比 HTTP 增加了握手延迟和 CPU 开销，但可通过会话复用、TLS1.3、OCSP Stapling 优化。

## Q：HTTP/1.0、HTTP/1.1、HTTP/2、HTTP/3 的主要区别？
核心结论：HTTP/1.0 默认短连接，HTTP/1.1 引入持久连接、管道化（实际少用）、分块传输和更多缓存头；HTTP/2 引入二进制分帧、多路复用、头部压缩 HPACK、服务端推送，解决了应用层队头阻塞但仍有 TCP 层队头阻塞；HTTP/3 基于 QUIC（UDP）彻底解决 TCP 队头阻塞，支持 0-RTT 建连和连接迁移。实际面试常问 HTTP/2 多路复用为何仍需域名分片的历史原因，以及 HTTP/3 在弱网移动场景的优势。

## Q：HTTP 缓存机制有哪些？强缓存和协商缓存的区别？
核心结论：强缓存由 Cache-Control（max-age、no-cache、no-store）和 Expires 控制，命中时直接用本地副本不发请求；协商缓存由 Last-Modified/If-Modified-Since 和 ETag/If-None-Match 控制，需向服务器验证，返回 304 表示可用。优先级上 Cache-Control 高于 Expires，ETag 高于 Last-Modified。实际场景中 HTML 常用 no-cache 配合 ETag 保证更新，静态资源用长 max-age 加内容哈希文件名。常追问 no-cache 与 no-store 区别、强缓存过期后是否一定走协商。

## Q：强缓存和协商缓存的完整请求流程是怎样的？
核心结论：浏览器先查强缓存，未过期直接用（from disk/memory cache），过期或未命中则带协商缓存头请求服务器，服务器返回 304 则用本地副本，返回 200 则用新响应并更新缓存。memory cache 生命周期短、随页面关闭释放，disk cache 持久化。实际中用户刷新（F5）会跳过强缓存走协商，强制刷新（Ctrl+F5）则跳过所有缓存。面试常问为何有时改了文件用户仍看到旧版本，答案通常是 HTML 被强缓存或文件名未变导致缓存未失效。

## Q：常见 HTTP 状态码有哪些？301 和 302 的区别？
核心结论：2xx 成功（200、201、204、206），3xx 重定向（301 永久、302 临时、304 未修改、307/308 保留方法的重定向），4xx 客户端错误（400、401、403、404、405、429），5xx 服务端错误（500、502、503、504）。301 表示资源永久迁移，浏览器和搜索引擎会缓存并更新索引；302 是临时跳转，每次仍访问原地址。实际中 301 缓存可能导致难回滚，需谨慎使用；307/308 相比 302/301 保证请求方法和 body 不变，适合 POST 重定向。

## Q：跨域是什么？有哪些解决方案？
核心结论：跨域是浏览器同源策略的限制，协议、域名、端口任一不同即为跨域，限制的是读取响应而非发送请求。解决方案包括：CORS（服务端设置 Access-Control-Allow-Origin 等头，复杂请求先发 OPTIONS 预检）、JSONP（仅 GET，利用 script 标签）、代理服务器（开发用 devServer proxy，生产用 Nginx 反向代理）、postMessage（窗口间通信）、WebSocket（不受同源策略限制）。实际中 CORS 需注意带 cookie 时不能通配 Origin 且要设置 credentials，预检结果可缓存。

## Q：CORS 的简单请求和预检请求如何区分？
核心结论：简单请求需同时满足方法是 GET/POST/HEAD，且头部仅限安全列表（Accept、Content-Type 限三值等），Content-Type 只能是 text/plain、multipart/form-data、application/x-www-form-urlencoded。不满足则触发预检，浏览器先发 OPTIONS 询问服务端是否允许，通过后才发真实请求。预检可用 Access-Control-Max-Age 缓存减少次数。实际中自定义头（如 Authorization、X-Token）或 application/json 都会触发预检，增加一次 RTT，可用同域代理或简化请求头优化。

## Q：Cookie、localStorage、sessionStorage、IndexedDB 的区别？
核心结论：Cookie 容量约 4KB，每次请求自动携带，可设 HttpOnly、Secure、SameSite 防 XSS 和 CSRF；localStorage 约 5MB 持久存储，不随请求发送，同源共享；sessionStorage 约 5MB，仅当前标签页会话有效；IndexedDB 容量大（可达数百 MB），支持事务和索引，适合存大量结构化数据。实际中登录态常用 HttpOnly Cookie 存 token 防 XSS 窃取，配合 SameSite 防 CSRF；localStorage 存非敏感偏好设置。常追问 localStorage 跨标签页同步可用 storage 事件。

## Q：Cookie 的 SameSite 属性有什么作用？
核心结论：SameSite 控制跨站请求是否携带 Cookie，用于防御 CSRF。取值有 Strict（完全禁止跨站携带）、Lax（默认值，顶级导航的 GET 请求可携带，POST、iframe、AJAX 不带）、None（允许跨站，但必须同时设 Secure）。实际中 Lax 能防御大部分 CSRF 又不影响从外链跳转进来的登录态；嵌入第三方 iframe 或跨站 POST 需 None+Secure。Chrome 默认 Lax 后不少老系统跨站 POST 掉登录态，是常见排查点。常追问与 CSRF Token 的关系，二者互补。

## Q：XSS 是什么？如何防御？
核心结论：XSS 是攻击者向页面注入恶意脚本，分为存储型（恶意内容存库，如评论）、反射型（URL 参数回显）、DOM 型（前端 JS 不安全地操作 DOM）。防御核心是输出编码：HTML 内容用 HTML 实体编码，属性、URL、JS 上下文分别用对应编码；输入侧做校验和白名单；使用 CSP 限制脚本来源；敏感 Cookie 设 HttpOnly 防窃取。实际中富文本需用成熟 sanitizer 库过滤，避免用 innerHTML 直接拼接用户内容，前端框架默认转义但 v-html、dangerouslySetInnerHTML 是风险点。

## Q：CSRF 是什么？如何防御？
核心结论：CSRF 是攻击者诱导已登录用户在不知情下向目标站点发起请求，利用浏览器自动携带 Cookie 的特性。防御手段：SameSite Cookie、CSRF Token（服务端下发，请求时校验，且不放在 Cookie 中）、校验 Origin/Referer、关键操作二次验证（验证码、密码）。实际中纯前端无法完全防御，必须服务端配合；Token 要随机且与用户会话绑定。常追问为何 Token 放自定义头能防御——因为跨域请求无法读取 Token 也无法自定义头（受 CORS 限制）。

## Q：浏览器渲染流程是怎样的？什么是重排和重绘？
核心结论：渲染流程为解析 HTML 构建 DOM、解析 CSS 构建 CSSOM、合成渲染树、布局（计算几何位置）、绘制（生成像素）、合成（分层合成上屏）。重排（reflow）是元素几何属性变化导致重新计算布局，代价高；重绘（repaint）是外观变化（颜色、背景）不影响布局，代价较低；合成（composite）仅 transform、opacity 变化可跳过布局绘制，由 GPU 处理，最廉价。实际优化中动画优先用 transform 和 opacity，避免频繁读写 offsetHeight 等触发强制同步布局。

## Q：哪些操作会触发重排？如何减少重排重绘？
核心结论：改变宽高、位置、字体、display、增删 DOM、读取 offsetTop/scrollTop 等布局属性都会触发重排。减少手段：批量修改样式（用 class 或 cssText 一次改）、DOM 离线操作（display:none 后改再显示、DocumentFragment）、避免布局抖动（先读后写，或用 requestAnimationFrame 分离读写）、用 transform 替代 top/left 做动画、will-change 或 translateZ 提升为合成层。实际中频繁读取布局属性再写入会造成强制同步布局，是性能排查常见问题。

## Q：浏览器事件循环中宏任务和微任务的区别？
核心结论：事件循环每轮先执行一个宏任务，然后清空所有微任务队列，再进行渲染（可能），如此循环。宏任务包括 script 整体、setTimeout、setInterval、I/O、UI 事件；微任务包括 Promise.then、MutationObserver、queueMicrotask。微任务在当前宏任务结束后立即全部执行，因此 Promise 回调总早于 setTimeout。实际中微任务递归会饿死渲染，需注意；Vue 的 nextTick 用微任务实现批量更新。常追问 Node 与浏览器事件循环差异（Node 有阶段划分）。

## Q：requestAnimationFrame 和 setTimeout 做动画有什么区别？
核心结论：requestAnimationFrame（rAF）由浏览器按屏幕刷新率调度（通常 60Hz，即约 16.7ms 一次），在渲染前执行，页面隐藏时自动暂停，与渲染同步避免丢帧和撕裂；setTimeout 时间不精确，受事件循环和主线程阻塞影响，且后台标签页会被节流。实际动画应优先用 rAF，配合 transform 实现流畅效果；需要兼容低版本或非渲染逻辑才用定时器。常追问 rAF 回调中修改样式会在同一帧渲染，避免额外布局。

## Q：浏览器的进程和线程模型是怎样的？
核心结论：现代浏览器采用多进程架构，主要包括浏览器主进程（负责 UI、网络调度、进程管理）、渲染进程（每个标签页一个，含主线程、合成线程、光栅线程等）、GPU 进程、网络进程、插件进程。渲染进程内主线程负责 JS 执行和 DOM 解析，与渲染共用，所以长任务会阻塞渲染。实际中多进程提升稳定性和安全性（沙箱隔离），但也带来内存开销；站点隔离（Site Isolation）进一步按站点分进程防 Spectre 类攻击。常追问为何 JS 是单线程——避免多线程操作 DOM 的同步复杂性。

## Q：什么是浏览器的同源策略？它限制了什么？
核心结论：同源策略要求协议、域名、端口完全一致，是浏览器最核心的安全机制。它限制：AJAX/fetch 读取跨域响应、跨域访问 DOM（iframe）、读取跨域 Cookie/localStorage/IndexedDB。但不限制：script、img、link 等标签加载资源（所以 JSONP 可行）、表单提交、页面跳转。实际中同源策略防止恶意站点读取其他站点数据；放宽手段有 CORS、document.domain（已废弃）、postMessage。常追问同源策略与 CORS 的关系：CORS 是服务端授权下的受控放宽。

## Q：跨标签页通信有哪些方式？
核心结论：常用方式包括 localStorage 的 storage 事件（同源标签页间，值变化时其他页触发）、BroadcastChannel（同源专用广播，API 简洁推荐）、SharedWorker（共享 worker 做消息中转）、Service Worker 配合 postMessage、window.postMessage（可跨源，需校验 origin）、以及 WebSocket 经服务端转发。实际中登录态同步、多标签页防重复提交常用 BroadcastChannel 或 storage 事件。常追问 storage 事件触发条件：同一源、其他标签页、值确实改变，本页不触发。

## Q：Service Worker 是什么？有哪些应用场景？
核心结论：Service Worker 是运行在浏览器后台的独立线程脚本，可拦截网络请求、操作缓存，是实现 PWA 离线能力的核心。它基于事件驱动，生命周期包括注册、安装（install 预缓存）、激活（activate 清理旧缓存）、空闲时被终止。应用场景：离线缓存与资源预取、请求拦截做缓存策略（Cache First、Network First）、后台同步、推送通知。实际中需注意它只能运行在 HTTPS/localhost，且更新机制需处理 skipWaiting 和 clients.claim。常追问与 Web Worker 区别：SW 拦请求、可离线，Worker 只做计算。

## Q：Web Worker 的作用和限制？
核心结论：Web Worker 让 JS 在后台线程运行，避免 CPU 密集计算阻塞主线程导致页面卡顿。限制：不能直接操作 DOM、不能用 window 对象（有 self、postMessage、importScripts）、与主线程通过消息传递通信（数据默认结构化克隆，大数据可用 Transferable 零拷贝）。实际场景：大文件解析、复杂计算、图像处理、加密解密。常追问 SharedWorker（多标签共享）和 Service Worker（网络代理）的区别，以及消息传递的序列化开销如何用 Transferable（如 ArrayBuffer）优化。

## Q：什么是浏览器的垃圾回收机制？
核心结论：主流浏览器用标记清除为主，V8 分代回收：新生代用 Scavenge（复制算法，分 From/To 空间），对象存活多次后晋升老生代；老生代用标记清除加标记整理，减少碎片。引用计数因无法处理循环引用已不用于主流程。实际中内存泄漏常见原因：意外的全局变量、未清理的定时器和事件监听、闭包持有大对象、脱离 DOM 的引用、未取消的订阅。可用 Chrome DevTools 的 Memory 面板、Performance 录制排查。常追问如何避免闭包泄漏——及时置 null 或缩小作用域。

## Q：内存泄漏的常见场景和排查方法？
核心结论：常见泄漏包括：全局变量意外创建、未清除的 setInterval/setTimeout、未移除的 addEventListener、闭包长期持有大对象、Detached DOM（DOM 已移除但 JS 仍引用）、未取消的 Promise 或订阅、Map/Set 强引用缓存无淘汰。排查用 Chrome DevTools：Performance 录制看内存曲线是否持续上升，Memory 面板做堆快照（Heap Snapshot）对比两次找增长对象，或用 Allocation instrumentation 跟踪分配。实际中 SPA 路由切换是泄漏高发区，需在组件卸载时清理副作用。

## Q：什么是跨域隔离和 COOP/COEP？
核心结论：COOP（Cross-Origin-Opener-Policy）和 COEP（Cross-Origin-Embedder-Policy）用于实现跨域隔离，从而启用 SharedArrayBuffer、高精度计时器等敏感能力。COOP 隔离顶层窗口的 opener 关系，COEP 要求页面加载的所有跨域资源都显式声明 CORP 或 CORS。二者同时设置后页面进入 crossOriginIsolated 状态。实际背景是 Spectre 漏洞后浏览器限制高精度计时器，需要跨域隔离才放开。常追问与 CORP（Cross-Origin-Resource-Policy）的关系：CORP 是资源方声明可被谁嵌入。

## Q：浏览器如何做资源优先级调度？
核心结论：浏览器根据资源类型、位置和提示分配优先级（Highest/High/Medium/Low/Lowest）。HTML、CSS、字体、首屏关键脚本优先级高，图片默认低，async/defer 脚本较低。可通过 preload 提前加载当前页关键资源、prefetch 预取未来可能用到的资源、preconnect/dns-prefetch 提前建连和解析、fetchpriority 属性显式调优先级（如首屏大图设 high、非首屏设 low）。实际中滥用 preload 会挤占带宽反而拖慢关键资源，需配合 DevTools 的 Network 优先级列排查。

## Q：defer 和 async 脚本的区别？
核心结论：普通 script 会阻塞 HTML 解析并立即执行；async 脚本异步下载，下载完立即执行，执行时仍阻塞解析，执行顺序不确定，适合独立无依赖的脚本（如统计）；defer 脚本异步下载，在 HTML 解析完成后、DOMContentLoaded 之前按顺序执行，适合有依赖且需操作 DOM 的脚本。实际中业务代码多用 defer 或 module（默认 defer 行为），第三方统计用 async。常追问 DOMContentLoaded 与 load 的区别：前者在 DOM 解析完且 defer 脚本执行后触发，后者等所有资源（图片等）加载完。

## Q：DOMContentLoaded 和 load 事件的区别？
核心结论：DOMContentLoaded 在 HTML 文档被完全解析、DOM 树构建完成且 defer 脚本执行后触发，不等待图片、样式、iframe 等子资源；load 在页面所有资源（图片、脚本、样式、iframe）全部加载完成后触发。实际中需要尽早操作 DOM 用 DOMContentLoaded，需要等图片尺寸就绪（如计算布局）用 load。常追问 readyState 的 interactive 和 complete 对应关系，以及 async 脚本不阻塞 DOMContentLoaded 但可能在其后执行。

## Q：什么是 CRP（关键渲染路径）？如何优化首屏？
核心结论：关键渲染路径指浏览器从收到 HTML 到首次渲染出像素所经历的关键步骤，优化目标是减少阻塞渲染的资源数量和往返。优化手段：内联首屏关键 CSS、异步加载非关键 CSS（media 或 preload）、JS 用 defer/async 避免阻塞解析、减少关键资源体积和请求数、预连接关键域名、服务端渲染或流式渲染尽早输出首屏 HTML、图片用懒加载和合适尺寸。实际中首屏指标看 FCP、LCP，LCP 元素（大图或大块文本）需重点优化加载时机。

## Q：Core Web Vitals 包含哪些指标？如何优化？
核心结论：核心指标为 LCP（最大内容绘制，衡量加载，目标 2.5s 内）、INP（交互到下次绘制，衡量响应性，替代 FID，目标 200ms 内）、CLS（累积布局偏移，衡量视觉稳定性，目标 0.1 内）。优化 LCP：优化首屏大图（压缩、preload、CDN）、减少阻塞资源、服务端响应快；优化 INP：拆分长任务、减少主线程阻塞、用 rAF 或 scheduler 让出主线程；优化 CLS：图片和广告位预留尺寸、字体用 font-display 避免闪烁、避免动态插入内容顶下布局。实际用 web-vitals 库或 Lighthouse 采集。

## Q：如何减少首屏白屏时间？
核心结论：白屏本质是浏览器拿到 HTML 到首次渲染之间的空窗，缩短它需从网络和渲染两端入手。网络侧：CDN 加速、开启 HTTP/2/3、服务端渲染或流式输出、预连接和 DNS 预解析、减少首屏请求链。渲染侧：内联关键 CSS 消除 CSS 请求阻塞、避免同步脚本阻塞解析、骨架屏提升感知性能。实际中 SPA 常见问题是 JS bundle 过大导致白屏，可用路由懒加载、代码分割、预渲染改善。常追问 SSR 与 CSR 白屏差异及 hydration 成本。

## Q：前端如何做性能监控？
核心结论：性能监控分真实用户监控（RUM）和实验室监控（Lighthouse、WebPageTest）。RUM 通过 Performance API 采集：navigation timing 拿各阶段耗时，PerformanceObserver 监听 paint（FCP）、largest-contentful-paint（LCP）、layout-shift（CLS）、event（INP）、resource（资源加载）。数据上报用 sendBeacon 避免影响卸载。实际中需采样上报、区分页面和机型维度，结合 sourcemap 定位慢资源。常追问如何监控 JS 错误：window.onerror、unhandledrejection、资源错误用捕获阶段的 error 事件。

## Q：sendBeacon 有什么用？为什么上报要用它？
核心结论：sendBeacon 用于在页面卸载时可靠地异步发送少量数据，浏览器保证在后台发送而不阻塞页面关闭。传统用同步 XHR 会阻塞卸载、用 fetch 或图片可能因页面销毁而中断。sendBeacon 把请求交给浏览器，即使页面关闭也会尽力发送，适合埋点、性能数据、日志上报。限制：只能 POST、数据量有限、无法读取响应、不能自定义部分头。实际中超过大小限制会返回 false，需降级用 fetch keepalive。常追问 fetch 的 keepalive 选项是同类能力。

## Q：什么是 CDN？它如何加速访问？
核心结论：CDN 是内容分发网络，通过在全球部署边缘节点，让用户就近获取资源，降低延迟和源站压力。原理是 DNS 调度或 Anycast 把用户解析到最近或最优节点，节点缓存静态资源，未命中时回源拉取并缓存。加速点：缩短物理距离和 RTT、减少源站带宽、抗突发流量、部分提供压缩和协议优化。实际中静态资源（JS、CSS、图片、视频）走 CDN，动态接口可用动态加速（路由优化）。常追问缓存刷新与预热、回源策略、如何避免发布后用户拿到旧资源（文件名哈希）。

## Q：HTTP 请求头中常见的字段有哪些？
核心结论：常见请求头包括 Host（目标主机）、User-Agent（客户端标识）、Accept/Accept-Encoding/Accept-Language（内容协商）、Content-Type（请求体类型）、Content-Length、Cookie、Referer（来源页）、Origin（跨域来源）、Authorization（认证）、Cache-Control/If-None-Match/If-Modified-Since（缓存协商）、Connection（连接管理）。实际中排查跨域看 Origin 和预检头，排查缓存看 Cache-Control 和 ETag，排查身份看 Cookie 和 Authorization。常追问 Referer 与 Origin 区别：Origin 不带路径且跨域请求必带，Referer 可带路径但可被策略限制。

## Q：HTTP 响应头中常见的字段有哪些？
核心结论：常见响应头包括 Content-Type（响应体类型和编码）、Content-Length/Transfer-Encoding（长度或分块）、Cache-Control/Expires/ETag/Last-Modified（缓存）、Set-Cookie（下发 Cookie，含 HttpOnly、Secure、SameSite）、Location（重定向目标）、Access-Control-Allow-*（CORS）、Content-Encoding（压缩方式）、Content-Security-Policy（安全策略）、Strict-Transport-Security（HSTS 强制 HTTPS）、Vary（缓存键维度）。实际中排查乱码看 Content-Type 的 charset，排查缓存看 Cache-Control，排查跨域看 Access-Control 系列。

## Q：TCP 和 UDP 的区别？分别适用什么场景？
核心结论：TCP 面向连接、可靠、有序、有流量控制和拥塞控制，但开销大、有队头阻塞；UDP 无连接、不可靠、不保证顺序，但轻量、延迟低、支持广播和多播。TCP 适合文件传输、HTTP/1.1、数据库等要求可靠的场景；UDP 适合实时音视频、游戏、DNS 查询、QUIC（HTTP/3 底层）。实际中弱网下 TCP 队头阻塞影响明显，QUIC 在 UDP 上自建可靠传输和拥塞控制以改善。常追问 TCP 粘包问题及其解决（定长、分隔符、长度字段）。

## Q：TCP 的拥塞控制和流量控制是什么？
核心结论：流量控制是接收方通过滑动窗口告知发送方可接收的数据量，防止发送过快压垮接收方缓冲；拥塞控制是发送方根据网络状况调整发送速率，防止压垮网络。拥塞控制包括慢启动（指数增长）、拥塞避免（线性增长）、快重传和快恢复。实际中丢包会被判定为拥塞而降速，这在无线网络误码场景下会误判，是 TCP 在移动网络性能不佳的原因之一。常追问与 HTTP/2 多路复用的关系：多流共享一个 TCP 连接，一个丢包会阻塞所有流。

## Q：WebSocket 和 HTTP 长轮询、SSE 的区别？
核心结论：WebSocket 是全双工、基于 TCP 的长连接，握手用 HTTP Upgrade 后转为独立协议，适合双向实时通信（聊天、协同编辑、游戏）；SSE（Server-Sent Events）是服务器单向推送、基于 HTTP 的文本流，自动重连，适合行情、通知等只需服务端推送的场景；长轮询是客户端请求后服务端挂起直到有数据或超时再返回，兼容性好但开销大。实际选型：只需下行用 SSE 更简单且走 HTTP 易过代理，双向高频用 WebSocket。常追问 WebSocket 心跳和断线重连。

## Q：WebSocket 如何保持连接和断线重连？
核心结论：WebSocket 长时间空闲可能被代理或服务端断开，需客户端定时发心跳（ping/pong 或业务心跳）保活并检测连接状态。断线重连用 onclose/onerror 触发重连，配合指数退避避免风暴，重连成功后需重新鉴权和恢复订阅状态。实际中还要处理网络切换、页面隐藏时的节流、消息去重和顺序。常追问如何判断连接假死：定时发心跳并设超时，超时未收到 pong 则主动关闭重连。服务端也应设心跳超时清理死连接。

## Q：HTTPS 握手过程中证书校验做了什么？
核心结论：客户端收到服务端证书后，会验证证书链是否由受信任根 CA 签发、域名是否匹配、是否在有效期内、是否被吊销（CRL/OCSP），并用 CA 公钥逐级验证签名，最终确认服务端持有对应私钥（通过握手签名验证）。任一失败浏览器会告警。实际中自签证书需手动信任，中间证书缺失会导致部分客户端校验失败。常追问如何防抓包：HTTPS 加密内容，但可通过信任自定义根证书做中间人（如 Charles），所以移动端要做证书绑定（SSL Pinning）。

## Q：什么是 HSTS？有什么作用？
核心结论：HSTS（HTTP Strict Transport Security）通过响应头 Strict-Transport-Security 告知浏览器在一段时间内对该域名只用 HTTPS 访问，自动把 http 跳转和内部链接升级为 https，并阻止用户忽略证书错误。作用是防御 SSL 剥离攻击（首次 http 请求被劫持降级）。可加 includeSubDomains 覆盖子域、preload 加入浏览器内置列表实现首次即 HTTPS。实际中启用 preload 需谨慎，因为难以快速撤销。常追问首次访问仍可能被劫持，preload 解决该问题。

## Q：浏览器如何存储和发送 Cookie？如何设置跨域 Cookie？
核心结论：Cookie 由服务端 Set-Cookie 下发，浏览器按域名、路径、过期时间存储，之后同源请求自动在 Cookie 头携带。属性包括 Domain（作用域）、Path、Expires/Max-Age、HttpOnly、Secure、SameSite。跨域携带 Cookie 需：服务端 Set-Cookie 设 SameSite=None; Secure，CORS 响应设 Access-Control-Allow-Credentials: true 且 Allow-Origin 不能为通配符，前端 fetch 设 credentials: 'include'。实际中三方 Cookie 正被浏览器逐步限制，跨站追踪受影响，需迁移到分区存储或第一方方案。

## Q：什么是浏览器沙箱？它如何保证安全？
核心结论：浏览器沙箱是把渲染进程置于受限环境中，限制其对文件系统、网络、系统调用的访问，即使渲染进程被攻破也难以影响系统。实现上依赖操作系统机制（如 Linux 的 seccomp、Windows 的 Job Object、macOS 的 sandbox），渲染进程只能通过 IPC 请求浏览器主进程执行特权操作。配合站点隔离（不同站点不同进程）防御 Spectre 等侧信道攻击。实际中插件、GPU 进程也各有沙箱。常追问同源策略与沙箱的区别：前者是页面间逻辑隔离，后者是进程级系统隔离。

## Q：什么是 CSP？如何配置？
核心结论：CSP（内容安全策略）通过响应头或 meta 声明允许加载的资源来源，防御 XSS 和数据注入。常用指令：default-src 兜底、script-src 限制脚本（可加 nonce 或 hash）、style-src、img-src、connect-src（限制 fetch/WebSocket）、frame-ancestors（防点击劫持）、report-uri/report-to 上报违规。实际中推荐用 nonce 或 hash 配合严格策略，避免 unsafe-inline；上线先用 report-only 观察再强制。常追问 CSP 能否完全防 XSS：能大幅缓解，但存在配置不当绕过和 DOM 型 XSS 盲区，需配合输出编码。

## Q：点击劫持是什么？如何防御？
核心结论：点击劫持是把目标页面用 iframe 嵌入攻击者页面并透明覆盖，诱导用户点击实际点到了目标页面的按钮（如转账、关注）。防御手段：响应头 X-Frame-Options（DENY/SAMEORIGIN）或 CSP 的 frame-ancestors（更灵活，支持多源）；前端用 JS 检测 window.top !== window.self 后破坏页面（frame busting，可被绕过，仅辅助）；对敏感操作二次确认。实际中 frame-ancestors 是推荐方案，X-Frame-Options 为兼容旧浏览器保留。常追问与 CSRF 区别：点击劫持利用真实用户点击，CSRF 伪造请求。

## Q：浏览器如何解析 HTML？遇到 script 标签会怎样？
核心结论：HTML 解析是增量式的，浏览器用分词和树构建算法边下载边解析生成 DOM，遇到 CSS 会并行下载但阻塞渲染和脚本执行（脚本可能依赖样式）。遇到普通 script 会暂停解析、下载并执行脚本后再继续；async 脚本不阻塞解析，下载完可能中断解析执行；defer 脚本延迟到解析完成后按序执行。实际中脚本放底部或用 defer/async 避免阻塞首屏；动态插入的 script 默认 async。常追问为何 CSS 阻塞脚本：脚本可能读取样式相关布局，需保证 CSSOM 就绪。

## Q：什么是 DOM 和 CSSOM？渲染树如何构建？
核心结论：DOM 是 HTML 解析后的树形对象模型，CSSOM 是 CSS 解析后的样式规则树，二者结合生成渲染树（只含可见节点，不含 display:none、head 等）。渲染树每个节点携带计算后的样式，随后进行布局计算几何位置、绘制生成绘制指令、分层合成上屏。实际中 CSS 选择器从右往左匹配影响性能，深层嵌套选择器开销大；DOM 和 CSSOM 都需完整才能渲染，所以关键 CSS 要内联、非关键异步。常追问 display:none 与 visibility:hidden 区别：前者不在渲染树、不占位，后者在渲染树但不绘制。

## Q：什么是合成层？will-change 有什么坑？
核心结论：合成层是浏览器为某些元素单独提升的图层，由 GPU 合成，变换和透明度动画可跳过布局绘制直接合成，性能好。触发提升的方式包括 transform 3D、will-change、video/canvas、position:fixed 等。will-change 提前告知浏览器将要变化的属性以优化，但滥用会导致图层过多、内存暴涨、合成开销增大反而变慢。实际中应只在动画前临时加 will-change，动画结束移除，避免给大量元素或非动画元素设置。常追问如何用 DevTools 的 Layers 面板查看合成层。

## Q：前端路由的 hash 模式和 history 模式有什么区别？
核心结论：hash 模式用 URL 的 # 后部分，改变不触发页面刷新、不发送到服务端，兼容性好，监听 hashchange；history 模式用 pushState/replaceState 改变路径，URL 更美观且可被服务端处理，但刷新或直接访问需服务端配置把所有路径回退到 index.html，否则 404，且监听 popstate。实际中 history 模式需 Nginx try_files 配置，SEO 更友好；hash 模式无需服务端配合。常追问 pushState 不触发 popstate，只有前进后退才触发。

## Q：什么是预检请求的缓存？如何减少 OPTIONS 请求？
核心结论：预检请求结果可通过 Access-Control-Max-Age 响应头缓存，在有效期内同一请求不再发 OPTIONS。减少 OPTIONS 的手段：设置合理的 Max-Age（Chrome 上限约 2 小时）、把跨域请求改为简单请求（避免自定义头和 application/json）、用同域代理（开发 devServer、生产 Nginx 反代）彻底消除跨域、把接口收敛到同域网关。实际中频繁 OPTIONS 会增加 RTT 影响性能，尤其移动弱网。常追问 Max-Age 各浏览器上限不一致，需实测。

## Q：浏览器打开多个标签页，如何避免重复请求和状态不同步？
核心结论：重复请求可用 BroadcastChannel 或 SharedWorker 让一个标签页发起请求、结果广播给其他页；也可用 localStorage 加锁（带过期时间）选主。状态同步用 BroadcastChannel 广播状态变更，或用 storage 事件监听 localStorage 变化，配合版本号或时间戳解决冲突。实际中登录态过期、退出登录需多页同步，常用 BroadcastChannel 通知其他页跳登录；token 刷新用单例避免并发刷新。常追问 storage 事件不触发于本页，需本页自行更新。

## Q：什么是长连接和连接复用？Keep-Alive 如何工作？
核心结论：HTTP/1.1 默认开启持久连接（Connection: keep-alive），一个 TCP 连接可串行发送多个请求，减少握手开销；HTTP/2 在同一连接上多路复用并发流。连接复用的关键是服务端和中间代理都支持并设置合理超时，浏览器对同域并发连接数有限制（HTTP/1.1 约 6 个）。实际中连接池、合理的 keepalive_timeout 能显著降低延迟；域名分片在 HTTP/1.1 时代用于突破并发限制，HTTP/2 下反而有害。常追问队头阻塞：HTTP/1.1 管道化因 HOL 问题基本不用，HTTP/2 解决应用层 HOL 但仍有 TCP 层。

## Q：浏览器地址栏输入后，哪些情况会走缓存而不发请求？
核心结论：强缓存未过期、Service Worker 拦截并命中缓存、以及部分浏览器对前进后退使用往返缓存（bfcache）时不会发网络请求。强缓存由 Cache-Control/Expires 决定，命中显示 from memory cache 或 from disk cache；Service Worker 可自定义任意缓存策略；bfcache 把整个页面快照保存在内存，前进后退瞬间恢复且保留 JS 状态。实际中 bfcache 会导致 pageshow 的 persisted 为 true，需处理页面恢复时的数据刷新。常追问如何禁用缓存调试：DevTools 勾选 Disable cache 或强制刷新。

## Q：移动端 300ms 点击延迟是什么？如何解决？
核心结论：早期移动浏览器为判断双击缩放，点击后等待约 300ms 才触发 click，导致交互迟滞。解决方案：设置 viewport 的