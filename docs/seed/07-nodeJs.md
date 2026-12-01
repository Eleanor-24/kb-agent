# NodeJs

## Q：Node.js 是什么？它和浏览器里的 JavaScript 有什么区别？
Node.js 是基于 Chrome V8 引擎构建的 JavaScript 运行时环境，让 JS 能脱离浏览器在服务端执行。核心区别在于：浏览器 JS 受限于同源策略、有 DOM/BOM API、通过事件循环处理用户交互；Node.js 没有 DOM，但提供 fs、net、http、process 等系统级 API，能直接操作文件、网络和进程。两者共享 ECMAScript 语法和 V8 引擎，但宿主环境提供的全局对象不同（浏览器是 window，Node 是 global）。实际场景中，前端开发者用同一门语言写全栈，但要注意 Buffer、process.nextTick、模块系统（CommonJS/ESM）这些 Node 特有概念。

## Q：Node.js 为什么适合 I/O 密集型应用而不适合 CPU 密集型？
结论：Node 采用单线程事件循环 + 非阻塞 I/O，I/O 操作交给 libuv 线程池，主线程不被阻塞，因此高并发 I/O 场景吞吐量极佳。但 CPU 密集型任务（如大文件压缩、图像处理、复杂计算）会占满唯一的主线程，导致事件循环无法推进，所有请求排队等待。原理是 JS 执行在主线程，只有 I/O 回调通过事件循环调度。实际场景中，CPU 密集任务应拆到 worker_threads、child_process，或用集群模式多进程分摊，否则一个耗时计算就会拖垮整个服务的响应。

## Q：说说 Node.js 的事件循环（Event Loop）各阶段？
结论：Node 事件循环分为 timers、pending callbacks、idle/prepare、poll、check、close callbacks 六个阶段，每轮之间执行微任务。timers 处理 setTimeout/setInterval 到期回调；poll 阶段获取新 I/O 事件并执行回调，是停留最久的阶段；check 阶段执行 setImmediate；close 处理 socket 关闭回调。微任务（Promise.then、queueMicrotask）在每个阶段回调切换时清空，而 process.nextTick 优先级高于 Promise，在当前操作完成后立即执行。实际场景中，理解阶段顺序能解释 setTimeout 与 setImmediate 的执行顺序差异，以及为什么 nextTick 递归会导致饥饿。

## Q：process.nextTick 和 setImmediate 有什么区别？
结论：process.nextTick 在当前操作结束后、事件循环进入下一阶段前立即执行，属于微任务级别且优先级最高；setImmediate 在 check 阶段执行，属于事件循环的一个阶段。nextTick 队列会在每个阶段之间被清空，递归调用 nextTick 会饿死 I/O；setImmediate 则让出控制权，允许 I/O 推进。实际场景中，在 I/O 回调里 setImmediate 总是先于 setTimeout(fn,0) 执行，而在主模块顶层两者顺序不确定（取决于进程启动耗时）。需要尽快执行但不想阻塞 I/O 时用 setImmediate，需要同步后立即执行用 nextTick。

## Q：Node.js 的模块系统 CommonJS 是如何工作的？
结论：CommonJS 通过 require 同步加载模块，模块首次加载后执行并缓存到 require.cache，后续 require 直接返回缓存导出对象。每个模块被包裹在函数中，拥有 module、exports、require、__filename、__dirname 五个参数，exports 是 module.exports 的引用。加载过程是：解析路径→检查缓存→创建 module 对象→包裹执行→返回 module.exports。实际场景中要注意循环依赖：A 依赖 B、B 依赖 A 时，B 拿到的是 A 未执行完的部分导出（可能是空对象），因此导出应尽量放在模块末尾或使用函数延迟引用。

## Q：CommonJS 和 ES Module 在 Node 中有什么区别？
结论：CommonJS 是运行时同步加载、导出值拷贝、支持动态 require；ESM 是编译时静态分析、导出是活绑定（引用）、必须顶层 import 且异步加载。Node 中 .mjs 或 package.json 的 type:module 启用 ESM，ESM 里没有 require、__dirname，需用 import.meta.url 转换。CJS 可以 require ESM（Node 22+ 支持但返回命名空间），ESM 不能直接 import CJS 的具名导出（需 default 兼容）。实际场景中，ESM 支持 tree-shaking 和顶层 await，新项目倾向 ESM，但大量老库仍是 CJS，混用时要留意互操作限制。

