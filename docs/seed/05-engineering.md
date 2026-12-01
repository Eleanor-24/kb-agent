# 工程化与性能

## Q：什么是前端工程化？它包含哪些方面？
前端工程化是用工程化手段解决前端开发中的效率、质量和协作问题，本质是把软件工程方法引入前端领域。它包含：模块化（ES Module、CommonJS）、组件化（UI 与逻辑复用）、构建工具（Webpack、Vite、Rollup）、包管理（npm、pnpm）、代码规范（ESLint、Prettier）、自动化测试（单元、集成、E2E）、CI/CD 流水线、性能监控与优化、脚手架与目录规范。核心目标是提升开发效率、保证代码质量、降低维护成本，让团队协作标准化、可重复。

## Q：Webpack 的构建流程是怎样的？
Webpack 构建本质是一个基于依赖图的打包过程，分为初始化、编译、输出三大阶段。首先读取配置并创建 Compiler，调用 run 触发编译；然后从 entry 开始递归解析模块，通过 loader 将各类资源转成 JS 模块，使用 acorn 生成 AST 分析 import/require 建立依赖图；接着进行优化（tree shaking、代码分割、压缩）；最后根据 output 配置生成 chunk 并写入文件系统，同时触发各生命周期钩子（如 emit、done）。理解流程有助于编写插件和定位构建性能瓶颈。

## Q：Loader 和 Plugin 有什么区别？
Loader 是文件转换器，Plugin 是构建流程的扩展器，二者作用层次不同。Loader 运行在模块加载阶段，本质是一个函数，接收源文件内容返回转换后的内容，专注于“如何把 A 文件转成 B”，如 babel-loader、css-loader，配置在 module.rules 中，按从右到左、从下到上的顺序链式执行。Plugin 基于 Tapable 的事件钩子机制，能介入编译全生命周期，做更宏观的事，如生成 HTML、提取 CSS、压缩产物，通过 new 实例化并注册到 plugins 数组。简言之：Loader 处理文件，Plugin 处理流程。

## Q：Webpack 的热更新（HMR）原理是什么？
HMR 通过在不刷新页面的情况下替换、增删模块来保留应用状态，核心是“文件变更通知 + 增量更新 + 模块替换”。Webpack 开启 watch 监听文件变化，重新编译后生成包含新模块 hash 的 manifest 和更新 chunk；通过 WebSocket 将 hash 推送给浏览器；浏览器端的 HMR runtime 用 hash 请求更新清单，再用 JSONP 拉取变更模块；最后调用 module.hot.accept 回调，用新模块工厂替换旧模块并执行。若模块未处理 accept，则沿依赖链向上冒泡，最终回退到整页刷新。

## Q：Vite 为什么比 Webpack 快？
Vite 快在开发阶段“不打包”和利用浏览器原生 ESM，生产构建则用 Rollup。开发时 Vite 启动只做依赖预构建（用 esbuild 把 CommonJS 依赖转 ESM 并合并），源码以原生 ESM 按需请求，浏览器请求哪个模块才编译哪个，省去了全量打包时间，因此冷启动几乎瞬间完成。热更新粒度精确到单个模块，只让浏览器重新请求该模块。Webpack 则需先打包出 bundle 再启动 dev server。生产环境 Vite 用 Rollup 打包，esbuild 做压缩，兼顾产物质量与速度。

## Q：Tree Shaking 的原理是什么？为什么有时会失效？
Tree Shaking 基于 ES Module 静态结构在编译期消除未使用的导出代码。ESM 的 import/export 是静态声明，打包工具可构建模块依赖图，标记被引用的导出，摇掉未被引用的部分，这依赖工具对副作用的判断（sideEffects 字段）。失效常见原因：使用 CommonJS（动态、无法静态分析）、模块被标记有副作用、Babel 把 ESM 转成了 CommonJS、导出被对象动态访问、库未声明 sideEffects:false。实际项目中需配合 sideEffects 配置与保留 ESM 的构建目标。

## Q：如何做 Webpack 构建性能优化？
构建优化分“提速”和“减量”两条线。提速方面：缩小 resolve 范围（extensions、alias）、用 include/exclude 限制 loader 处理范围、开启 cache（filesystem cache）、使用 thread-loader 多线程、Dll 或 externals 预编译不变依赖、升级到 Webpack5 持久化缓存、开发环境用 esbuild/swc 替代 babel。减量方面：splitChunks 提取公共代码、tree shaking、压缩（terser、css-minimizer）、图片压缩、按需加载。同时用 speed-measure-webpack-plugin 和分析工具定位瓶颈，避免盲目优化。

