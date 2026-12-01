# Vue 全家桶

## Q：Vue 的响应式原理是什么？
Vue 2 用 Object.defineProperty 劫持数据属性的 getter/setter，Vue 3 用 Proxy 代理整个对象。结论：核心是依赖收集与派发更新。读取数据时 Watcher/effect 被收集到 Dep，修改数据时通知对应依赖重新执行渲染。Vue 2 无法监听新增/删除属性和数组下标，需用 Vue.set；Vue 3 的 Proxy 天然支持新增删除、数组索引和 Map/Set。实际场景中理解这点能解释为何 Vue 2 里直接给对象加属性视图不更新，以及 Vue 3 为何性能更好、能支持更细粒度追踪。

## Q：Vue 2 和 Vue 3 响应式的区别？
结论：Vue 2 基于 Object.defineProperty 递归遍历，Vue 3 基于 Proxy 惰性代理。Vue 2 初始化时就要深度遍历所有属性，性能开销大且无法拦截新增属性、数组索引赋值；Vue 3 在访问时才递归代理，支持动态增删、索引修改、Map/Set，且能精确到属性的依赖追踪。Vue 3 还配合 effect 调度器实现更细粒度的更新。实际场景中大数据列表或频繁增删字段时 Vue 3 表现更好，但 Vue 3 的 Proxy 不支持 IE，需要评估浏览器兼容性。

## Q：Vue 3 的 ref 和 reactive 有什么区别？
结论：ref 用于基本类型和任意类型，reactive 用于对象/数组且返回 Proxy。ref 把值包在 .value 里，模板中自动解包；reactive 直接返回响应式代理，但解构会丢失响应性。ref 内部对对象也是用 reactive 包装，所以 ref 更通用。实际场景中基本类型用 ref，表单对象可用 reactive，但要注意 reactive 不能整体替换（会丢失代理），而 ref 可以整体赋值。团队规范常统一用 ref 降低心智负担。

## Q：为什么 reactive 解构会丢失响应性？
结论：reactive 返回的是 Proxy，解构时取出的属性值是原始值或原始对象引用，脱离了代理。响应性依赖对代理对象的 get/set 拦截，一旦把属性值单独赋给变量，后续读写不再经过 Proxy，自然无法触发依赖收集和更新。实际场景中从 store 或 reactive 对象解构 state 会导致视图不更新。解决办法是用 toRefs 把每个属性转成 ref，或直接用 computed 包裹，或不解构。

## Q：computed 和 watch 的区别及使用场景？
结论：computed 是带缓存的派生值，watch 是副作用监听。computed 依赖不变时直接返回缓存，适合模板中基于多个响应式数据计算展示值；watch 在依赖变化时执行回调，适合异步请求、复杂逻辑、操作 DOM 或副作用。computed 不应有副作用，watch 可以。实际场景：格式化金额、过滤列表用 computed；监听搜索关键词发请求、监听路由参数变化用 watch。需要立即执行或深度监听时用 watch 的 immediate/deep 选项。

## Q：watch 和 watchEffect 的区别？
结论：watch 需显式指定监听源且默认惰性，watchEffect 自动收集依赖并立即执行。watch 能拿到新旧值、支持 deep/immediate，适合需要对比前后值或精确控制监听目标；watchEffect 写起来简洁，自动追踪回调中用到的响应式数据，但拿不到旧值，适合逻辑内聚的副作用。实际场景中监听单个 ref 变化用 watch，一段依赖多个数据的副作用逻辑用 watchEffect。需要停止时两者都返回 stop 函数。

## Q：Vue 的生命周期钩子有哪些？
结论：Vue 3 主要有 setup、onBeforeMount、onMounted、onBeforeUpdate、onUpdated、onBeforeUnmount、onUnmounted，另有 activated/deactivated 配合 keep-alive。创建阶段在 setup 中完成，挂载后 onMounted 可访问 DOM，更新前后用于 DOM 操作或数据同步，卸载前清理定时器、事件监听、订阅。实际场景：接口请求放 onMounted，定时器在 onUnmounted 清除，keep-alive 缓存的页面用 activated 刷新数据。Vue 2 对应 beforeCreate/created 的逻辑在 Vue 3 中写在 setup 里。

