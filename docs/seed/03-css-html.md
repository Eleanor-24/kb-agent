# CSS 与 HTML

## Q：DOCTYPE 的作用是什么？
DOCTYPE 是文档类型声明，用来告诉浏览器以标准模式解析 HTML。它必须位于文档最前面，写在 html 标签之前。HTML5 只需 `<!DOCTYPE html>`，早期 HTML4 需引用 DTD。若缺失或写错，浏览器会进入怪异模式（quirks mode），导致盒模型计算、行高、百分比宽度等行为与标准不一致，从而引发布局错乱。实际开发中应始终保留 HTML5 DOCTYPE，避免兼容性问题。

## Q：HTML5 有哪些新特性？
HTML5 新增了语义化标签（header、nav、article、section、footer 等）、表单增强（新 input 类型如 email、date、number，以及 placeholder、required 等属性）、多媒体标签 audio 和 video、canvas 绘图、SVG 支持、本地存储 localStorage 与 sessionStorage、拖拽 API、地理定位、Web Worker、WebSocket 等。这些特性提升了语义表达、减少了对插件的依赖，并增强了离线与实时能力。实际场景中语义化标签还利于 SEO 和无障碍访问。

## Q：行内元素和块级元素的区别？
块级元素独占一行，可设置宽高和上下 margin，默认宽度撑满父容器，如 div、p、h1。行内元素不换行，宽高由内容决定，设置 width/height 无效，垂直 margin 不生效，如 span、a、strong。行内块 inline-block 兼具两者特点：不换行但可设宽高。实际布局中常通过 display 转换，比如把 a 标签设为 block 以扩大点击区域。理解它们有助于排查“为什么宽高不生效”这类问题。

## Q：CSS 选择器优先级如何计算？
优先级由四部分组成，从高到低为：内联样式、ID 选择器、类/属性/伪类选择器、元素/伪元素选择器。常用权重记法为 (a,b,c,d)，分别对应内联、ID、类、元素的数量，逐位比较。!important 会覆盖普通声明。通配符和继承样式优先级最低。实际场景中应避免滥用 !important 和过深嵌套，优先用低权重选择器便于覆盖。追问常涉及 :not() 内部选择器参与计算、以及层叠顺序与源码顺序的关系。

## Q：盒模型有哪几种，如何切换？
盒模型分为标准盒模型（content-box）和 IE 盒模型（border-box）。标准模型下 width 只含内容区，padding 和 border 额外增加总尺寸；border-box 下 width 包含内容、padding 和 border。通过 box-sizing 属性切换，border-box 更符合直觉，便于布局计算。实际开发中常在全局设置 border-box，避免加 padding 后撑破布局。追问：box-sizing 可继承，通常用通配符统一设置。

## Q：margin 塌陷是什么，如何解决？
margin 塌陷指相邻块级元素的垂直外边距合并，取较大值而非相加；父子元素间也会发生，父元素无 border/padding 时子元素 margin 会“穿透”。解决父子上塌陷可给父元素加 overflow:hidden、border、padding 或触发 BFC。兄弟间塌陷可用 padding 替代 margin，或让其中一个脱离文档流。实际场景中列表间距、卡片间距常遇到，理解 BFC 是根本解法。

## Q：什么是 BFC，有哪些应用？
BFC（块级格式化上下文）是独立渲染区域，内部布局不影响外部。触发方式包括 overflow 非 visible、float、position 为 absolute/fixed、display 为 inline-block/flex/grid/flow-root 等。BFC 特性：内部块垂直排列、外边距不与外部合并、计算高度包含浮动子元素、不与浮动元素重叠。应用场景：清除浮动、防止 margin 塌陷、实现两栏自适应布局、阻止元素被浮动覆盖。flow-root 是专为创建 BFC 设计的无副作用方案。

