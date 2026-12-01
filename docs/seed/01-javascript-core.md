# JavaScript 核心

## Q：Vue2 和 Vue3 的响应式原理区别？

一句话：Vue2 用 Object.defineProperty，Vue3 用 Proxy。Vue2 初始化时递归劫持每个属性的 getter/setter，代价有两个：初始化全量递归、运行时新增属性和数组下标赋值监听不到——所以有 $set 这个补丁 API，数组靠重写七个方法。Vue3 的 Proxy 劫持整个对象：get 里才递归下一层（惰性），增删、下标全拦，性能更好，不需要 $set。实战场景：Vue2 里往 data 新增属性直接赋值界面不刷，必须 this.$set。

## Q：事件循环，宏任务微任务怎么排？

JS 单线程，异步靠事件循环。规则一句话：每执行完一个宏任务，就把微任务队列清空，再取下一个宏任务。宏任务：script、setTimeout、setInterval、I/O；微任务：Promise.then/catch、MutationObserver（Vue2 nextTick 用的就是微任务这层）。Vue 响应式更新吃这个红利：数据变更进队列在微任务里批量 flush，同一 tick 改十次数据只渲染一次——这就是 nextTick 能拿到更新后 DOM 的原理。

## Q：闭包是什么？实际场景？

函数引用了外层作用域的变量，导致那块作用域不能被回收。实际场景：防抖节流（定时器句柄存闭包里复用）、模块化（私有状态封在闭包里只暴露方法）、回调状态携带。注意点：长期持有的闭包会把大对象钉在内存里，是内存泄漏的重点怀疑对象。

## Q：手写 Promise.all 的思路？async/await 本质？

Promise.all 要点：计数器 + 结果数组按 index 落位（不能 push，否则乱序）；任何一个 reject 整个 all 立刻 reject；计数器等于长度时 resolve 整个数组；空数组直接 resolve。边界就是乱序落位和短路 reject。async/await 本质是 Generator + 自动执行器的语法糖：await 后面的东西接在 then 链上，函数在下一个微任务里恢复执行，所以 async 函数内 try/catch 能像同步一样捕异常。

## Q：深拷贝要注意什么？

JSON.parse(JSON.stringify()) 能用的场景很窄：函数、undefined、Symbol 直接丢，Date 变字符串，循环引用直接报错。靠谱写法是递归 + WeakMap：WeakMap 专防循环引用——拷过一次的对象记下来，再碰到直接返回那份引用。特殊类型单独处理 Date/RegExp/Map/Set。现代项目有 structuredClone 内置处理循环引用。函数一般不深拷保持引用。

## Q：防抖和节流的区别？

一句话：防抖是"停了才执行"，节流是"到点就执行一次"。防抖：每次触发清掉上一个定时器重开，停止触发超过等待时间才真正执行——场景是搜索输入联想、resize 重算。节流：时间窗内最多执行一次——场景是 scroll 滚动加载、虚拟列表消费 scroll 事件。节流实现有定时器版和事件戳版，讲究的话两者结合。

## Q：SSE 和 WebSocket 怎么选？

判断标准一条：服务器是不是要"随时"主动找客户端。AI 对话是典型的"一次提问+一段长回答"，流量几乎全是服务器到浏览器的下行流——SSE 就够：它就是一次不结束的普通 HTTP 响应，无需心跳保活，EventSource 原生自动重连带 Last-Event-ID，过网关只需 Nginx 关 proxy_buffering。WebSocket 是双向独立协议：像打电话，需心跳、自写重连、连接状态机、协议升级配置——微信聊天、协同编辑、大屏 IoT 实时推送这类双向场景才用。杀鸡不用牛刀。

## Q：SSE 流式渲染踩过哪些坑？

三个典型：① 半截 token——中文 UTF-8 一字 3 字节，切片可能切在字中间，TextDecoder 用 stream:true 模式，decoder 把不完整字节留到下一片拼上。② 事件粘包/半包——SSE 按 \n\n 分事件，网络分包不保证对齐事件边界，维护缓冲区攒够一个完整事件再解析。③ 未闭合 Markdown——流式输出中 **加粗只有半截、表格只有两列，渲染会闪跳错位，渲染前对缓冲区做容错处理（补临时闭合、按已完成列渲染）。停止生成用 AbortController 从传输层直接断流。

> AI生成