## Q：父子组件的生命周期执行顺序？
结论：挂载时父 beforeCreate→created→beforeMount→子 beforeCreate→created→beforeMount→子 mounted→父 mounted。更新时父 beforeUpdate→子 beforeUpdate→子 updated→父 updated。销毁时父 beforeUnmount→子 beforeUnmount→子 unmounted→父 unmounted。原理是渲染过程递归创建子组件，子组件先完成挂载后父组件才挂载完成。实际场景中在父 mounted 里访问子组件 ref 是安全的，在父 beforeMount 里访问子 DOM 则不行。

## Q：v-if 和 v-show 的区别？
结论：v-if 是条件渲染，切换时销毁/重建 DOM；v-show 是切换 CSS display。v-if 有更高的切换开销、更低的初始渲染开销；v-show 初始渲染开销大但切换便宜。v-if 支持 v-else、template 包裹多元素，v-show 不支持。实际场景：频繁切换用 v-show，条件很少变用 v-if；权限控制、弹窗内容常用 v-if 避免无谓渲染。注意 v-if 和 v-for 不要同级使用，Vue 3 中 v-if 优先级更高。

## Q：v-for 中 key 的作用是什么？
结论：key 是虚拟 DOM diff 时识别节点身份的标识，帮助复用正确节点。没有 key 或使用 index 作为 key，列表插入/删除/排序时会导致节点错位复用，引发状态错乱和额外渲染。用唯一稳定 id 作 key 能让 diff 精确匹配，减少 DOM 操作。实际场景：列表项含输入框、复选框时用 index 作 key 会出现勾选错位。原则是 key 要唯一且稳定，不要用随机数，因为每次渲染都变会导致全部重建。

## Q：为什么不要用 index 作为 key？
结论：index 在列表顺序变化时会改变，导致 key 失去稳定标识作用。删除中间项后，后续元素 index 前移，Vue 会误以为节点内容变化而复用错误 DOM，造成组件状态（输入值、动画、焦点）错乱，还可能触发不必要的更新。实际场景：可排序、可删除、可插入的列表尤其明显。只有在纯静态展示、列表不会重排时才可接受。正确做法是用数据唯一 id。

## Q：Vue 的虚拟 DOM 和 diff 算法原理？
结论：虚拟 DOM 是用 JS 对象描述真实 DOM，diff 通过同层比较找出最小变更。Vue 3 采用 patchFlag 标记动态节点、静态提升、最长递增子序列优化乱序列表复用。核心流程：新旧节点类型不同直接替换，相同则比较 props 更新属性，再比较子节点，子节点采用双端对比或 key 映射。实际场景中理解 diff 能解释为何 key 重要、为何模板中动态绑定越少越高效。Vue 3 编译期优化让运行时 diff 只需处理动态部分。

## Q：Vue 组件间通信有哪些方式？
结论：常见有 props/emit、v-model、ref、provide/inject、事件总线、Vuex/Pinia、attrs/listeners、插槽。父子用 props 下行 emit 上行；跨层级用 provide/inject 或状态管理；兄弟组件可提升状态到父级或用 Pinia。Vue 3 移除了 $on/$off，事件总线需用 mitt 等库。实际场景：简单父子用 props/emit，深层嵌套主题/配置用 provide/inject，全局共享用户信息用 Pinia。选择依据是耦合度和数据流向。

## Q：provide 和 inject 的原理和使用注意？
结论：provide/inject 用于跨层级依赖注入，祖先 provide 值，后代 inject 获取，跳过中间组件。Vue 3 中 provide 可提供响应式值，但默认不自动保持响应性，需 provide ref 或 reactive 对象。注意 inject 应在 setup 同步调用，可设默认值。实际场景：组件库的主题配置、表单上下文、权限标识常用。缺点是来源不直观、耦合隐式，滥用会降低可维护性，业务全局状态更适合 Pinia。