## Q：如何清除浮动，各方法优劣？
浮动元素脱离文档流，父容器高度塌陷，需清除浮动。方法一：父元素设 overflow:hidden 触发 BFC，简单但可能裁剪溢出内容。方法二：加空元素 clear:both，语义差、多 DOM。方法三：伪元素 ::after 加 clear:both 和 display:table，兼容好、无额外标签，是经典方案。方法四：父元素 display:flow-root，现代推荐，无副作用。实际项目中 flex/grid 布局已很少用浮动，但维护旧代码仍需掌握。

## Q：position 有哪些取值，区别是什么？
static 是默认值，按正常流排列，top/left 无效。relative 相对自身原位置偏移，不脱离文档流，原空间保留。absolute 相对最近的非 static 祖先定位，脱离文档流。fixed 相对视口定位，滚动不动。sticky 在阈值内表现为 relative，超过后表现为 fixed，常用于吸顶导航。实际场景：弹窗用 fixed，下拉菜单用 absolute 配合父级 relative，表头吸顶用 sticky。追问常涉及 absolute 找不到定位祖先时相对初始包含块。

## Q：水平垂直居中有哪些方法？
常见方案：一，flex 布局，父元素 display:flex 加 justify-content:center 和 align-items:center，最通用。二，grid 布局 place-items:center，代码最简。三，绝对定位加 transform:translate(-50%,-50%)，适合未知尺寸。四，绝对定位加 margin:auto 配合 inset:0，需已知或可拉伸尺寸。五，表格单元格 vertical-align:middle 配合 text-align。六，单行文本用 line-height 等于高度。实际选型看兼容性和是否已知尺寸。

## Q：flex 布局中 flex:1 代表什么？
flex 是 flex-grow、flex-shrink、flex-basis 的简写。flex:1 等价于 flex:1 1 0%，即放大比例为 1、允许收缩、基础尺寸为 0。这意味着元素平分剩余空间且忽略自身内容宽度。若写 flex:auto 则为 1 1 auto，基础尺寸取内容宽度。实际场景中做等分布局常用 flex:1，做侧边固定主区自适应常用 flex:1 配合固定宽度侧栏。追问会涉及 flex-basis 与 width 的优先级。

## Q：flex 与 grid 的区别和适用场景？
flex 是一维布局，沿主轴排列，适合行或列方向的分布对齐，如导航栏、卡片内部排列。grid 是二维布局，同时控制行和列，适合整体页面骨架、复杂网格。flex 内容驱动，尺寸由内容撑开；grid 布局驱动，先定义轨道再放内容。实际项目中常用 grid 做页面大框架，flex 做组件内部细节。追问：grid 的 fr 单位、grid-template-areas 命名区域、以及 auto-fit 与 auto-fill 的区别。

## Q：什么是响应式设计，如何实现？
响应式设计让页面在不同设备尺寸下自适应呈现。核心手段：一，设置 viewport meta 标签控制移动端缩放。二，使用媒体查询 @media 按断点应用不同样式。三，采用流式布局，用百分比、fr、flex 替代固定宽度。四，图片用 max-width:100% 自适应，配合 srcset 提供多分辨率。五，使用相对单位 rem、vw 配合根字号缩放。实际采用移动优先策略，先写小屏样式再用 min-width 逐步增强。

## Q：px、em、rem、vw 的区别？
px 是绝对像素单位，不随环境变化。em 相对当前元素或父元素字体大小，嵌套时会层层累积，易失控。rem 相对根元素 html 的字体大小，全局统一，适合做适配方案。vw/vh 相对视口宽高的百分比，1vw 等于视口宽度的 1%。实际移动端适配常用 rem 配合动态设置根字号，或用 vw 直接布局。追问：如何用 rem 实现不同屏幕等比缩放，以及 em 在 padding 中相对自身字号的细节。

## Q：CSS 有哪些隐藏元素的方式，区别？
display:none 完全移除，不占空间、不渲染、不响应事件，会触发重排。visibility:hidden 隐藏但保留占位，不响应事件，触发重绘。opacity:0 透明但占位、可响应事件，常用于配合过渡动画。position 移出视口或 clip-path 裁剪也能隐藏。实际场景：需要动画过渡用 opacity 或 visibility，需要彻底移除用 display:none。追问：visibility 可继承，子元素可设 visible 重新显示，而 display:none 子元素无法单独显示。