## Q：require 的模块查找顺序是怎样的？
结论：require 按「核心模块 → 缓存 → 路径分析」顺序查找，非核心模块依次尝试文件、目录、node_modules 向上递归。具体是：先看是否核心模块（如 fs），再查缓存；相对路径按 .js、.json、.node 扩展名补全，目录则读 package.json 的 main 字段或 index 文件；裸模块名从当前目录的 node_modules 逐级向上查找直到根目录。实际场景中，这解释了为什么依赖要装在项目根 node_modules、为什么软链接（npm link）有时解析到错误版本，以及为什么重复依赖会导致包体积膨胀。

## Q：Node.js 中的 Buffer 是什么？和字符串有什么区别？
结论：Buffer 是 Node 用来处理二进制数据的固定长度字节数组，底层是 V8 堆外的 ArrayBuffer，适合网络传输和文件读写。字符串是 UTF-16 编码的文本，Buffer 是原始字节，两者通过 encoding（utf8、base64、hex 等）互转。Buffer.from 创建、buf.toString 解码，长度以字节计而非字符数，中文一个字符占 3 字节。实际场景中，处理 TCP 粘包、图片上传、加密摘要都必须用 Buffer；注意 Buffer.alloc 会清零而 Buffer.allocUnsafe 不清零（更快但可能泄露旧内存），生产环境敏感数据要用 alloc。

## Q：什么是 Stream（流）？有哪几种类型？
结论：Stream 是 Node 处理流式数据的抽象接口，把大数据分块处理而非一次性读入内存，适合大文件、网络传输。四种类型：Readable（可读，如 fs.createReadStream）、Writable（可写，如 fs.createWriteStream）、Duplex（双工，如 TCP socket）、Transform（转换，如 zlib 压缩）。流基于事件（data、end、error、finish）和背压机制工作，pipe 自动处理背压。实际场景中，拷贝大文件用流比 readFile 省内存；Transform 可做加解密、压缩管道；务必监听 error 事件，否则错误会静默丢失。

## Q：Stream 的背压（backpressure）机制是什么？
结论：背压是当消费端处理速度跟不上生产端时，通过 write 返回 false 和 drain 事件通知生产端暂停写入的流控机制。原理是 Writable 有 highWaterMark 缓冲区，write 返回 false 表示缓冲已满，生产者应停止写入并监听 drain 事件恢复。pipe 内部自动处理背压，手动写流则需自己判断。实际场景中，不处理背压会导致内存暴涨甚至 OOM，比如快速读大文件写入慢速网络时；用 pipeline 而非 pipe 能更好地传播错误和清理资源。

## Q：Node.js 如何处理错误？回调、Promise、async/await 各有什么注意点？
结论：Node 错误处理分同步抛错、回调的 error-first、Promise 的 reject、async/await 的 try/catch，以及全局兜底。回调风格约定第一个参数是 error，必须检查；Promise 未 catch 会产生 unhandledRejection；async 函数里 await 的 rejection 需 try/catch 捕获。全局有 uncaughtException 和 unhandledRejection 事件，但 uncaughtException 后进程状态不可信，应记录日志后优雅退出。实际场景中，Express 异步路由的错误不会自动进 error 中间件，需 next(err) 或包装器；生产环境应配合进程管理器重启并做告警。

## Q：什么是中间件？以 Express 为例说明其原理？
结论：中间件是 Express 中按顺序执行的函数链，每个函数接收 req、res、next，通过调用 next 把控制权交给下一个，形成洋葱式或线性管道。原理是 Express 内部维护一个函数数组，next 递归调用下一个中间件，错误中间件（四个参数）捕获 next(err) 传递的错误。中间件可修改 req/res、结束响应或传递。实际场景中，日志、鉴权、body 解析、CORS 都是中间件；顺序很重要（body-parser 要在路由前）；Koa 的中间件是 async 的洋葱模型，await next 前后都能执行代码，适合做耗时统计。

## Q：Express 和 Koa 有什么区别？
结论：Express 基于回调、内置路由和大量中间件、生态成熟；Koa 更轻量，基于 async/await 的洋葱模型，不内置路由和中间件，需自行组合。Koa 的 ctx 封装了 req/res，错误处理更优雅（try/catch 即可），中间件通过 await next 实现真正的后置逻辑；Express 中间件是回调风格，异步错误需手动 next(err)。实际场景中，老项目和重生态选 Express，追求现代异步体验和可控性选 Koa；两者性能差异不大，瓶颈通常在业务和数据库而非框架本身。