## Q：v-model 在组件上的实现原理？
结论：v-model 是 value 属性和 input 事件的语法糖。Vue 2 中组件 v-model 默认绑定 value prop 和 input 事件，可通过 model 选项修改；Vue 3 中默认绑定 modelValue prop 和 update:modelValue 事件，支持多个 v-model 如 v-model:title。原理是编译时展开为属性绑定加事件监听。实际场景：封装表单组件时子组件 emit('update:modelValue', 新值) 即可实现双向绑定，多字段表单可用多个具名 v-model 简化写法。

## Q：Vue 3 中 v-model 有哪些变化？
结论：Vue 3 将默认 prop 从 value 改为 modelValue、事件改为 update:modelValue，并支持多个 v-model 和自定义修饰符。子组件通过 defineProps 接收 modelValue、defineEmits 触发 update:modelValue。还支持 v-model:foo 绑定多个字段，以及 v-model.trim 等修饰符透传到子组件。实际场景：封装复杂表单组件时可用多个具名 v-model 分别绑定各字段，比手动 props+emit 简洁。迁移 Vue 2 组件时需同步改 prop 和事件名。

## Q：slot 插槽有哪几种？
结论：默认插槽、具名插槽、作用域插槽三种。默认插槽用于内容分发，具名插槽用 name 区分多个位置，作用域插槽把子组件数据暴露给父级模板使用。Vue 3 中作用域插槽通过 v-slot:name="props" 或解构写法获取。实际场景：布局组件用默认和具名插槽，表格、列表组件用作用域插槽让使用者自定义每行渲染。作用域插槽是组件高复用的关键，能把渲染控制权交给调用方。

## Q：keep-alive 的作用和原理？
结论：keep-alive 缓存组件实例，避免反复销毁重建，保留状态和 DOM。原理是内部维护缓存 map，渲染时命中缓存直接复用 vnode 和组件实例，并触发 activated/deactivated 而非 mounted/unmounted。支持 include/exclude/max 控制缓存范围。实际场景：列表页跳详情再返回需保留滚动位置和筛选条件时使用。注意缓存组件不会重新请求数据，需在 activated 中刷新；max 超出时按 LRU 淘汰。

## Q：nextTick 的原理和使用场景？
结论：nextTick 把回调推迟到 DOM 更新之后执行。Vue 的更新是异步批处理的，数据变化后不会立即更新 DOM，而是把渲染任务放入微任务队列，nextTick 利用 Promise.then 在渲染完成后执行回调。实际场景：修改数据后想立即获取更新后的 DOM 尺寸、焦点、滚动位置时使用；也用于避免同一轮多次修改触发多次渲染。Vue 3 中可直接 await nextTick()。

## Q：Vue 的异步更新队列是什么？
结论：Vue 把同一事件循环内的多次数据变更合并，只触发一次渲染。原理是数据变更时把对应 watcher/effect 推入队列，用微任务（Promise）在下一个 tick 统一 flush，flush 时去重并按顺序执行。这避免了同步多次修改导致多次 DOM 更新，提升性能。实际场景中连续修改多个响应式变量，视图只更新一次；若需在更新后操作 DOM 用 nextTick。理解它也能解释为何修改数据后立刻读 DOM 拿到旧值。

## Q：Vue Router 的两种模式区别？
结论：hash 模式用 URL 的 # 部分，改变不触发页面刷新；history 模式用正常路径，依赖 HTML5 pushState，需要服务端配置回退到 index.html。hash 兼容性好、无需服务端支持；history URL 更美观、利于 SEO，但刷新或直接访问子路由需服务端 rewrite，否则 404。实际场景：内部管理系统可用 hash 省配置，面向用户的站点用 history 配合 Nginx try_files。Vue Router 4 用 createWebHashHistory/createWebHistory 选择。

## Q：路由守卫有哪些？执行顺序如何？
结论：全局有 beforeEach、beforeResolve、afterEach；路由独享 beforeEnter；组件内 beforeRouteEnter、beforeRouteUpdate、beforeRouteLeave。完整顺序：离开组件 beforeRouteLeave→全局 beforeEach→复用组件 beforeRouteUpdate→路由 beforeEnter→解析异步组件→全局 beforeResolve→导航确认→全局 afterEach→组件 beforeRouteEnter 的 next 回调。实际场景：登录鉴权用全局 beforeEach，离开未保存表单用 beforeRouteLeave 确认，进入页面后取数据可在 beforeRouteEnter 的 next 中访问实例。