## Q：什么是重排和重绘，如何优化？
重排（reflow）是元素几何属性变化导致浏览器重新计算布局；重绘（repaint）是外观变化但不影响布局，如颜色。重排代价更高，且会连带重绘。优化手段：批量修改样式用 class 切换，避免逐条改 style；用 documentFragment 批量插入；脱离文档流后再操作；用 transform 和 opacity 做动画以走合成层；读写分离避免强制同步布局。实际性能优化中，动画优先用 transform 而非 top/left。

## Q：如何实现两栏布局，左侧固定右侧自适应？
方案一：flex，父容器 display:flex，左侧固定宽度，右侧 flex:1。方案二：grid，grid-template-columns 设为固定值加 1fr。方案三：浮动，左侧 float:left 固定宽，右侧 margin-left 等于左宽。方案四：绝对定位，左侧 absolute 固定宽，右侧 margin-left。方案五：BFC，右侧 overflow:hidden 不与浮动重叠。实际推荐 flex 或 grid，代码简洁且无需清除浮动。追问会涉及左右顺序、以及右侧内容超长时的处理。

## Q：CSS 中 link 和 @import 的区别？
两者都能引入外部样式，但 link 是 HTML 标签，@import 是 CSS 语法。link 在页面加载时并行下载，@import 需等所在 CSS 加载解析后才发起请求，可能造成阻塞和闪烁。link 兼容性更好，可被 JS 动态操作，还能引入 RSS 等资源；@import 只能在 CSS 或 style 中使用。实际项目推荐用 link 引入样式。追问：@import 必须写在样式表最前面，否则无效。

## Q：什么是 CSS 预处理器，有哪些优缺点？
CSS 预处理器如 Sass、Less、Stylus，扩展了 CSS 语法，支持变量、嵌套、混入、函数、继承等，编译后生成普通 CSS。优点：提升可维护性、减少重复、支持模块化拆分。缺点：需要构建步骤、增加学习成本、嵌套过深会生成冗余选择器影响性能。现代原生 CSS 已支持变量、嵌套、:is 等，部分场景可替代预处理器。实际项目中大型工程仍常用 Sass 组织样式。

## Q：CSS 变量和 Sass 变量的区别？
CSS 变量是原生自定义属性，以 -- 开头，通过 var() 使用，运行时动态生效，可被 JS 修改，遵循层叠和继承规则，作用域由选择器决定。Sass 变量在编译期替换为固定值，无法运行时改变，作用域是编译时词法作用域。CSS 变量适合主题切换、响应式动态调整；Sass 变量适合编译期常量如颜色表。实际主题方案常用 CSS 变量配合 data-theme 切换，无需重新编译。

## Q：什么是层叠上下文，如何创建？
层叠上下文是决定元素在 Z 轴堆叠顺序的独立环境，内部元素的 z-index 只在该环境内比较。创建方式包括：根元素 html、position 非 static 且 z-index 非 auto、opacity 小于 1、transform/filter/perspective 非 none、will-change 指定相关属性、flex/grid 子项 z-index 非 auto 等。实际场景中常遇到“z-index 设很大仍被遮挡”，多因父级形成了层叠上下文限制了比较范围。排查时需逐层检查祖先。

## Q：z-index 为什么不生效？
z-index 只在定位元素（position 非 static）或 flex/grid 子项等特定条件下生效。若元素是 static，z-index 无效，需先设 position。另外若祖先创建了层叠上下文，子元素的 z-index 只在该上下文内比较，无法越过其他上下文的兄弟。还有父级 overflow 裁剪、opacity 等也会影响视觉层级。实际排查顺序：确认定位、确认祖先层叠上下文、确认没有被裁剪。追问：负 z-index 会排到父级背景之后。

