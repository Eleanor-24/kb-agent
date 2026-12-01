# CSS 与 HTML

## Q：BFC 是什么？解决什么问题？

块级格式化上下文——一块独立的渲染区域，里面的布局不影响外面。触发方式：overflow 非 visible、float、position absolute/fixed、display inline-block 等。解决三个经典问题：外边距重叠（margin 折叠，包一层 BFC 隔开）、清除浮动（父元素高度塌陷，父建 BFC 包住浮动子元素）、两栏自适应（文字侧建 BFC 不让浮动元素侵入）。核心记忆点：BFC 不和浮动元素重叠、内部 margin 不外溢。

## Q：flex: 1 是什么意思？

是三个属性的缩写：flex-grow: 1; flex-shrink: 1; flex-basis: 0%——允许放大占满剩余空间、允许压缩、基准宽度 0，所以多个 flex:1 的子项是均分的。单独写 flex-grow: 1 不一样，basis 默认 auto，分的是"剩余空间"而不是总宽。水平垂直居中：容器 display:flex + justify-content:center + align-items:center 两行搞定。一维用 flex、二维网格用 grid；表单布局 grid-template-columns: repeat(auto-fill, minmax(...)) 一行搞定响应式。

## Q：盒模型是什么？box-sizing 有什么区别？

标准盒模型 width 只含 content；IE 盒模型 width 含 content+padding+border。box-sizing: border-box 让 width 包含 padding 和 border——写布局时几乎全用 border-box，不然加 padding 后宽度膨胀难以预估。盒模型计算：实际占位 = width/height + padding + border + margin（标准模型下）。

## Q：选择器优先级怎么算？

从高到低：!important > 内联 style > id 选择器 > class/属性/伪类 > 元素/伪元素。优先级数值化：id 计百位、class 计十位、元素计个位，比较后高的赢；同级后者覆盖前者。通配符和继承没有优先级。实战原则：少用 id 和 !important，靠层级和顺序控制，避免军备竞赛。

> AI生成