## Q：如何实现路由懒加载和权限控制？
结论：懒加载用动态 import 返回 Promise，路由配置 component: () => import('...')，打包时自动分包按需加载。权限控制分两步：路由 meta 标记所需权限，全局 beforeEach 中校验登录态和角色，无权限跳登录或 403；动态路由则登录后根据后端返回的权限表 addRoute 注册可访问路由。实际场景：后台系统常用动态路由 + 菜单联动，按钮级权限用自定义指令或函数判断。注意 404 通配路由要在动态路由添加后再注册。

## Q：Vuex 的核心概念有哪些？
结论：State、Getter、Mutation、Action、Module 五个部分。State 存共享状态；Getter 是带缓存的派生状态；Mutation 是唯一修改 state 的同步方法；Action 提交 mutation，可包含异步逻辑；Module 用于拆分大型 store。数据流是组件 dispatch action→action commit mutation→mutation 改 state→视图更新。实际场景：严格模式下必须通过 mutation 改状态以便 devtools 追踪。Vuex 4 配合 Vue 3 使用，但新项目更推荐 Pinia。

## Q：Pinia 和 Vuex 的区别？
结论：Pinia 是 Vue 官方推荐的新一代状态管理，更简洁、类型友好。区别：Pinia 没有 mutation，action 同步异步都可直接改 state；支持多个独立 store 无需嵌套 module；完整支持 TS 类型推导；支持组合式写法；devtools 和 SSR 支持好；体积更小。Vuex 有 mutation 约束和单一 store 树。实际场景：新项目直接用 Pinia，代码量更少、类型提示更好；老项目迁移成本不高，可逐步替换。Pinia 的 store 本质是 reactive 对象。

## Q：Pinia 的 store 为什么解构会丢失响应性，怎么解决？
结论：store 是 reactive 对象，直接解构出的属性脱离代理，丢失响应性。解决办法是用 storeToRefs 把 state 和 getter 转成 ref 再解构，action 可直接解构因为它是普通函数不依赖响应性。实际场景：setup 中 const { count } = storeToRefs(useCounterStore()) 后模板中使用 count.value；只解构 action 无需 storeToRefs。这是 Pinia 高频踩坑点，面试常追问与 toRefs 的区别：storeToRefs 只处理 state/getter，避免把方法也转成 ref。

## Q：Pinia 如何实现持久化？
结论：常用 pinia-plugin-persistedstate 插件，配置后自动把指定 store 序列化到 localStorage/sessionStorage 并在初始化时恢复。原理是订阅 store 变化写入存储，创建时读取合并。也可手写：在 store 定义后用 watch 监听 $state 存 localStorage，初始化时用初始值读取。实际场景：用户信息、主题、购物车需要刷新不丢失。注意敏感信息不要存 localStorage，复杂对象注意序列化成本，可按 store 或字段配置持久化范围。

## Q：Vue 中如何做性能优化？
结论：从编译、渲染、加载、代码四个层面优化。渲染层：合理用 v-if/v-show、稳定 key、避免大列表全量渲染（虚拟列表）、computed 缓存、v-once、冻结静态数据。加载层：路由懒加载、组件异步、图片懒加载、分包。编译层：Vue 3 静态提升、patchFlag 自动生效。代码层：避免模板中复杂表达式、及时清理定时器和监听、keep-alive 合理使用、shallowRef 处理大对象。实际场景先用 Performance 和 Vue devtools 定位瓶颈再针对性优化。

## Q：Vue 3 相比 Vue 2 有哪些主要变化？
结论：响应式改 Proxy、组合式 API、更好的 TS 支持、编译优化、Fragment/Teleport/Suspense 新特性、移除 filters 和事件总线。组合式 API 让逻辑按功能组织而非选项分散，利于复用和类型推导。编译层静态提升、patchFlag、事件缓存提升运行时性能。新组件 Teleport 解决弹窗层级，Suspense 处理异步依赖。实际场景：复杂组件用组合式 API 抽 hooks 更清晰；迁移时注意 v-model、生命周期、过滤器、$on 等破坏性变更。