## Q：伪类和伪元素的区别？
伪类用于选择处于特定状态的元素，如 :hover、:focus、:nth-child，选择器仍指向真实元素。伪元素用于创建或选择元素的某部分，如 ::before、::after、::first-line，相当于虚拟元素。语法上伪类单冒号，伪元素推荐双冒号（历史原因单冒号也兼容）。实际场景：::before/::after 常配合 content 做装饰图标、清除浮动；:nth-child 做列表隔行变色。追问：::before 默认是行内元素，需设 content 才显示。

## Q：::before 和 ::after 的 content 有哪些用法？
content 用于向伪元素插入内容，可取值：空字符串用于纯装饰、普通文本、attr() 读取元素属性（如 data 属性）、counter() 生成计数器编号、url() 插入图片。伪元素默认 display:inline，常改为 block 或 absolute 定位。实际场景：用 attr(data-label) 做提示、用 counter 做自动编号目录、用空 content 加背景图做图标。注意 content 生成的内容不可被选中复制（部分浏览器），且不利于无障碍，重要内容应写在 HTML 中。

## Q：如何用 CSS 画三角形？
利用 border 的特性：元素宽高为 0 时，四条边框在中心交汇形成三角形。把不需要的三条边框设为透明，保留的一条设为颜色和宽度，即得指向该方向的三角形。例如 border-left 有颜色、其余透明，得到指向右的三角。实际场景用于下拉箭头、气泡提示尖角。追问：如何画带边框的三角形（用两个叠加三角）、如何用 clip-path 画三角、以及 transform rotate 旋转正方形做箭头的方案。

## Q：如何实现单行和多行文本溢出省略？
单行：设置 overflow:hidden、white-space:nowrap、text-overflow:ellipsis 三个属性配合。多行：使用 -webkit-line-clamp 指定行数，配合 display:-webkit-box、-webkit-box-orient:vertical、overflow:hidden，兼容性较好但属私有属性。多行还可用 max-height 加渐变遮罩模拟，或用 JS 计算截断。实际场景：列表标题单行省略，摘要多行省略。追问：line-clamp 在部分场景需配合固定高度，以及如何判断文本是否溢出（比较 scrollHeight 与 clientHeight）。

## Q：什么是 CSS 继承，哪些属性可继承？
继承指子元素自动获得父元素某些属性的计算值。可继承的通常是文本相关属性：font 系列、color、line-height、text-align、letter-spacing、visibility、cursor 等。盒模型相关如 margin、padding、border、background、width 不继承。可用 inherit 强制继承、initial 重置为初始值、unset 智能重置、revert 回到浏览器默认。实际场景：全局设 color 和 font-family 于 body 即可影响全站，减少重复声明。追问：继承值优先级最低，任何选择器都能覆盖。

## Q：display:none 和 visibility:hidden 对 SEO 和可访问性的影响？
两者内容都不会被用户看到，但 visibility:hidden 元素仍占据布局空间，屏幕阅读器通常也会忽略。display:none 完全移出渲染树。对 SEO 而言，搜索引擎可能降低隐藏内容的权重，若隐藏内容与可见内容差异过大可能被视为作弊，但用于响应式或交互的合理隐藏一般无碍。实际场景：移动端用 display:none 隐藏的导航，应保证有替代入口；重要信息不要仅靠隐藏呈现。追问：如何对屏幕阅读器隐藏但保留布局，可用 clip 方案。

## Q：src 和 href 的区别？
href 是超文本引用，用于 link、a 等，指向与当前文档关联的资源，浏览器会并行下载并保留文档，a 的 href 还参与导航。src 是源，用于 img、script、iframe 等，指向要嵌入文档的资源，浏览器会暂停后续解析去加载（script 尤其明显），加载后替换该位置。实际影响：script 放底部或用 defer/async 避免阻塞；link 引入 CSS 用 href。追问：img 的 srcset 与 sizes 如何配合做响应式图片。

## Q：script 的 defer 和 async 有什么区别？
两者都让脚本异步下载、不阻塞 HTML 解析。区别在执行时机：defer 脚本在文档解析完成后、DOMContentLoaded 之前按顺序执行；async 脚本下载完立即执行，顺序不确定，可能在解析中执行。普通 script 会阻塞解析并立即执行。实际选型：有依赖关系的脚本用 defer 保证顺序；独立第三方脚本如统计用 async。追问：module 脚本默认具有 defer 行为，以及动态插入的 script 默认是 async。