## Q：代码分割（Code Splitting）有哪些方式？
代码分割是把 bundle 拆成多个按需加载的 chunk，减小首屏体积。主要方式：入口分割（多 entry 天然拆分）、动态 import（import() 返回 Promise，触发运行时加载）、SplitChunksPlugin（自动提取 node_modules 公共依赖和重复模块）、React.lazy/Suspense 或 Vue 异步组件封装动态 import。实际场景中，路由级懒加载是最常见手段，第三方库单独拆 vendor chunk 利于缓存，配合 prefetch/preload 预取关键资源。需注意过度分割会增加请求数，要权衡粒度。

## Q：npm、yarn、pnpm 的区别？pnpm 为什么快且省空间？
pnpm 通过内容寻址存储和硬链接实现高效、省空间的依赖管理，是三者中性能与磁盘利用率最优的。npm 早期扁平化安装、易产生重复和幽灵依赖；yarn 引入 lockfile 和并行安装提升速度。pnpm 把所有包按内容哈希存到全局 store，项目 node_modules 用硬链接指向 store，同一版本全局只存一份；并用符号链接构建严格的嵌套结构，只有声明过的依赖才能访问，避免幽灵依赖。安装时大量操作为链接，速度显著更快，且支持 monorepo。

## Q：什么是 Monorepo？它有什么优缺点？
Monorepo 是把多个相关项目放在同一仓库统一管理的策略，便于共享代码和统一工程配置。优点：代码复用方便（共享组件、工具库）、依赖版本统一、跨包修改可一次性提交与联调、统一 CI 和规范、原子化提交便于追溯。缺点：仓库体积大、构建和 CI 成本高、权限粒度粗、工具链要求高。常用方案有 pnpm workspace、Turborepo、Nx、Lerna。实际中配合增量构建和远程缓存来缓解性能问题，适合强关联的多包团队。

## Q：ESLint 和 Prettier 的区别？如何配合使用？
ESLint 负责代码质量和潜在错误的静态检查，Prettier 负责代码格式化，二者职责不同应配合使用。ESLint 能发现未使用变量、错误用法、规范约束等逻辑与风格问题，可扩展插件；Prettier 只管排版（缩进、引号、换行），不做语义判断。配合方式：用 eslint-config-prettier 关闭 ESLint 中与格式冲突的规则，让 Prettier 专管格式、ESLint 专管质量；通过 lint-staged 在提交前对暂存文件分别执行，配合 husky 做 pre-commit 拦截，保证入库代码统一。

## Q：Git Hooks 在前端工程中有什么作用？husky 和 lint-staged 如何配合？
Git Hooks 用于在提交、推送等关键节点自动执行脚本，把质量关卡前移到本地。husky 简化了 Git Hooks 的配置，可在 pre-commit、commit-msg、pre-push 阶段挂载命令。lint-staged 只对暂存区文件运行检查，避免全量扫描拖慢提交。典型配合：pre-commit 执行 lint-staged 对改动文件跑 ESLint、Prettier；commit-msg 用 commitlint 校验提交信息符合 Conventional Commits；pre-push 跑单元测试。这样能在代码进入仓库前拦截格式、规范和明显错误，提升团队协作质量。

## Q：什么是 CI/CD？前端如何落地？
CI/CD 是持续集成与持续交付/部署，通过自动化流水线保证代码快速、可靠地交付。CI 指频繁合并代码并自动构建、测试、检查；CD 指自动发布到测试或生产环境。前端落地通常基于 GitHub Actions、GitLab CI、Jenkins：提交触发后依次执行安装依赖、Lint、单元测试、构建、产物上传，再按分支策略部署到不同环境（如 PR 部署预览环境、main 部署生产）。配合缓存依赖、并行任务、制品留存提升效率，并加入构建失败通知与回滚机制保证稳定性。

## Q：前端性能优化的核心指标有哪些？
核心指标围绕加载、交互和视觉稳定性，常用 Core Web Vitals 衡量。LCP（最大内容绘制）反映加载性能，目标 2.5s 内；FID（首次输入延迟）或其替代 INP（交互到下一次绘制）反映交互响应，INP 目标 200ms 内；CLS（累积布局偏移）反映视觉稳定性，目标 0.1 内。辅助指标有 FCP、TTFB、TTI、TBT。实际优化时以真实用户监控（RUM）数据为准，结合 Lighthouse 实验室数据定位问题，针对不同指标采取资源优化、减少主线程阻塞、预留尺寸等策略。