## Q：组合式 API 相比选项式 API 的优势？
结论：组合式 API 按逻辑关注点组织代码，而非按选项类型分散。优势：逻辑聚合易读、可抽成组合函数复用、TS 类型推导好、避免 this 指向问题、mixin 命名冲突和来源不清的问题被解决。选项式 API 在简单组件中更直观。实际场景：一个组件同时处理搜索、分页、权限等多块逻辑时，组合式 API 可把每块写成独立 hook，测试和维护更容易。Vue 3 也支持选项式写法，可渐进采用。

## Q：如何自定义一个组合式函数（hook）？
结论：组合式函数是以 use 开头、内部使用响应式 API 并返回状态和方法的普通函数。约定：在 setup 中同步调用以绑定生命周期，内部可用 ref/reactive/computed/watch/生命周期钩子，返回 ref 或 reactive 对象供组件使用。实际场景：封装 useRequest 处理加载/错误/重试，封装 usePagination 处理分页，封装 usePermission 处理权限判断。注意不要在 hook 外持有组件实例，异步回调中访问已卸载组件的状态要判空，必要时在 onUnmounted 清理。

## Q：Vue 中 mixin 的问题和替代方案？
结论：mixin 的问题是来源不清晰、命名冲突、隐式依赖、难以类型推导，多个 mixin 时数据和方法来源混乱。Vue 3 推荐用组合式函数替代，逻辑显式引入、返回值明确、可传参、易测试。实际场景：老项目维护可保留 mixin，新代码用 hook。若必须用 mixin，命名加前缀降低冲突，避免 mixin 之间相互依赖。全局 mixin 更要慎用，会影响所有组件且难排查。

## Q：Vue 的模板编译过程是怎样的？
结论：模板先经解析器生成 AST，再经转换阶段做静态分析、指令处理、优化标记，最后生成 render 函数代码。Vue 3 在转换阶段标记 patchFlag、提升静态节点、缓存事件处理函数，运行时 diff 只关注动态部分。实际场景中理解编译能解释为何模板里写复杂表达式会有运行时开销、为何 v-if 和 v-for 优先级影响结果、为何静态内容不参与 diff。也可用 render 函数或 JSX 绕过模板限制，但可读性和优化收益需权衡。

## Q：Vue 3 的静态提升和 patchFlag 是什么？
结论：静态提升把不依赖响应式数据的 vnode 提到 render 函数外只创建一次；patchFlag 在编译时给动态节点打标记，运行时 diff 只比较标记涉及的属性。两者都是编译期优化，减少创建和比较开销。实际场景：大段静态模板、长列表渲染时收益明显。这也是 Vue 3 性能优于 Vue 2 的原因之一。开发者无需手动干预，但应避免在模板中写过多动态绑定，否则 patchFlag 覆盖范围变大，优化效果减弱。

## Q：Teleport 的作用和使用场景？
结论：Teleport 把组件内容渲染到 DOM 中指定位置，逻辑上仍属于当前组件。常用于弹窗、抽屉、通知、下拉菜单等需要脱离父级 overflow/z-index 层叠上下文限制的场景。使用 to 指定目标选择器或元素，disabled 可切换是否传送。实际场景：模态框放在 body 下避免被父容器 overflow:hidden 裁剪，同时保留组件间的事件和状态通信。注意目标元素需在挂载时存在，SSR 下要处理客户端才有的目标。

## Q：Suspense 的作用是什么？
结论：Suspense 用于协调异步依赖的加载状态，等待子树中的异步组件或 async setup 完成，期间展示 fallback 内容。它提供统一的 loading 和错误边界处理思路。实际场景：页面级异步组件、异步数据预取时避免多个 loading 闪烁。目前 Suspense 仍属实验性，生产使用需评估稳定性，很多团队仍用 loading 状态手动控制。面试常追问它与异步组件的区别：异步组件只处理组件加载，Suspense 统一编排多个异步依赖。