## Q：什么是语义化 HTML，有什么好处？
语义化是使用含义恰当的标签表达内容结构，如用 header、nav、main、article、aside、footer 而非一堆 div。好处：提升可读性和可维护性、利于 SEO 让爬虫理解结构、改善无障碍访问让屏幕阅读器正确导航、便于团队协作。实际场景：页面骨架用语义标签，标题层级 h1 到 h6 按序使用，表单用 label 关联控件。追问：语义化与 div 布局不冲突，视觉样式仍由 CSS 控制。

## Q：label 标签的作用是什么？
label 用于关联表单控件，点击 label 文字即可聚焦或触发对应控件，提升可用性和点击区域。关联方式有两种：用 for 属性指向控件的 id，或把控件嵌套在 label 内部。对复选框和单选框尤其重要，扩大点击范围。无障碍方面，屏幕阅读器会把 label 文本读给控件。实际场景：表单必填项、自定义样式的 checkbox（隐藏原生控件用 label 触发）。追问：for 必须与 id 一致，且 id 需唯一。

## Q：HTML 中 title 和 alt 属性的区别？
alt 是 img 的替代文本，图片无法加载时显示，也是屏幕阅读器朗读的内容，对无障碍和 SEO 关键，装饰性图片应设 alt 为空字符串。title 是全局属性，鼠标悬停时显示提示，也可用于 iframe 等，但不适合承载关键信息，移动端无悬停。实际规范：所有 img 都应有 alt；title 仅作补充说明。追问：alt 为空与缺失 alt 语义不同，缺失会让读屏器朗读文件名。

## Q：meta viewport 的作用是什么？
meta viewport 用于控制移动端页面的视口尺寸和缩放行为。常见设置 width=device-width 让布局宽度等于设备宽度，initial-scale=1 设定初始缩放为 1。不加此标签时，移动浏览器会按约 980px 的虚拟视口渲染再缩放，导致字体过小。实际响应式页面必须加该标签。追问：user-scalable=no 和 maximum-scale 会禁止缩放，影响无障碍，现代规范不推荐；以及 viewport-fit=cover 适配刘海屏。

## Q：HTML 表单如何做前端校验？
可用原生属性：required 必填、type 限定格式（email、number、url）、pattern 正则、min/max/minlength/maxlength 限制范围长度。提交时浏览器自动校验并提示，也可用 JS 调用 checkValidity、setCustomValidity 自定义。原生校验体验统一、无障碍好，但样式定制有限。实际项目常结合 JS 做实时校验和自定义提示。追问：novalidate 可关闭原生校验以便完全自定义；以及 :valid/:invalid 伪类做样式反馈。

## Q：什么是 Web 存储，localStorage 和 sessionStorage 与 cookie 的区别？
三者都可在客户端存数据。localStorage 持久保存，除非手动清除，容量约 5MB，同源共享，不随请求发送。sessionStorage 仅在当前标签页会话内有效，关闭标签即清除。cookie 容量约 4KB，会随每次同源请求自动发送到服务器，可设过期时间和 HttpOnly、Secure 等属性。实际场景：登录态常用 HttpOnly cookie 防 XSS 窃取；主题偏好、草稿用 localStorage；表单临时数据用 sessionStorage。追问：localStorage 同步阻塞、只存字符串需序列化。

## Q：什么是跨域，CORS 如何工作？
跨域指浏览器同源策略限制下，协议、域名、端口任一不同即视为跨域，限制脚本读取响应。CORS 是服务端通过响应头授权跨域的机制。简单请求直接发送并检查 Access-Control-Allow-Origin；非简单请求（自定义头、PUT 等）先发 OPTIONS 预检，服务端返回允许的方法和头，通过后才发真实请求。带凭证请求需服务端设 Allow-Credentials 且 Origin 不能为通配符。实际开发中前端配代理或后端配 CORS 头解决。