## Q：Node.js 是单线程的吗？如何利用多核 CPU？
结论：Node 的 JS 执行是单线程的，但底层 libuv 有线程池处理 I/O，且可通过多进程/多线程利用多核。方案有：cluster 模块 fork 多个 worker 进程共享端口做负载均衡；child_process 起子进程跑 CPU 密集任务；worker_threads 在进程内开线程共享内存（适合计算）。实际场景中，Web 服务用 cluster 或 PM2 的 cluster 模式按 CPU 核数起进程；计算密集型用 worker_threads 避免进程间通信开销；注意多进程间不共享内存，状态要放 Redis 等外部存储。

## Q：cluster 模块的工作原理是什么？
结论：cluster 通过主进程 fork 多个 worker 进程，主进程监听端口后把连接分发给 worker，实现多核利用和负载均衡。原理是主进程调用 listen 后，worker 通过 IPC 获取服务器句柄共享同一端口，Node 默认用轮询（round-robin，非 Windows）分发连接。worker 崩溃不影响主进程，可自动重启。实际场景中，PM2 的 cluster 模式就是封装了 cluster；注意多 worker 间 session、内存缓存不共享，需外部存储；主进程应只做管理，避免承担业务逻辑导致单点瓶颈。

## Q：worker_threads 和 child_process 有什么区别？
结论：worker_threads 在同一进程内开线程，共享内存（SharedArrayBuffer）、通信开销小，适合 CPU 密集计算；child_process 起独立进程，内存隔离、更重、通信走 IPC/管道，适合跑外部程序或需要隔离的任务。worker 崩溃可能影响进程（可监听 error），子进程崩溃完全隔离。实际场景中，图像处理、加解密用 worker_threads 传 ArrayBuffer 零拷贝；调用 ffmpeg、python 脚本用 child_process；worker 不适合大量短任务（线程创建有成本），可用线程池复用。

## Q：Node.js 的内存管理和垃圾回收是怎样的？
结论：Node 用 V8 的分代垃圾回收，内存分新生代（Scavenge，小且频繁）和老生代（Mark-Sweep/Mark-Compact），默认堆上限约 1.4G（64 位老生代）。对象先在新生代分配，存活两轮晋升老生代；大对象直接进老生代。可通过 --max-old-space-size 调整。实际场景中，内存泄漏常见于全局缓存无上限、闭包持有大对象、事件监听未移除、定时器未清理；用 process.memoryUsage、heapdump、Chrome DevTools 排查；Buffer 在堆外，不计入 V8 堆但占 RSS。

## Q：如何排查 Node.js 的内存泄漏？
结论：先通过监控 process.memoryUsage 的 heapUsed 持续上涨、GC 后不回落确认泄漏，再用堆快照对比定位。步骤是：用 --inspect 启动连 Chrome DevTools，或 heapdump 生成快照，间隔操作后取多份快照做 comparison，看哪些对象数量异常增长；结合 clinic、0x 等工具看火焰图。常见根因是全局 Map/数组无限增长、事件监听器累积、闭包引用、未清理的定时器和缓存。实际场景中，用 WeakMap/WeakRef 存弱引用缓存，给缓存设 TTL 和上限，removeListener 清理监听。

## Q：什么是回调地狱？如何解决？
结论：回调地狱是多个异步操作嵌套回调导致代码横向增长、错误处理分散、难以维护的问题。解决方案：Promise 链式 then 拉平、async/await 用同步写法处理异步、把回调 Promise 化（util.promisify）、用流程控制库（async 库的 series/parallel）。async/await 配合 try/catch 让错误处理集中，可读性最好。实际场景中，老代码迁移可先用 promisify 包装 fs 等回调 API，再逐步改 async；注意并行请求用 Promise.all 而非串行 await，避免不必要的等待。

## Q：Promise.all、Promise.allSettled、Promise.race、Promise.any 的区别？
结论：all 全部成功才 resolve，任一失败立即 reject（快速失败）；allSettled 等全部完成，返回每个的成功/失败状态，不短路；race 第一个敲定（成功或失败）就返回；any 第一个成功就 resolve，全部失败才 reject（AggregateError）。实际场景中，批量请求且都必需用 all；批量请求允许部分失败用 allSettled；超时控制用 race（Promise.race([请求, 超时])）；多源容错取最快成功用 any。注意 all 失败后其他 Promise 仍在执行，只是结果被忽略。