## Q：首屏加载优化有哪些手段？
首屏优化核心是“减少关键路径资源体积和请求数，尽快呈现内容”。手段包括：路由懒加载与代码分割减小首包；对关键 CSS 内联、非关键 CSS 异步加载；图片用合适格式（WebP/AVIF）、懒加载、预设置尺寸；使用 CDN、HTTP 缓存与资源预加载（preload/prefetch）；SSR 或预渲染直出 HTML 提升 FCP/LCP；字体用 font-display 和子集化；开启 gzip/brotli 压缩；减少第三方脚本阻塞。配合性能预算和监控持续验证效果。

## Q：懒加载和预加载的区别？分别怎么实现？
懒加载是“延迟到需要时才加载”，预加载是“提前加载将来要用的资源”，二者目标相反但常配合使用。懒加载用于图片、路由、非首屏组件，减小初始负载：图片用 loading="lazy" 或 IntersectionObserver，组件用动态 import 配合路由懒加载。预加载用于提升后续体验：preload 提前加载当前页关键资源（字体、首屏图），prefetch 在空闲时预取下一跳资源，preconnect/dns-prefetch 提前建连。实际中首屏关键资源 preload、下一路由 prefetch、非首屏 lazy，形成分层加载策略。

## Q：浏览器缓存机制是怎样的？强缓存和协商缓存有什么区别？
浏览器缓存分强缓存和协商缓存，前者不发请求直接用本地副本，后者需向服务器验证。强缓存由 Cache-Control（max-age、immutable）和 Expires 控制，命中时状态码 200 from cache，不发请求，优先级 Cache-Control 高于 Expires。协商缓存由 Last-Modified/If-Modified-Since 和 ETag/If-None-Match 控制，命中返回 304 且不传 body，ETag 精度更高优先于 Last-Modified。实际策略：HTML 用 no-cache 走协商保证更新，带 hash 的静态资源用长 max-age+immutable 强缓存。

## Q：如何设计前端静态资源的缓存策略？
核心是“内容哈希 + 分级缓存”，让不变的资源长期缓存、变化的入口及时更新。构建产物文件名带 contenthash，JS/CSS/图片设置 Cache-Control: max-age=31536000, immutable，实现一年强缓存；HTML 入口设置 no-cache 或较短 max-age，每次走协商获取最新引用。这样发版后哈希变化自动拉新资源，未变资源命中本地缓存。配合 CDN 边缘缓存、Service Worker 做离线缓存，并注意灰度发布时 HTML 与资源的版本一致性，避免引用错乱。

## Q：CDN 的原理是什么？它如何加速前端资源加载？
CDN 通过在全球部署边缘节点，把内容缓存到离用户最近的服务器，就近响应以降低延迟。用户请求资源时经 DNS 调度（GSLB）解析到最优边缘节点，节点有缓存则直接返回，无缓存则回源站拉取并缓存。它缩短了网络传输距离、减少了源站压力、提升了并发能力。前端实践中：静态资源走 CDN 并配长缓存，利用多域名突破浏览器并发限制，结合预热和刷新保证发版一致性，配合 HTTP/2、brotli 进一步提速。注意缓存刷新策略和回源成本。

## Q：什么是防抖和节流？各自适用什么场景？
防抖和节流都是限制高频函数执行的手段，区别在于触发时机。防抖（debounce）在事件停止触发后延迟执行，若期间再次触发则重新计时，适合搜索框输入联想、窗口 resize 结束后计算、表单校验。节流（throttle）保证单位时间内最多执行一次，适合滚动监听、鼠标移动、按钮防连点等需要持续响应的场景。实现上防抖用定时器重置，节流用时间戳或定时器控制频率。选择取决于业务：需要“最终结果”用防抖，需要“稳定频率”用节流。

## Q：什么是重排（Reflow）和重绘（Repaint）？如何减少？
重排是元素几何属性变化导致浏览器重新计算布局，重绘是外观变化但不影响布局的重新绘制，重排必然引起重绘，代价更高。触发重排的操作包括修改宽高、位置、字体、增删 DOM、读取 offsetTop 等布局属性。减少手段：批量修改样式用 class 切换而非逐条改 style；用 DocumentFragment 或离线 DOM 批量插入；读写分离避免强制同步布局；用 transform、opacity 做动画并开启 GPU 合成层；使用 will-change 提前提示；绝对定位让元素脱离文档流减少影响范围。