## Q：什么是 CSS 硬件加速，有什么副作用？
硬件加速指让浏览器把某些元素的渲染交给 GPU 合成，减轻主线程压力。常见触发方式：transform 的 3D 变换、will-change:transform、opacity 动画、filter 等，会创建合成层。优点是动画流畅。副作用：每个合成层占用显存，层过多导致内存暴涨和页面卡顿；可能引发文字模糊；层提升还可能改变层叠顺序。实际使用应克制，只对真正做动画的元素加 will-change，动画结束移除。

## Q：will-change 的作用和使用注意事项？
will-change 提前告知浏览器元素将要变化的属性，让浏览器预先优化（如提升为合成层），减少动画开始时的卡顿。取值如 transform、opacity、scroll-position。注意事项：不可滥用，每个声明都可能消耗内存；应在交互前添加、结束后移除；不要给大量元素同时设置；不要用它替代正常的性能优化。实际场景：悬停触发的动画可在 hover 时加 will-change，或在 JS 中动态增删。追问：它只是提示，浏览器可忽略。

## Q：CSS 动画 transition 和 animation 的区别？
transition 是过渡，需属性值发生变化（如 hover）才触发，只能定义起止两态，适合简单交互反馈。animation 配合 @keyframes 可定义多关键帧、自动播放、循环、方向、延迟等，适合复杂或自动动画。transition 不可循环，animation 可 infinite。性能上两者对 transform/opacity 都较友好。实际场景：按钮悬停变色用 transition，加载旋转图标用 animation。追问：animation-fill-mode 控制动画结束后保持哪一帧样式。

## Q：如何用 CSS 实现一个 loading 动画？
常见做法：用 @keyframes 定义旋转，元素设 border 为灰色圆环、其中一边设为高亮色，配合 border-radius:50% 形成缺口圆环，animation 设 rotate 360 度、linear、infinite 持续旋转。也可用多个小圆点做跳动或缩放动画，或用 SVG 描边动画。性能上优先动画 transform 和 opacity。实际场景：按钮提交后显示 spinner，注意配合 prefers-reduced-motion 为敏感用户减少动画。追问：如何让动画在页面隐藏时暂停以省电。

## Q：什么是 CSS 模块化和命名规范？
CSS 模块化是把样式按组件或功能拆分，避免全局污染和冲突。方案包括：BEM 命名（block__element--modifier）明确层级关系；CSS Modules 在构建时把类名哈希化实现局部作用域；CSS-in-JS 把样式写进组件；Shadow DOM 原生隔离。命名规范目标是可读、可预测、低耦合。实际项目常用 BEM 配合预处理器，或组件框架内的 scoped 样式。追问：BEM 的缺点类名冗长，可用简写或工具生成。

## Q：什么是 CSS 中的包含块？
包含块是元素定位和百分比尺寸计算的参照矩形。普通流元素的包含块是最近的块级祖先的内容区；绝对定位元素的包含块是最近的非 static 定位祖先的 padding 区，若无则相对初始包含块（视口）；固定定位相对视口。百分比宽度相对包含块宽度，百分比高度需包含块有确定高度。实际场景：absolute 元素 top:50% 相对定位祖先计算，排查“百分比高度无效”时要检查祖先高度是否确定。

## Q：如何实现一个自适应的正方形？
方案一：利用 padding 百分比相对宽度计算，设 padding-top:100% 撑出高度，子元素绝对定位填满。方案二：aspect-ratio:1/1，现代浏览器原生支持，最简洁。方案三：用 vw 单位，宽高都设相同 vw。方案四：grid 布局配合 aspect-ratio。实际推荐 aspect-ratio，兼容性已很好。追问：aspect-ratio 与固定宽高同时设置时的优先级，以及它在图片占位防抖动中的应用。