## Q：Node.js 中如何实现定时任务？
结论：简单场景用 setTimeout/setInterval，但要注意它们不精确、进程重启丢失、长定时器有上限（约 24.8 天溢出）。生产级方案用 node-cron、node-schedule 做 cron 表达式调度，分布式场景用 Bull/BullMQ（基于 Redis）做任务队列，或外部调度系统。实际场景中，单机定时任务在 cluster 多进程下会重复执行，需加分布式锁或用独立调度进程；任务要幂等、可重试、记录执行日志；长任务放队列异步执行避免阻塞事件循环。

## Q：什么是 EventEmitter？如何实现发布订阅？
结论：EventEmitter 是 Node 事件驱动架构的核心，提供 on 注册、emit 触发、off 移除、once 只触发一次的能力，内部用对象按事件名存监听器数组。emit 时同步依次调用监听器，返回值表示是否有监听器。实际场景中，自定义类继承 EventEmitter 可做解耦的模块通信；注意监听器过多会触发内存泄漏警告（默认上限 10，可 setMaxListeners 调整），且 emit 是同步的，监听器抛错会中断后续监听器并冒泡。错误事件特殊：没有 error 监听器时 emit('error') 会抛出。

## Q：Node.js 的 http 模块如何创建一个服务器？请求处理流程是怎样的？
结论：用 http.createServer(handler) 创建服务器，handler 接收 req（IncomingMessage，可读流）和 res（ServerResponse，可写流），调用 res.end 结束响应，server.listen 监听端口。流程是：TCP 连接建立→解析 HTTP 报文→触发 request 事件→执行 handler→写响应头和体→结束。req 是流，POST 大 body 需手动收集 data 事件或框架解析。实际场景中，原生 http 需自己处理路由、body 解析、错误，生产多用 Express/Koa；注意设置 Content-Type、Content-Length，大响应用流式写避免内存占用。

## Q：Node.js 中如何做 HTTP 请求（客户端）？
结论：原生用 http/https 模块的 request/get，或用内置的 fetch（Node 18+ 稳定）、第三方 axios、got、node-fetch。原生方式基于流和事件，需手动处理数据拼接和错误；fetch 基于 Promise 和 Web 标准，写法现代；axios 自动 JSON 转换、拦截器、超时。实际场景中，服务间调用推荐 fetch 或 axios，注意设置超时（原生默认无超时）、处理连接复用（keep-alive Agent 提升性能）、错误要区分网络错误和 HTTP 状态码错误（fetch 不会因 4xx/5xx reject）。

## Q：什么是粘包和拆包？Node 中如何解决？
结论：TCP 是字节流协议，没有消息边界，多次 send 的数据可能合并（粘包）或一次 send 被拆成多段（拆包），接收方需自定义协议界定消息边界。常见方案：固定长度、分隔符（如换行）、长度前缀（先读固定字节的长度头再读 body）。Node 中用可读流的 data 事件累积 Buffer，按协议解析出完整包再处理，剩余不完整的留到下次。实际场景中，自定义 TCP 协议、WebSocket 帧解析都要处理；用 Transform 流封装解析逻辑更优雅；注意设置最大包长防恶意超大包。

## Q：Node.js 如何读写文件？同步、异步、流式如何选择？
结论：fs 模块提供同步（readFileSync）、回调异步（readFile）、Promise（fs.promises.readFile）和流式（createReadStream）四类 API。小文件用 readFile 一次性读入方便；大文件必须用流，避免占满内存；同步 API 会阻塞事件循环，只在启动脚本、CLI 工具等场景用。实际场景中，Web 服务里禁止用同步 fs；读配置可在启动时同步；大文件上传下载、日志处理用流；写文件注意用 flag 控制覆盖/追加，重要写入用 fsync 保证落盘，并发写同一文件要加锁或串行。

## Q：path 模块常用方法有哪些？__dirname 和 process.cwd() 有什么区别？
结论：path 提供 join（拼接并规范化）、resolve（解析为绝对路径）、basename、dirname、extname、parse、relative、normalize 等，跨平台处理分隔符。__dirname 是当前模块文件所在目录的绝对路径（编译时确定），process.cwd() 是启动 Node 进程时的工作目录（运行时可变）。实际场景中，读模块相对资源用 path.join(__dirname, ...) 保证不受启动目录影响；用户传入的路径相对路径用 resolve(cwd)；ESM 中没有 __dirname，用 fileURLToPath(import.meta.url) 转换。