## Q：如何理解浏览器的渲染流程？
浏览器渲染大致经过解析、布局、绘制、合成四个阶段。HTML 解析成 DOM，CSS 解析成 CSSOM，二者合成渲染树（Render Tree）；然后布局（Layout/Reflow）计算每个节点的几何位置；接着绘制（Paint）生成绘制指令，栅格化后得到图层位图；最后由合成器（Compositor）合并图层输出到屏幕。JS 执行会阻塞解析，CSS 会阻塞渲染。理解流程有助于优化：减少关键资源、避免布局抖动、利用合成层做动画，从而降低主线程负担、提升渲染性能。

## Q：什么是关键渲染路径（CRP）？如何优化？
关键渲染路径是浏览器从收到 HTML 到首次渲染像素所经历的必经步骤，优化它可显著提升首屏速度。路径为：解析 HTML 构建 DOM → 加载并解析 CSS 构建 CSSOM → 合并成渲染树 → 布局 → 绘制。CSS 是阻塞渲染的资源，同步 JS 阻塞解析。优化手段：减少关键资源数量和体积（内联关键 CSS、异步加载非关键 CSS）、延迟或异步 JS（defer/async）、压缩资源、利用 preload 提前加载关键资源、减少首屏 DOM 深度。目标是尽快完成首次绘制（FCP）。

## Q：defer 和 async 有什么区别？
defer 和 async 都让脚本异步下载、不阻塞 HTML 解析，但执行时机不同。普通 script 会阻塞解析并立即执行。async 脚本下载完成后立即执行，执行时仍会阻塞解析，多个 async 脚本执行顺序不确定，适合独立无依赖的脚本（如统计）。defer 脚本在文档解析完成后、DOMContentLoaded 之前按出现顺序依次执行，适合有依赖关系、需操作 DOM 的脚本。选择原则：有顺序依赖用 defer，完全独立用 async，需尽早执行且不依赖 DOM 可用 async。

## Q：什么是 CRP 中的阻塞资源？CSS 和 JS 分别如何影响渲染？
CSS 和 JS 都是潜在阻塞资源，但机制不同：CSS 阻塞渲染，同步 JS 阻塞解析。浏览器需等 CSSOM 构建完成才能生成渲染树，因此外链 CSS 会阻塞首次渲染；同时 JS 执行可能读取样式，所以 CSS 也会阻塞其后 JS 执行。同步 script 会暂停 HTML 解析去下载执行，阻塞 DOM 构建。优化：关键 CSS 内联、非关键 CSS 用 media 或异步加载、JS 用 defer/async 或放到底部、避免在首屏引入大体积脚本，从而缩短关键渲染路径。

## Q：图片性能优化有哪些方法？
图片优化围绕“更小体积、更合适格式、按需加载”。格式上优先 WebP/AVIF，照片用 JPEG、图标用 SVG、动图考虑视频或 WebP；通过压缩工具和 CDN 自动转码降质。加载上用懒加载（loading=lazy/IntersectionObserver）、响应式图片（srcset/sizes 按屏幕选图）、预设宽高避免 CLS、首屏关键图 preload。还可使用图片 CDN 做裁剪缩放、占位模糊图（LQIP）提升感知性能、雪碧图或图标字体减少请求。需在清晰度与体积间权衡，结合监控验证 LCP 改善。

## Q：什么是骨架屏？它解决了什么问题？
骨架屏是在内容加载完成前展示页面结构轮廓的占位方案，用于提升感知性能和减少布局跳动。它用灰块模拟标题、图片、列表的位置，让用户感觉页面“正在快速呈现”，相比白屏或 loading 转圈体验更好，也能稳定布局避免 CLS。实现方式有：手写静态骨架、用组件库骨架组件、构建时自动生成（如 skeleton 插件）、结合 SSR 直出骨架。适用于内容多、加载慢的列表页和详情页。需注意骨架与真实内容结构一致，加载完成后平滑切换，避免闪烁。

## Q：Service Worker 的原理是什么？能做什么优化？
Service Worker 是运行在浏览器后台的独立线程脚本，充当网络代理，可拦截请求、管理缓存，是实现 PWA 离线和性能优化的核心。它独立于页面、无法直接访问 DOM，通过 postMessage 通信，生命周期包括 install、activate、fetch 等事件，只能在 HTTPS 或 localhost 下运行。优化用途：缓存静态资源实现离线访问和秒开、配合缓存策略（Cache First、Network First）加速二次访问、后台同步、推送通知。需注意版本更新与缓存清理，避免用户拿到过期资源。

