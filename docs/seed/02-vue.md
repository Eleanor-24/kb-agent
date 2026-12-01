# Vue 全家桶

## Q：v-if 和 v-show、computed 和 watch 的区别？

v-if 真删真建——切换开销大，条件基本不变用；v-show 是 display 切换——初始开销大，频繁切换用。v-if 切到 false 组件销毁（watch、定时器停）；v-show 组件始终活着——tab 切换要保持状态时用 v-show。computed 是计算缓存——依赖没变直接吐缓存值，用于模板消费的派生数据；watch 是监听副作用——数据变了要发请求、操作 DOM 用。表单联动：computed 做显隐计算、watch 做级联拉数据，分工清楚。

## Q：组件通信有哪几种？怎么选？

按距离排：父子 props/emit（含 v-model）；跨层 provide/inject（主题、全局配置）；兄弟或全局 Vuex/Pinia；一次性 EventBus（Vue3 用 mitt）；直达 ref 拿实例调方法（Vue3 是 defineExpose）。选择习惯：能用 props/emit 就不上仓库，局部状态别全局化，跨模块共享才进 Pinia。微前端场景 qiankun 用 initGlobalState 主子通信。

## Q：Vuex 和 Pinia 的区别？为什么新项目选 Pinia？

四点：① Pinia 去掉 mutation，action 里直接改，同步异步都能写，样板代码少一半；② 天然 TS 友好，setup 写法定义即类型；③ 扁平 store 结构，没有 modules 嵌套和命名空间拼接；④ 体积小、devtools 体验好。存量求稳、增量用新——老平台 Vue2+Vuex 维持，新项目 Vue3+TS+Pinia。

## Q：nextTick 的原理和使用场景？

数据变更不立刻渲染，进队列在微任务里批量 flush（Vue2 是 Promise → MutationObserver → setTimeout 降级链，Vue3 直接 queueMicrotask）。nextTick 把回调排到本次 flush 之后，拿到的是新 DOM。场景：① 数据更新后要立刻量容器宽度，$nextTick 里拿 DOM；② 表格数据替换后要手动调 ECharts resize——数据刚改 DOM 还没渲染，直接操作拿的是旧的。

## Q：Vue2 和 Vue3 的 diff 算法区别？

核心思想都是同层比较。Vue2 双端比较：头头、尾尾、头尾、尾尾四个指针两两比对，没命中再 key map 查。Vue3 加两个大优化：静态提升（纯静态节点提起来每次渲染复用）、patchFlag 补丁标记（编译期标记每个动态节点只可能变什么，diff 只看标记部分跳过静态内容）；再加最长递增子序列求最小移动次数。Vue3 高频局部更新下性能优势明显。

> AI生成