## Q：package.json 中 dependencies、devDependencies、peerDependencies 有什么区别？
结论：dependencies 是运行时必需依赖，安装时会被装；devDependencies 是开发、测试、构建工具，生产安装（npm install --production）时跳过；peerDependencies 声明宿主环境需提供的依赖，用于插件/库（如 React 组件库声明 react），npm 7+ 会自动安装但版本冲突会警告。实际场景中，把构建工具误放 dependencies 会增大生产镜像；库开发用 peerDependencies 避免重复安装同一框架导致多实例问题；optionalDependencies 用于可选增强（装失败不报错）。

## Q：npm install 的依赖解析和 node_modules 结构是怎样的？
结论：npm 3 以后采用扁平化安装，把依赖尽量提升到顶层 node_modules，版本冲突时才嵌套安装子依赖，减少重复。解析基于 semver 范围（^、~）和 package-lock.json 锁定精确版本保证可复现。npm 7+ 也支持 workspaces。实际场景中，扁平化可能导致「幽灵依赖」（未声明却能 require 到），pnpm 用硬链接 + 符号链接 + 严格结构解决此问题并省磁盘；lock 文件必须提交；升级依赖用 npm outdated、npm update，注意主版本升级的破坏性变更。

## Q：npm、yarn、pnpm 有什么区别？
结论：npm 是官方包管理器，yarn 早期以速度和 lock 文件著称，pnpm 用内容寻址存储 + 硬链接 + 符号链接实现极致省空间和严格依赖隔离。pnpm 的 node_modules 只有符号链接，依赖不能访问未声明的包，避免幽灵依赖；安装速度通常最快。实际场景中，monorepo 用 pnpm workspace 体验好；CI 中用 lock 文件 + 缓存加速；迁移时注意 pnpm 对某些依赖提升（hoisting）的兼容问题，可用 shamefully-hoist 缓解。

## Q：什么是 package-lock.json？为什么需要提交它？
结论：package-lock.json 锁定整个依赖树的精确版本、下载地址和 integrity 哈希，保证不同环境、不同时间安装出完全一致的依赖。它解决 semver 范围导致「今天装和明天装版本不同」的问题，提升构建可复现性和安全性。实际场景中，必须提交到版本库；CI 用 npm ci 而非 npm install，前者严格按 lock 安装、更快、lock 与 package.json 不一致会报错；合并冲突时不要手改，删掉重新生成再对比。

## Q：Node.js 中如何做进程间通信（IPC）？
结论：child_process 的 fork 内置 IPC 通道，父子进程通过 send 和 message 事件传消息（基于序列化，默认 JSON，可传句柄）；也可用共享文件、TCP/Unix socket、Redis 等外部中间件。cluster 的 worker 与主进程也用 IPC。实际场景中，fork 适合父子任务分发；跨机器或不相关进程用消息队列（RabbitMQ、Redis Pub/Sub）；传大对象用 shared memory（worker_threads 的 SharedArrayBuffer）或流；注意 IPC 消息是拷贝的，大消息有性能开销。

## Q：Node.js 如何优雅地关闭服务（graceful shutdown）？
结论：优雅关闭指收到 SIGTERM/SIGINT 后停止接收新请求、等待进行中的请求完成、释放资源（数据库连接、定时器、队列）后再退出。步骤：监听信号→server.close 停止监听新连接→等待现有连接结束（设超时强制退出）→关闭 DB/Redis 连接→process.exit(0)。实际场景中，K8s 滚动更新、PM2 reload 都依赖此机制避免请求中断；要处理 keep-alive 长连接（主动 end）、设置最大等待超时防止卡死；用 lost 请求统计验证；liveness/readiness 探针配合，先摘流量再关闭。

## Q：什么是僵尸进程和孤儿进程？Node 中如何避免？
结论：孤儿进程是父进程先退出、被 init/systemd 收养的进程（无害）；僵尸进程是子进程已退出但父进程未调用 wait 回收其退出状态，占用进程表项。Node 中 child_process 会监听 exit 自动回收，但若手动 spawn 且不处理可能产生。实际场景中，长时间运行的服务反复 spawn 子进程却不清理会积累僵尸；用 exec/spawn 后监听 close/exit，或用 detached + unref 让子进程独立；容器里 PID 1 不回收子进程会导致僵尸堆积，需用 tini 或 --init。