## Q：PWA 有哪些能力？如何提升性能与体验？
PWA 通过 Web 技术提供接近原生应用的体验，核心是 Service Worker、Web App Manifest 和 HTTPS。能力包括：离线可用（SW 缓存资源）、可安装到桌面（Manifest 配置图标与启动方式）、推送通知、后台同步、全屏体验。性能上通过预缓存关键资源实现二次访问秒开、配合缓存优先策略减少网络依赖、用 App Shell 模型快速渲染骨架。落地需处理缓存更新策略、版本管理、降级兼容。适合对离线与安装有需求的场景，如内容型、工具型应用。

## Q：什么是 SSR？它解决了什么问题，又带来哪些挑战？
SSR 是服务端渲染，在服务器上把页面渲染成 HTML 字符串返回，浏览器拿到即可显示内容，随后再 hydration 激活交互。它解决首屏白屏和 SEO 问题：用户更快看到内容（提升 FCP/LCP），爬虫能抓取完整 HTML。挑战包括：服务端需处理请求与状态、增加服务器负载和运维成本、hydration 可能带来不一致和额外 JS 开销、TTFB 受服务端渲染速度影响、需处理 Node 端兼容问题。常见方案有 Next.js、Nuxt，配合流式渲染和缓存缓解压力。

## Q：SSG、SSR、CSR 有什么区别？如何选型？
三者区别在于 HTML 生成时机和位置。CSR 在浏览器用 JS 渲染，首屏慢、SEO 弱，但部署简单、适合强交互后台应用。SSR 在每次请求时服务端渲染，首屏快、SEO 好，但服务器压力大、适合内容动态且需实时性的页面。SSG 在构建时预生成静态 HTML，速度最快、可 CDN 分发，适合内容相对固定的博客、文档、营销页。选型看内容更新频率、SEO 需求、交互复杂度和运维成本，也可混合使用（如 ISR 增量静态再生成）兼顾性能与实时性。

## Q：什么是 Hydration？它可能带来哪些性能问题？
Hydration 是 SSR/SSG 返回静态 HTML 后，浏览器加载 JS 并“激活”页面、绑定事件使 DOM 可交互的过程。问题在于：HTML 虽已显示，但 JS 未加载执行前页面不可交互，形成“可看不可点”的窗口；hydration 需遍历 DOM 并与虚拟 DOM 比对，主线程开销大，可能阻塞交互（影响 INP/TBT）；服务端与客户端渲染结果不一致会导致报错或重渲染。优化方向有：部分/渐进式 hydration、岛屿架构（Astro）、React Server Components、减少首屏 JS、用事件委托降低绑定成本。

## Q：什么是虚拟列表？它解决了什么问题？
虚拟列表是只渲染可视区域内的列表项、随滚动动态复用 DOM 的技术，用于解决超长列表的渲染性能问题。当列表有成千上万条时，全量渲染会产生大量 DOM 节点，导致内存占用高、滚动卡顿、首屏慢。虚拟列表通过计算可视区高度和每项高度，只渲染视口内及缓冲区的少量节点，用占位撑起总高度，滚动时更新渲染区间。实现需处理不定高、滚动定位、缓冲区。常见库有 react-window、vue-virtual-scroller，适合表格、聊天记录、长列表场景。

## Q：如何优化长任务（Long Task）对性能的影响？
长任务指占用主线程超过 50ms 的任务，会阻塞渲染和交互，影响 INP 和响应性。优化思路是“拆分、延后、移出主线程”。拆分：把大循环切成小块，用 setTimeout、requestIdleCallback 或 scheduler 分片执行，让出主线程。延后：非关键计算延迟到空闲时做。移出：用 Web Worker 处理大数据计算、解析，避免占用 UI 线程。还可减少不必要的同步布局、降低 DOM 操作量、用时间切片（React 并发特性）。通过 Performance 面板定位长任务来源，针对性优化。

## Q：Web Worker 的使用场景和限制是什么？
Web Worker 在独立线程运行脚本，用于把耗时计算移出主线程，避免阻塞 UI 渲染和交互。适用场景：大数据处理与排序、复杂计算、图像/视频处理、大文件解析、加密、频繁的 JSON 处理。限制：不能直接访问 DOM 和 window，需通过 postMessage 通信，数据默认结构化克隆（有拷贝开销，可用 Transferable 转移 ArrayBuffer 所有权）；有独立作用域和加载限制，无法跨域直接加载脚本（可用 importScripts 或 module worker）。合理使用能显著提升流畅度。