## Q：CSS 中百分比高度的失效原因？
百分比高度要生效，其包含块必须有确定的高度。若父元素高度由内容撑开（auto），子元素百分比高度无法计算，浏览器按 auto 处理。解决：给祖先链逐级设确定高度（如 html、body 设 100%），或用 vh 单位，或用 flex/grid 让子项拉伸，或用绝对定位填满。实际场景：做全屏布局时常见。追问：百分比 margin 和 padding 无论方向都相对包含块宽度计算，这是规范特例。

## Q：什么是 CSS 中的替换元素？
替换元素的内容由外部资源决定，不受 CSS 直接控制其内部渲染，如 img、video、iframe、input、textarea、select。它们的宽高有内在尺寸，可像块级元素一样设宽高。非替换元素如 div、span 内容由 CSS 渲染。理解替换元素有助于排查 img 的基线对齐、object-fit 行为。实际场景：img 默认是 inline 替换元素，底部会有基线空隙，设 display:block 或 vertical-align 可消除。追问：object-fit 控制替换内容如何填充盒子。

## Q：如何做移动端 1px 边框？
移动端 devicePixelRatio 大于 1，CSS 的 1px 在物理上占多个像素，显得粗。解决方案：一，用 transform:scaleY(0.5) 配合伪元素画边框，通过缩放实现半像素。二，用媒体查询按 dpr 设置不同缩放。三，用 box-shadow 模拟细线。四，用 0.5px（部分安卓不支持）。五，用 SVG 或 border-image。实际项目常用伪元素加 transform 方案，兼容性和效果较平衡。追问：dpr 为 3 时需 scale 到 1/3。

## Q：什么是 CSS 中的 @media 和媒体查询断点如何设计？
@media 用于根据设备特性（宽度、高度、方向、分辨率、 prefers-color-scheme 等）应用不同样式，是实现响应式的核心。断点设计应基于内容而非固定设备，常见断点如 576、768、992、1200 对应不同布局变化点。推荐移动优先，用 min-width 逐级增强，减少覆盖。实际场景：小屏单列、中屏两列、大屏三列。追问：容器查询 @container 可按父容器尺寸响应，比媒体查询更组件化。

## Q：什么是 CSS 中的 :is、:where、:has？
:is 和 :where 都接受选择器列表，简化重复书写，区别是 :where 优先级恒为 0，便于被覆盖；:is 取列表中最高的优先级。:has 是父选择器，根据后代或兄弟是否匹配来选中元素，如选中包含图片的卡片。实际场景：:where 用于重置样式避免权重过高，:has 实现表单状态联动、布局条件切换。追问：:has 曾长期兼容性差，现主流浏览器已支持，但需注意性能。

## Q：什么是 CSS 容器查询？
容器查询允许组件根据其父容器尺寸而非视口尺寸应用样式，需先用 container-type 声明容器（如 inline-size），再用 @container 写规则。它解决了媒体查询在组件复用时无法感知自身可用宽度的问题，是组件化响应式的关键。实际场景：同一个卡片组件放在侧栏和主区自动切换布局。追问：container-type 会创建包含块并可能影响尺寸计算；容器查询单位 cqw、cqh 也可用。

## Q：什么是 CSS 中的逻辑属性？
逻辑属性用方向和书写模式相关的概念替代物理方向，如用 margin-inline-start 替代 margin-left，用 padding-block 替代 padding-top/bottom，用 inset-inline 替代 left/right。它们会随 writing-mode 和 direction 自动映射到对应物理边。优势是支持多语言和竖排布局，国际化友好。实际场景：做 RTL（从右到左）语言适配时无需重写样式。追问：border-inline、inline-size 等也属逻辑属性体系。

## Q：如何排查和优化页面渲染性能？
排查：用 DevTools 的 Performance 面板录制，查看帧率、长任务、强制同步布局；用 Rendering 面板开启 Paint flashing 和 Layer borders 看重绘与合成层；用 Lighthouse 打分。优化：减少重排重绘，动画只用 transform 和 opacity；避免频繁读写布局属性造成布局抖动；用 content-visibility 延迟渲染屏外内容；压缩图片、用现代格式；减少阻塞资源。实际优化应基于测量数据，先定位瓶颈再改。追问：如何识别布局抖动（layout thrashing）。