## Q：Vue 中如何处理错误？
结论：可用全局 errorHandler 捕获组件渲染、生命周期、watcher 中的错误；errorCaptured 钩子捕获后代组件错误；异步请求错误需在业务层 try/catch 或拦截器统一处理。Vue 3 用 app.config.errorHandler。实际场景：全局上报错误到监控平台，组件级 errorCaptured 做降级 UI。注意 errorHandler 捕获不到异步回调中的错误，Promise 需自行 catch 或监听 unhandledrejection。生产环境应关闭 devtools 警告并接入 sourcemap 定位。

## Q：Vue 项目如何做权限管理？
结论：分路由级、菜单级、按钮级三层。路由级用全局守卫校验登录态和角色，动态路由按权限 addRoute；菜单级根据权限表过滤菜单渲染；按钮级用自定义指令 v-permission 或函数判断控制显隐。权限数据通常登录后从后端获取并存入 Pinia。实际场景：后台管理系统常见动态路由 + 菜单联动，注意 404 路由最后注册、刷新时重新拉取权限、退出登录重置路由。前端权限只是体验层，接口必须后端校验。

## Q：Vue 中如何封装一个高质量的组件？
结论：明确 props 类型和默认值、用 emit 声明事件、支持插槽扩展、透传 attrs 和 class/style、提供 v-model 支持、考虑可访问性和边界状态。内部逻辑用组合式函数拆分，样式用 scoped 避免污染。实际场景：表单组件要支持校验、禁用、尺寸、自定义插槽；列表组件用作用域插槽暴露行数据。还要考虑 SSR 兼容、卸载清理、错误兜底。高质量组件的标准是接口稳定、文档清晰、可组合、易测试。

## Q：attrs 和 props 的区别？
结论：props 是组件显式声明的属性，会被组件接收并可用于逻辑；attrs 是未声明为 props 的透传属性，包含 class、style、事件等，可通过 v-bind="$attrs" 透传给内部元素。Vue 3 中 attrs 还包含未声明的事件监听。实际场景：封装基础组件时用 attrs 透传原生属性，避免逐个声明；inheritAttrs: false 可阻止根元素自动继承，便于精确控制透传位置。注意 props 声明后就不会出现在 attrs 中。

## Q：Vue 中如何监听路由变化？
结论：可用 watch 监听 route 对象或具体字段，也可用组件内 beforeRouteUpdate 守卫，或在 onMounted 后监听。Vue 3 中 useRoute 返回响应式 route，watch(() => route.params.id, ...) 可精确监听参数变化。实际场景：同一组件不同参数复用（如详情页 id 变化）时组件不会重建，必须在 watch 或 beforeRouteUpdate 中重新请求数据。注意监听整个 route 对象会触发频繁且难定位，应监听具体字段。

## Q：路由传参有哪几种方式？
结论：params、query、props 三种。params 配合命名路由，参数在路径中，刷新后需路由配置保留；query 拼在 URL 问号后，刷新保留、可分享；props 把路由参数解耦为组件 props，推荐使用。实际场景：详情页 id 用 params 或路径参数，筛选条件用 query 便于分享和回退。注意 Vue Router 4 移除了 params 传对象未定义路由的用法，刷新会丢失。props: true 或函数形式能让组件不依赖 $route，便于测试复用。

## Q：如何实现一个虚拟列表？
结论：只渲染可视区域及缓冲区的列表项，用占位高度撑起滚动条，滚动时计算起始索引动态渲染。核心是固定行高时用 scrollTop/行高算索引，不定高需测量缓存偏移。可用 vue-virtual-scroller 等库，或手写监听 scroll + 计算区间。实际场景：上万条数据的表格、聊天记录、日志列表，直接全量渲染会卡顿甚至崩溃。注意滚动节流、缓冲区大小、动态高度测量、键盘和滚动位置保持。