## Q：Node.js 中如何防止 SQL 注入、XSS 等安全问题？
结论：核心原则是不信任用户输入、参数化查询、输出转义、最小权限。SQL 注入用参数化查询/预编译（如 mysql2 的 ? 占位、ORM），绝不字符串拼接；XSS 在服务端对输出做 HTML 转义（模板引擎默认转义），设置 CSP、HttpOnly Cookie；还要防 CSRF（token/SameSite）、命令注入（exec 拼接危险，用 execFile/spawn 传数组参数）、路径穿越（校验并 resolve 后检查前缀）。实际场景中，用 helmet 设安全头、express-validator 校验入参、rate-limit 防爆破、依赖审计（npm audit）修漏洞。

## Q：Node.js 中如何做身份认证和会话管理？
结论：常见方案是 JWT（无状态，token 存客户端，服务端验签）和 Session（服务端存状态，客户端存 sessionId）。JWT 适合分布式、跨域 API，但无法主动失效（需黑名单/短过期+refresh token）；Session 存 Redis 便于撤销，但要处理共享存储。实际场景中，access token 短过期 + refresh token 长过期是主流；Cookie 要设 HttpOnly、Secure、SameSite 防 XSS/CSRF；密码用 bcrypt/argon2 加盐哈希，绝不明文；OAuth2 用于第三方登录；多端登录用 token 版本号或设备列表控制。

## Q：Node.js 中如何做日志管理？
结论：生产环境用结构化日志（JSON）而非 console.log，便于采集和检索，常用 winston、pino（高性能）。日志分级（error/warn/info/debug）、带请求上下文（traceId）、输出到 stdout 由容器/采集器收集（12-Factor 原则），或写文件配合轮转（winston-daily-rotate-file）。实际场景中，用 AsyncLocalStorage 贯穿请求链路传 traceId；敏感信息脱敏；错误日志带堆栈；日志量大会影响性能，pino 异步写入更优；配合 ELK/Loki 做聚合告警；开发环境用 pino-pretty 美化。

## Q：什么是 AsyncLocalStorage？有什么使用场景？
结论：AsyncLocalStorage 是 Node 的异步上下文存储 API，基于 AsyncHooks，能在异步调用链中透传数据而不必层层传参。用 run(store, callback) 建立上下文，getStore() 在链路上任意位置取到当前上下文。实际场景中，最典型是请求级别的 traceId、用户信息、事务上下文：在中间件里 run 一个 store，后续所有异步操作（DB 查询、日志）都能拿到 traceId 做链路追踪；也可做多租户隔离、请求级缓存。注意它有一定性能开销，且要避免在 store 里放大对象导致内存问题。

## Q：Node.js 中如何连接和操作数据库？连接池的作用是什么？
结论：用对应驱动（mysql2、pg、mongodb）或 ORM/Query Builder（Prisma、TypeORM、Sequelize、Knex）连接数据库。连接池预先建立并复用一批连接，避免每次请求新建 TCP 连接和认证的开销，同时限制最大并发连接数保护数据库。实际场景中，池大小要按 DB 承载能力和并发量配置（不是越大越好），设置获取连接超时和空闲回收；事务要用同一连接；ORM 方便但要注意 N+1 查询，用 include/eager 或批量查询优化；连接泄漏（借出未归还）会导致池耗尽，需监控。

## Q：什么是 N+1 查询问题？Node 中如何优化？
结论：N+1 指先查 1 次列表，再对每条记录各查 1 次关联数据，共 N+1 次查询，数据库往返开销大。优化方式：用 JOIN 一次查回、用 IN 批量查关联再内存拼装（DataLoader 思路）、ORM 的 eager loading/include、缓存关联数据。实际场景中，GraphQL 场景用 DataLoader 做批处理和请求内缓存；REST 接口在 service 层合并查询；监控 SQL 数量能发现 N+1；注意批量 IN 的列表不能过大，要分批。