## Q：requestAnimationFrame 和 setTimeout 做动画有什么区别？
requestAnimationFrame（rAF）是浏览器专为动画设计的 API，在每次重绘前回调，与刷新率同步，页面隐藏时自动暂停，更流畅省电；setTimeout 是定时器，时间不精确、与渲染不同步，易掉帧且后台仍执行。rAF 回调时机在样式计算和布局之前，适合做视觉更新；setTimeout 适合延迟逻辑而非动画。做动画应优先用 rAF 或 CSS 动画/过渡（可走合成线程），配合 transform/opacity 避免重排。rAF 还可用于节流滚动处理和分帧任务。

## Q：CSS 动画和 JS 动画如何选择？哪些属性动画性能更好？
优先用 CSS 动画处理简单状态过渡，复杂交互和动态控制用 JS（rAF/动画库），关键是尽量只动画 transform 和 opacity。CSS 动画由浏览器优化，部分属性可走合成线程不占主线程，声明式、易维护；JS 动画灵活、可精确控制、能响应运行时逻辑，但占主线程。性能上，transform（位移、缩放、旋转）和 opacity 可触发 GPU 合成，避免重排重绘；而 width、height、top、left 会引发重排，代价高。可用 will-change 提示但勿滥用，避免图层过多。

## Q：什么是 GPU 加速？如何触发，有什么副作用？
GPU 加速是把某些渲染工作交给 GPU 合成层处理，减轻主线程负担、提升动画流畅度。触发方式包括使用 transform、opacity 动画，设置 will-change、translateZ(0)、filter 等会创建独立合成层。副作用：每个合成层占用显存，层过多会导致内存上涨、合成开销增大，甚至在某些设备上反而卡顿；还会影响文本渲染清晰度。因此应只在动画元素上按需提升，动画结束后移除提示，避免滥用 will-change 造成资源浪费。

## Q：如何做前端性能监控？
前端性能监控分实验室数据和真实用户监控（RUM）。RUM 通过 Performance API、PerformanceObserver 采集真实用户的 FCP、LCP、CLS、INP、TTFB 等指标，结合 navigator.sendBeacon 上报，按设备、地区、版本维度聚合分析。还可监控资源加载耗时、JS 错误、白屏时间、接口耗时。实验室数据用 Lighthouse、WebPageTest 在受控环境评估。落地需采样上报、避免影响性能、建立告警和看板，形成“监控—定位—优化—验证”闭环，用数据驱动优化。

## Q：LCP 如何优化？常见瓶颈有哪些？
LCP 优化目标是让最大内容元素尽快渲染，需从资源加载和渲染两方面入手。常见瓶颈：首屏大图或视频加载慢、CSS/JS 阻塞渲染、TTFB 高、资源发现晚、客户端渲染导致内容出现晚。优化手段：压缩并预加载 LCP 图片（preload、fetchpriority=high）、用 CDN 和合适格式、内联关键 CSS、减少阻塞脚本、提升服务端响应（缓存、SSR）、避免懒加载首屏主图、用 srcset 适配。通过 PerformanceObserver 定位具体 LCP 元素再针对性处理。

## Q：CLS 是什么？如何避免布局偏移？
CLS 衡量页面加载过程中视觉元素的意外偏移程度，偏移越大体验越差。常见原因：图片/视频未设尺寸、动态插入内容（广告、弹窗）、字体加载导致文字重排（FOIT/FOUT）、异步加载的组件挤压布局。避免手段：为媒体元素预设宽高或 aspect-ratio、为动态内容预留占位空间、字体用 font-display 和预加载减少切换、避免在已有内容上方插入 DOM、动画优先用 transform 而非改变布局属性。目标 CLS 小于 0.1，需在真实设备上监控验证。

## Q：INP 是什么？如何优化交互响应？
INP（Interaction to Next Paint）衡量用户交互到下一次绘制的时间，反映页面整体响应性，已取代 FID 成为 Core Web Vitals 指标。它取页面生命周期内多数交互的较差值，受长任务、主线程繁忙、渲染慢影响。优化：拆分长任务、减少主线程 JS 执行、用 Web Worker 卸下重计算、避免不必要的同步布局和大 DOM 更新、事件处理用防抖节流、优先响应用户输入（用 scheduler 让出主线程）、减少第三方脚本。目标是 200ms 内，通过 PerformanceObserver 采集定位慢交互。

## Q：什么是性能预算（Performance Budget）？如何落地？
性能预算是对影响性能的指标设定上限，用于在开发中约束资源体积和加载指标，防止性能劣化。常见形式：资源体积预算（首包 JS < 200KB、图片总量上限）、指标预算（LCP < 2.5s、评分阈值）、请求数量预算。落地方式：在构建流程中集成 bundlesize、webpack 性能提示（performance.maxAssetSize）、Lighthouse CI 在 PR 中校验，超标则阻断合并；结合监控看板持续跟踪。关键是预算要基于真实数据和业务可接受度设定，并随迭代调整。