## Q：Vue 中 SSR 的原理和注意事项？
结论：SSR 在服务端把组件渲染成 HTML 字符串返回，客户端再 hydration 激活交互。好处是首屏快、利于 SEO；代价是服务端压力、开发复杂度、生命周期差异。注意服务端没有 window/document，第三方库需判断环境；数据预取要在渲染前完成；避免跨请求状态污染，store 要每次请求新建；hydration 不匹配会报错。实际场景：内容型站点用 Nuxt，后台系统通常不需要 SSR。Vue 3 提供 createSSRApp 和 renderToString。

## Q：Vue 项目如何做单元测试？
结论：常用 Vitest 或 Jest 配 @vue/test-utils，组件测试挂载后断言渲染结果和交互，组合式函数可独立测试。测试原则是测行为不测实现，优先测用户可见的输出和事件。实际场景：表单校验、权限指令、hook 逻辑适合单测；复杂交互可加 Cypress/Playwright 端到端测试。注意 mock 接口和路由，异步更新用 await nextTick 或 flushPromises。覆盖率不是唯一指标，关键路径覆盖更有价值。

## Q：Vue 中 $set 的作用和原理？
结论：$set 用于给 Vue 2 响应式对象新增属性或修改数组索引，触发视图更新。原理是手动调用 defineReactive 把新属性转为响应式，并通知依赖更新。Vue 2 因 Object.defineProperty 只能在初始化时劫持已有属性，新增属性不会被监听，数组索引赋值同理。Vue 3 用 Proxy 后不再需要 $set。实际场景：老项目动态给对象加字段必须用 this.$set 或整体替换对象。面试常追问为何数组 push 能更新而索引赋值不能：Vue 2 重写了数组变异方法。

## Q：Vue 2 中数组响应式是如何处理的？
结论：Vue 2 重写了 push、pop、shift、unshift、splice、sort、reverse 七个变异方法，调用时先执行原方法再通知依赖更新。索引直接赋值和修改 length 无法被拦截，需用 Vue.set 或 splice。原理是 Object.defineProperty 无法监听数组索引变化，只能拦截方法调用。实际场景：arr[0] = x 视图不更新是经典坑。Vue 3 用 Proxy 后所有操作都能拦截，无需特殊处理，这也是迁移时的一个行为差异。

## Q：Vue 中 computed 的缓存原理？
结论：computed 内部维护 dirty 标志和依赖，依赖未变化时直接返回缓存值。首次求值收集依赖并缓存结果，依赖变更时把 dirty 置 true，下次访问才重新计算，同时通知使用它的渲染 effect 更新。Vue 3 中 computed 是惰性 effect。实际场景：模板中多次使用同一计算属性只算一次；计算属性依赖其他计算属性也能正确缓存。注意 computed 不应有副作用，也不要在里面发请求，否则缓存语义会被破坏。

## Q：Vue 中 watch 的 deep 和 immediate 有什么用？
结论：immediate 让 watch 在创建时立即执行一次回调，适合初始化即需要处理的场景；deep 让 watch 深度监听对象内部变化，适合嵌套对象。deep 会递归遍历对象收集依赖，大对象有性能开销，可改用监听具体字段。实际场景：监听表单对象整体变化做草稿保存用 deep，监听路由参数初始化数据用 immediate。Vue 3 中 deep 还可设为数字控制深度。注意 deep 监听数组时也会遍历元素，超大数组慎用。

## Q：Vue 中如何避免内存泄漏？
结论：在组件卸载时清理所有外部引用和副作用。常见泄漏点：定时器、事件监听、WebSocket、全局变量、第三方实例、未取消的请求和订阅。Vue 3 在 onUnmounted 中清理，Vue 2 在 beforeDestroy。实际场景：图表组件销毁时要 dispose 实例，滚动监听要 removeEventListener，轮询要 clearInterval，请求可用 AbortController 取消。keep-alive 组件用 deactivated 暂停副作用。开发时用 devtools 和内存快照排查。