## Q：Node.js 适合做 BFF 吗？BFF 的职责是什么？
结论：非常适合。BFF（Backend for Frontend）是面向前端的中间层，聚合、裁剪、转换后端微服务数据，为特定端（Web/App/小程序）定制接口。Node 与前端同语言、异步 I/O 适合大量并发聚合请求、可复用前端类型和工具链。职责包括：接口聚合与编排、数据裁剪与格式转换、鉴权与降级、SSR、埋点。实际场景中，BFF 要防雪崩（超时、熔断、限流、缓存），避免成为新单体；聚合用 Promise.all 并行；错误降级返回部分数据；注意 BFF 不承载核心业务逻辑。

## Q：Node.js 中如何实现限流和熔断？
结论：限流控制单位时间请求量，常用令牌桶/漏桶/滑动窗口算法，单机用内存计数，分布式用 Redis（INCR + 过期或 Lua 脚本保证原子）；熔断在依赖故障时快速失败，避免雪崩，状态机为关闭→打开→半开。实际场景中，用 express-rate-limit 做接口限流，Redis 做分布式限流；熔断用 opossum 等库，设置失败阈值、超时、半开探测；配合重试（指数退避 + 抖动）、超时、降级返回兜底数据；监控熔断状态告警。

## Q：Node.js 中如何做缓存？多级缓存如何设计？
结论：缓存分层：进程内存（最快、不共享、有上限）、Redis（共享、网络开销）、CDN/HTTP 缓存（静态资源）。多级缓存是本地缓存 + Redis，本地命中直接返回，未命中查 Redis 并回填本地，用过期时间或发布订阅做失效同步。实际场景中，热点数据放本地 LRU（lru-cache 库）抗住高并发，Redis 做共享层；注意缓存穿透（空值缓存/布隆过滤器）、击穿（互斥锁/逻辑过期）、雪崩（过期时间加随机）；更新用 Cache-Aside 先更库再删缓存，或延迟双删。

## Q：Node.js 中如何做接口性能优化？
结论：从减少阻塞、减少往返、增加并发、加缓存四方面入手。具体：避免同步 API 和 CPU 密集操作阻塞事件循环；数据库加索引、避免 N+1、批量查询；用连接池和 keep-alive 复用连接；热点数据加缓存；并行化独立异步操作（Promise.all）；压缩响应、分页、字段裁剪；用 cluster/多进程利用多核。实际场景中，先用压测（autocannon、wrk）和 profiling（clinic、0x）定位瓶颈再优化，不要过早优化；监控 P99 延迟和事件循环延迟（event loop lag）。

## Q：什么是事件循环延迟（event loop lag）？如何监控和降低？
结论：事件循环延迟指定时器预期执行时间与实际执行时间的差值，反映主线程被阻塞的程度，是 Node 服务健康的关键指标。监控用 perf_hooks 的 monitorEventLoopDelay 或定时器打点计算延迟，也可用 clinic doctor。延迟高说明有同步长任务、CPU 密集计算、大量同步 I/O 或 GC 停顿。降低方法：拆分大计算、移入 worker_threads、避免同步 fs/crypto、减少大 JSON 序列化、优化正则避免灾难性回溯、控制日志量、调大堆减少 GC 频率。

## Q：Node.js 中 JSON.parse/stringify 有什么性能陷阱？
结论：大对象序列化/反序列化是同步 CPU 操作，会阻塞事件循环，超大 JSON（几十 MB）可造成明显卡顿；JSON.parse 对恶意深嵌套字符串还可能栈溢出。实际场景中，接口返回巨大 JSON 要分页或流式处理；用流式 JSON 解析库（stream-json）处理大文件；避免频繁 stringify 做深比较（用库或结构比较）；日期、BigInt、undefined、循环引用有序列化限制；用 structuredClone 做深拷贝比 JSON 往返更合适（但也不支持函数）；高并发下可考虑更快的序列化库（如 fast-json-stringify 配合 schema）。

## Q：Node.js 中如何做文件上传？
结论：小文件用 multer（Express）解析 multipart/form-data 到内存或磁盘；大文件用流式处理避免内存爆掉，边接收边写盘或直传对象存储。实际场景中，限制文件大小和类型（校验 MIME 和魔数）、生成安全文件名防路径穿越、存储到 OSS/S3 而非本地磁盘（多实例不共享）、用预签名 URL 让客户端直传减轻服务器压力；断点续传用分片上传；上传后异步做病毒扫描、图片压缩；注意临时文件清理。