## Q：如何分析并定位前端性能问题？
定位性能问题要分“采集—分析—验证”三步，工具与指标结合。先用 Lighthouse 做整体评分和机会项，用 Chrome Performance 面板录制，看主线程长任务、帧率、布局与绘制耗时；用 Network 面板分析资源加载瀑布、阻塞资源、TTFB；用 Coverage 找未使用代码；用 PerformanceObserver 和 RUM 采集真实用户指标。定位到具体瓶颈（如某张大图、某段长任务、某阻塞脚本）后针对性优化，再用同样工具复测对比，确保改善有效且无回退。

## Q：什么是内存泄漏？前端常见的内存泄漏场景有哪些？
内存泄漏指不再使用的对象仍被引用、无法被垃圾回收，导致内存持续增长、页面变卡甚至崩溃。常见场景：未解绑的事件监听（window、document 上的 scroll/resize）、未清除的定时器（setInterval）、未取消的订阅和回调、闭包意外持有大对象、脱离 DOM 的节点仍被 JS 引用、全局变量累积、未销毁的第三方实例（地图、图表）、Promise 或请求未处理。排查用 Chrome Memory 面板做堆快照对比、Performance Monitor 观察内存趋势。预防靠规范解绑和生命周期管理。

## Q：如何优化第三方脚本对性能的影响？
第三方脚本（统计、广告、客服、SDK）常阻塞主线程、拖慢加载且难以控制，优化核心是“异步、延迟、隔离、监控”。加载上用 async/defer、动态注入、延迟到首屏后再加载；对非关键脚本用 requestIdleCallback 或交互后加载。隔离上可用 iframe 或 Web Worker 降低对主线程影响。治理上定期审计第三方脚本体积和耗时，移除冗余、用轻量替代、设置加载超时降级。配合 CSP 和资源监控防止失控，确保第三方不拖累 LCP 和 INP。

## Q：什么是资源预加载提示？preload、prefetch、preconnect、dns-prefetch 有何区别？
这些是 Resource Hints，用于提前处理资源以缩短关键路径。preload 以高优先级提前加载当前页即将用到的关键资源（字体、首屏图、关键脚本），需指定 as 类型。prefetch 在空闲时低优先级预取将来可能用到的资源（下一路由），供后续导航使用。preconnect 提前与目标源建立 TCP+TLS 连接，减少跨域请求握手开销。dns-prefetch 仅提前做 DNS 解析，成本最低。合理组合能显著改善加载，但滥用 preload 会抢占带宽、反而拖慢关键资源。

## Q：如何减小 JS 包体积？
减小包体积要从“少打包、晚加载、压缩、替换”多角度入手。少打包：tree shaking 去除未用代码、按需引入组件库（如按需加载 antd）、避免整包引入 lodash 改用 lodash-es 或单函数。晚加载：路由懒加载、动态 import 拆包、非关键功能延迟加载。压缩：terser/esbuild 压缩、gzip/brotli、去除 console 和注释。替换：用轻量库替代重型依赖、用原生 API 替代工具库、检查重复依赖（用分析工具）。配合体积监控和性能预算持续控制。

## Q：如何做前端代码规范和提交规范？
代码规范靠工具链约束，提交规范靠约定加校验，二者共同保证团队协作质量。代码层用 ESLint 检查质量、Prettier 统一格式、Stylelint 管样式、TypeScript 提供类型约束，配合编辑器插件实时提示，用 husky+lint-staged 在提交前自动修复。提交层采用 Conventional Commits（feat、fix、docs 等），用 commitlint 校验格式，便于自动生成 changelog 和语义化版本。再配合 CI 全量检查兜底，形成“编辑器—提交—CI”三层防线。

## Q：什么是 Source Map？如何配置才安全高效？
Source Map 是记录压缩/编译后代码与源码映射关系的文件，用于线上调试和错误定位。开发环境用 cheap-module-eval-source-map 之类兼顾速度与准确；生产环境需权衡安全与调试：可用 hidden-source-map 生成但不引用，把 map 上传到错误监控平台（如 Sentry），避免公开暴露源码；或用 nosources-source-map 不包含源码内容。不要把完整 map 直接部署到公网。配合错误监控上报可精准还原堆栈，提升线上问题排查效率。