## Q：Vue 3 的 effectScope 有什么用？
结论：effectScope 用于批量管理响应式副作用，把 computed、watch、watchEffect 收集到作用域中，调用 stop 一次性停止全部。它解决组合式函数中副作用分散、难以统一清理的问题。实际场景：封装 hook 时在内部创建 scope，组件卸载时统一停止；也可用于非组件环境管理副作用。onScopeDispose 可在作用域停止时执行清理。面试常追问它与组件生命周期的关系：组件 setup 本身就在一个 scope 中，卸载时自动停止其中的 effect。

## Q：shallowRef 和 ref 的区别及使用场景？
结论：ref 会深度递归代理对象，shallowRef 只代理 .value 的替换，不深度响应内部属性。适合存储大对象、第三方实例、不需要深层响应的数据，避免递归代理的性能开销。实际场景：图表实例、大列表原始数据、只整体替换不修改内部的对象用 shallowRef。注意修改 shallowRef.value 内部属性不会触发更新，必须整体替换。类似还有 shallowReactive、markRaw 用于跳过代理。

## Q：markRaw 的作用是什么？
结论：markRaw 标记对象使其永远不会被转为响应式代理。用于第三方类实例、复杂只读对象、不希望被追踪的数据，避免代理带来的性能损耗和意外行为。实际场景：ECharts 实例、地图实例、富文本编辑器实例存入响应式数据时用 markRaw，否则 Proxy 包装可能导致内部方法异常或性能问题。注意 markRaw 返回原对象，标记不可逆。与 shallowRef 配合使用效果更好。

## Q：Vue 中如何实现动态组件？
结论：用 component 内置组件配合 is 属性，is 可绑定组件名或组件对象，切换时渲染不同组件。配合 keep-alive 可缓存切换状态，配合异步组件可懒加载。实际场景：标签页切换、多步骤表单、根据类型渲染不同卡片。Vue 3 中 is 传组件对象更常见，因为注册名解析在 setup 中不如直接引入直观。注意切换时旧组件会卸载，需要保留状态就用 keep-alive，需要传参用 props 动态绑定。

## Q：异步组件和 defineAsyncComponent 怎么用？
结论：异步组件把组件代码拆分成独立 chunk，首次渲染时才加载，减小首屏体积。Vue 3 用 defineAsyncComponent 包裹动态 import，可配置 loadingComponent、errorComponent、delay、timeout 和重试。实际场景：弹窗、富文本、图表等非首屏组件用异步加载；路由懒加载本质也是异步组件。注意加载失败要有兜底 UI，SSR 中异步组件需在服务端等待解析，Suspense 可统一处理加载态。

## Q：Vue 中 nextTick 和 setTimeout 的区别？
结论：nextTick 基于微任务，在 DOM 更新后、当前宏任务结束前执行；setTimeout 是宏任务，执行更晚。Vue 的 DOM 更新本身在微任务中完成，所以 nextTick 回调能拿到最新 DOM 且时机更早。实际场景：修改数据后立即操作 DOM 用 nextTick；需要等浏览器完成布局绘制或延后到下一轮事件循环用 setTimeout。面试常追问微任务宏任务顺序，以及为何 nextTick 比 setTimeout 快。

## Q：Vue 的 v-once 和 v-memo 有什么用？
结论：v-once 让节点只渲染一次，后续更新跳过，适合纯静态内容；v-memo 接收依赖数组，依赖不变时跳过该子树更新，适合大列表中的行级优化。两者都是渲染优化手段。实际场景：静态页头、版权信息用 v-once；长列表中只有部分行会变化时用 v-memo 减少 diff。注意 v-memo 依赖要写全，漏写会导致该更新时不更新，属于高风险优化，应先用性能分析确认瓶颈再使用。

## Q：Vue Router 中如何实现滚动行为控制？
结论：创建 router 时传 scrollBehavior 函数，返回滚动位置对象，可控制前进后退恢复位置、新页面滚到顶部、锚点定位。函数接收 to、from、savedPosition，savedPosition 在浏览器前进后退时可用。实际场景：列表页跳详情再返回要恢复滚动位置，切换路由要滚到顶部。注意 keep-alive 场景下滚动容器可能是组件内部而非 window，需自行处理；异步内容加载后滚动可能失效，需在数据渲染后手动恢复。