## Q：什么是 SSR？Node 在其中扮演什么角色？
结论：SSR（服务端渲染）是在服务器上把页面渲染成 HTML 再返回，首屏更快、利于 SEO，之后客户端 hydrate 接管交互。Node 因为能跑前端框架（React/Vue 的 renderToString）、同构代码复用，成为 SSR 的主流运行时。实际场景中，Next.js/Nuxt 用 Node 做渲染服务；要处理路由匹配、数据预取、样式内联、hydration 不一致；SSR 服务是 CPU 密集的，需多进程/多实例 + 缓存（页面缓存、组件缓存）；注意内存泄漏（每次请求的 store 要隔离）和降级到 CSR 的兜底。

## Q：Node.js 中如何做单元测试和集成测试？
结论：测试框架用 Jest、Vitest、Mocha + Chai，断言和 mock 用内置或 sinon；HTTP 集成测试用 supertest 直接测 Express/Koa app 而不用真起端口；测试数据库用内存库（mongodb-memory-server、sqlite）或事务回滚。实际场景中，单元测试隔离外部依赖（mock fs、http、DB），集成测试覆盖路由和中间件，E2E 用 Playwright；用 nyc/c8 统计覆盖率；CI 中并行跑测试；注意异步测试要 await 或 done，定时器和开放句柄要清理否则测试挂起；测试环境变量与生产隔离。

## Q：Node.js 中 process 对象有哪些常用属性和方法？
结论：process 是全局对象，提供进程信息和控制能力：argv（命令行参数）、env（环境变量）、cwd()（工作目录）、pid、platform、version、versions；方法有 exit（退出码）、nextTick、on（监听信号和事件如 uncaughtException、unhandledRejection、SIGTERM）、memoryUsage、uptime、hrtime（高精度计时）、kill、send（IPC）。实际场景中，用 env 做配置（12-Factor）、argv 写 CLI、hrtime 做性能计时、监听信号做优雅关闭；exit 是同步的，异步清理要放在之前；不要滥用 process.exit 导致日志和缓冲丢失。

## Q：Node.js 的 crypto 模块常用功能有哪些？
结论：crypto 提供哈希（createHash，md5/sha256）、HMAC（带密钥哈希）、对称加密（createCipheriv，aes-256-gcm）、非对称加密和签名（generateKeyPair、sign/verify）、随机数（randomBytes、randomUUID）、密钥派生（pbkdf2、scrypt）。实际场景中，密码存储用 scrypt/bcrypt/argon2 加盐（不要用 md5/sha）；传输加密用 AES-GCM（带认证）；签名验签用 RSA/ECDSA；生成 token 用 randomBytes 保证密码学安全随机（不要用 Math.random）；大文件哈希用流式 update；注意 IV 每次随机且不可复用。

## Q：什么是跨域？Node 服务端如何解决 CORS？
结论：跨域是浏览器同源策略限制，协议、域名、端口任一不同即为跨域，浏览器阻止前端读取响应。CORS 是服务端通过响应头授权：Access-Control-Allow-Origin、-Methods、-Headers、-Credentials、预检 Max-Age。简单请求直接发，非简单请求先发 OPTIONS 预检。Node 中用 cors 中间件配置白名单，或手写设置响应头并处理 OPTIONS 返回 204。实际场景中，带 Cookie 时 Allow-Origin 不能为 * 且要 Allow-Credentials:true；预检结果缓存减少请求；也可用同域反向代理（Nginx）规避跨域；注意 CORS 是浏览器行为，服务端间调用不受限。

## Q：Node.js 中如何做 WebSocket 通信？
结论：用 ws 库（轻量高性能）或 socket.io（自带重连、房间、降级兼容）在 HTTP 升级后建立全双工长连接。服务端监听 upgrade 事件或直接用 WebSocketServer 挂载到 http server，维护连接集合，on message 处理、send 广播。实际场景中，聊天、实时通知、协同编辑用 WebSocket；多实例部署要解决跨节点广播（Redis Pub/Sub 或专用网关）；要做心跳保活（ping/pong）检测死连接、断线重连、鉴权（握手时校验 token）、限流防刷；注意连接数和内存，及时清理关闭的连接。

## Q：Node.js 中如何读取环境变量和做配置管理？
结论：用 process.env 读环境变量，配合 dotenv 在开发时从 .env 文件加载；生产由部署平台注入，敏感配置用密钥管理服务（Vault、KMS）而非硬编码或提交仓库。配置应集中管理、启动时校验（必