## Q：前端错误监控如何实现？
前端错误监控通过捕获各类异常并上报，帮助定位线上问题。捕获方式：window.onerror 或 window.addEventListener('error') 捕获 JS 运行时错误和资源加载错误；unhandledrejection 捕获未处理的 Promise 异常；框架层用 Vue.config.errorHandler、React ErrorBoundary；接口错误通过拦截器捕获。上报用 sendBeacon 避免阻塞，带上堆栈、用户环境、版本、路由等信息，配合 Source Map 还原。需做采样、去重、限流，避免上报本身影响性能或造成风暴。

## Q：如何保证前端项目的可维护性？
可维护性来自清晰的架构、统一的规范和可靠的测试，本质是降低理解与修改成本。措施包括：合理的目录与模块划分、组件化和分层设计、TypeScript 类型约束、统一的代码规范与提交规范、完善的文档和注释、可复用的工具与组件库、单元与集成测试覆盖关键逻辑、CI 自动化检查、依赖版本管理。同时控制技术债、定期重构、保持依赖更新。核心是让新人能快速上手、改动影响面可控、问题能被测试和监控及时发现。

## Q：什么是微前端？它解决了什么问题，有哪些方案？
微前端是把大型前端应用拆成多个可独立开发、部署、运行的小应用，再组合成一个整体的架构。它解决巨石应用难维护、多团队协作冲突、技术栈老旧难升级、独立发布等问题。核心能力包括应用加载与沙箱隔离（JS/CSS 隔离）、路由分发、应用间通信、公共依赖共享。主流方案：基于 single-spa 的 qiankun、micro-app，基于 iframe 的隔离方案，基于 Module Federation 的模块共享，以及 Web Components。挑战在于样式隔离、通信复杂度、性能和调试成本，需按团队规模权衡是否引入。

## Q：Module Federation 的原理是什么？适合什么场景？
Module Federation 是 Webpack5 提供的模块共享机制，让多个独立构建的应用在运行时互相加载对方的模块，实现真正的微前端式共享。核心概念有 Host（消费方）、Remote（提供方）、shared（共享依赖避免重复加载）。运行时通过远程入口加载 remoteEntry，按约定获取暴露的模块，共享依赖通过版本协商复用同一实例。适合多团队独立部署又需复用组件/工具、微前端集成、大型应用拆分。需注意版本一致性、共享依赖的 singleton 配置、加载失败降级和运行时依赖管理。

## Q：如何做前端灰度发布和回滚？
灰度发布是让新版本先对部分用户生效、验证无误后逐步放量，回滚是出问题时快速恢复。前端落地方式：按用户 ID/地域/比例分流到不同版本资源，通过网关或配置中心下发版本标识，HTML 入口动态引用对应版本；静态资源带 hash 保证新旧共存；用 feature flag 控制功能开关，无需发版即可关闭。回滚依靠保留历史版本资源、快速切换入口指向，配合 CDN 刷新和监控告警。关键是版本可追溯、开关可即时生效、监控能及时发现异常。

## Q：前端如何做单元测试和 E2E 测试？工具如何选择？
单元测试验证函数和组件的独立逻辑，E2E 测试模拟真实用户走完整流程，二者互补构成测试金字塔。单元测试常用 Jest/Vitest 配合 Testing Library，关注纯函数、工具、组件渲染与交互，追求快速、隔离、高覆盖关键逻辑。E2E 用 Cypress/Playwright 在真实浏览器跑登录、下单等核心链路，保证集成正确性，但慢且脆弱，应只覆盖关键路径。实践中单元测试为主、E2E 覆盖主干，接入 CI 自动执行，配合覆盖率阈值和失败阻断，平衡投入与收益。

## Q：什么是 SSR 中的流式渲染和岛屿架构？
流式渲染和岛屿架构都是为降低 SSR 首屏成本和 JS 开销的现代方案。流式渲染让服务端分块输出 HTML，浏览器边接收边渲染，配合 Suspense 让慢数据区域后到，缩短首字节到首屏时间。岛屿架构（如 Astro）把页面大部分静态 HTML 直接输出、不 hydration，只对需要交互的“岛屿”组件加载 JS 并激活，大幅减少客户端 JS。二者结合能兼顾首屏速度和交互，适合内容型站点。挑战在于流式下的状态管理和岛屿间通信复杂度。

## Q：如何优化移动端 H5 的性能？
移动端 H5 受设备性能、网络和内存限制，优化要更激进。网络层：减少请求、用 CDN、开启压缩、首屏资源内联或预加载、图片用 WebP 并按屏适配。渲染层：减少 DOM 数量和层级、避免长列表全量渲染（虚拟列表）、用 transform/opacity 动画、避免频繁重排、控制合成层