# TypeScript

## Q：TypeScript 和 JavaScript 的核心区别是什么？
TypeScript 是 JavaScript 的超集，核心区别在于增加了静态类型系统并在编译期做类型检查。它在 JS 语法基础上扩展了类型注解、接口、泛型、枚举等特性，最终通过 tsc 编译为纯 JavaScript 运行。实际价值在于：一是把大量运行时才暴露的类型错误提前到编码和编译阶段，二是类型即文档，提升 IDE 补全、重构和团队协作效率。需要注意类型只在编译期存在，运行时会被擦除，所以 TS 不能替代运行时校验，接口数据仍需 schema 校验。

## Q：any、unknown 和 never 有什么区别？
三者定位完全不同：any 关闭类型检查，unknown 是类型安全的顶层类型，never 表示不可能存在的值。any 可以任意读写、任意赋值，会污染类型链；unknown 只能赋值给 any 或 unknown，使用前必须通过 typeof、instanceof 或类型守卫收窄，适合接收外部不可信输入。never 是所有类型的子类型，常见于永不返回的函数（抛错、死循环）和穷尽检查的 default 分支。实践中应尽量避免 any，用 unknown 处理未知数据，用 never 做 switch 完备性校验。

## Q：interface 和 type 有什么区别，如何选择？
两者多数场景可互换，核心差异在扩展能力和语义。interface 支持声明合并（同名自动合并）、可被 class implements、extends 继承更自然，适合描述对象结构和对外 API；type 能表达联合类型、交叉类型、条件类型、映射类型、元组等，能力更广但不可重复声明。选择建议：描述对象形状、需要扩展或声明合并时用 interface；需要联合、工具类型组合、函数类型别名时用 type。团队统一约定比争论优劣更重要。

## Q：什么是类型断言，as 和尖括号写法有何区别？
类型断言是告诉编译器“我知道这个值的类型”，只影响编译期类型推断，不做任何运行时转换。两种写法：值 as 类型 和 <类型>值。后者在 .tsx 文件中会与 JSX 语法冲突，因此 React 项目统一用 as。断言不会改变实际数据，若断言错误运行时会出问题，所以应优先用类型守卫收窄而非强行断言。双重断言 as unknown as T 可用于不兼容类型转换，但属于危险操作，通常意味着类型设计有问题。

## Q：类型守卫有哪些实现方式？
类型守卫是在运行时判断并让 TS 收窄类型的机制。常见方式：typeof 判断原始类型、instanceof 判断类实例、in 判断属性存在、字面量相等判断、以及自定义守卫函数（返回值为 param is T 的函数）。自定义守卫最灵活，适合复杂业务对象判别，如 isUser(x): x is User。还可使用断言函数 asserts x is T。类型守卫的价值在于用运行时检查换取编译期精确类型，避免滥用 as，是处理联合类型最推荐的手段。

## Q：泛型的作用是什么，举一个典型使用场景？
泛型让类型像参数一样被传入，实现类型复用且不丢失类型信息。核心价值是“输入输出类型关联”：例如 function identity<T>(x: T): T 能保证返回值与入参同类型，而用 any 会丢失信息。典型场景包括：封装请求函数 request<T>(url): Promise<T>、通用数据结构 Stack<T>、工具类型 Partial<T>、React 组件 props 泛型、以及约束泛型 extends 限定范围（如 T extends { id: number }）。泛型是 TS 类型编程的基础，配合条件类型可实现复杂类型推导。

## Q：泛型约束 extends 有什么用？
extends 在泛型中用于限制类型参数必须满足的条件，让泛型内部能安全访问特定属性。例如 T extends { length: number } 后，函数体内可访问 arg.length。它还用于条件类型中做类型分配判断，如 T extends string ? A : B。常见追问：extends 在条件类型里是结构兼容判断而非继承关系；配合 keyof 可实现 K extends keyof T 的安全索引访问。合理约束能提升类型安全与 IDE 提示，过度约束则降低复用性。

## Q：keyof 和 typeof 在类型层面怎么用？
keyof 取对象类型的键组成的联合类型，typeof 取值的类型。二者常组合使用：先 const obj = {...}，再用 keyof typeof obj 得到键联合，实现配置对象与类型联动。典型场景是封装 get 函数 get<T, K extends keyof T>(obj: T, key: K): T[K]，保证键合法且返回类型精确。注意 typeof 在类型位置是类型查询操作符，与运行时 typeof 判断不同。索引访问类型 T[K] 常与 keyof 搭配，是构建类型安全工具函数的基础。

## Q：什么是联合类型和交叉类型？
联合类型 A | B 表示“是 A 或 B 之一”，取值需收窄后才能访问特有属性，常用于状态、可空值、多形态数据。交叉类型 A & B 表示“同时是 A 和 B”，合并所有成员，常用于混入（mixin）和组合多个接口。关键区别：联合是“或”，交叉是“且”。实际场景：联合用于 API 返回的多种结果形态，交叉用于给组件 props 叠加公共属性。注意交叉同名属性类型会取交集，冲突时可能变 never，需谨慎。

## Q：可选属性 ? 和可选链 ?. 有什么区别？
可选属性是类型层面的声明，表示该属性可能存在也可能不存在，类型为 T | undefined；可选链是运行时的安全访问语法，遇到 null/undefined 短路返回 undefined。前者影响类型检查，后者影响运行行为。实际开发中二者常配合：接口字段声明为可选，访问时用可选链防止运行时报错。注意可选属性与显式 undefined 在 exactOptionalPropertyTypes 下语义不同，开启该选项后二者不等价，这是高级追问点。

## Q：readonly 和 Readonly 有什么区别？
readonly 是修饰符，用于属性、数组、元组，禁止重新赋值；Readonly<T> 是内置工具类型，把对象所有属性变为只读。readonly 只做编译期约束，运行时仍可被修改（除非 Object.freeze）。readonly 数组不能 push/pop，但元素本身若为对象仍可改其属性，属于浅只读。实际场景：函数参数用 readonly T[] 表明不修改入参，配置对象用 Readonly 防止误改。深层只读需自定义 DeepReadonly 递归映射类型。

## Q：枚举 enum 有什么坑，为什么很多团队禁用？
enum 会生成运行时对象，带来额外体积和 tree-shaking 问题，且数字枚举有反向映射、行为不直观。const enum 虽被内联但受 isolatedModules 限制，跨模块使用易出问题。字符串枚举无反向映射但仍产生运行时代码。很多团队改用 as const 对象加 typeof 派生联合类型，既能获得字面量类型又保留纯 JS 语义、便于 tree-shaking。若使用 enum，建议只用字符串枚举并明确团队规范。这是考察对编译产物理解的高频追问。

## Q：什么是声明文件 .d.ts，如何为第三方库补充类型？
.d.ts 是只含类型声明的文件，不产生运行时代码，用于描述 JS 模块的类型。为无类型库补充类型有三种方式：安装 @types/xxx；在项目内建 types 目录写 declare module 'xxx' 声明；或用 declare global 扩展全局类型。模块声明中可用 export 描述导出形状。注意 declare module 的通配符声明（如 '*.css'）常用于资源导入。类型声明需与 tsconfig 的 typeRoots、include 配合，否则不生效。

## Q：tsconfig 中 strict 系列有哪些关键选项？
strict 是一组严格检查的开关集合，开启后包含 strictNullChecks、strictFunctionTypes、strictBindCallApply、noImplicitAny、noImplicitThis 等。最关键的是 strictNullChecks：让 null/undefined 不再隐式赋给所有类型，是类型安全的基础。noImplicitAny 禁止隐式 any。strictFunctionTypes 对函数参数做逆变检查。新项目应默认开启 strict；老项目迁移可逐项开启，先开 strictNullChecks 收益最大。追问常涉及 strict 与各子选项的覆盖关系。

## Q：strictNullChecks 开启后带来哪些变化？
开启后 null 和 undefined 成为独立类型，不再默认属于所有类型，必须显式用 T | null 或 T | undefined 表达可空。好处是编译器强制处理空值分支，大幅减少 “Cannot read property of undefined” 类运行时错误。代价是迁移成本：大量旧代码需补空值判断或可选链。实际开发中配合可选链、空值合并 ??、非空断言 ! 使用。注意非空断言是逃逸手段，滥用会抵消该选项价值，应优先用守卫和默认值。

## Q：什么是类型收窄（narrowing），有哪些触发方式？
类型收窄是 TS 根据控制流分析把宽类型缩小为更精确类型的过程。触发方式包括：typeof、instanceof、in 操作符、字面量相等比较、真值判断、自定义类型守卫、断言函数、可辨识联合的 discriminant 字段 switch、以及赋值和控制流（if/return 后的剩余类型）。收窄让联合类型在分支内可安全访问特有成员。理解收窄有助于写出无需断言的类型安全代码，也是排查“属性不存在”报错的关键。

## Q：可辨识联合（discriminated union）是什么，有什么用？
可辨识联合是给联合类型每个成员加一个公共字面量字段（discriminant），TS 通过该字段自动收窄到具体成员。例如状态类型 { type: 'loading' } | { type: 'success', data: T } | { type: 'error', error: E }。优势是：switch 该字段后各分支类型精确、访问成员安全、配合 never 可做穷尽检查。它是建模状态机、API 响应、Redux action 的推荐方式，比可选字段堆叠更安全。追问常涉及如何用 default: assertNever 保证新增成员不漏处理。

## Q：工具类型 Partial、Required、Pick、Omit 怎么用？
这四个都是基于映射类型的内置工具类型。Partial<T> 把所有属性变可选，常用于更新接口的 patch 参数；Required<T> 相反变必填；Pick<T, K> 挑选指定键组成新类型；Omit<T, K> 排除指定键。典型组合：更新 DTO 用 Partial<Pick<User, 'name'|'age'>>，创建时排除 id 用 Omit<User, 'id'>。它们都保持原类型结构且不产生运行时代码。追问常要求手写实现，考察映射类型与 keyof 的掌握。

## Q：Record 和索引签名有什么区别？
Record<K, T> 是映射类型，把键集合 K 映射为值类型 T，键通常是联合字面量或 string/number/symbol；索引签名 [key: string]: T 直接声明任意字符串键对应 T。区别在于：Record 的键可以是有限联合，能精确约束合法键；索引签名键范围更宽、无法列举。实际场景：配置表用 Record<'a'|'b', Config> 获得精确键提示；动态字典用索引签名。注意索引签名要求所有属性兼容值类型，混用易报错。

## Q：映射类型是什么，如何实现一个自定义工具类型？
映射类型通过遍历键的联合并转换属性来批量生成类型，语法类似 { [K in keyof T]: ... }。它可结合 readonly、? 修饰符增删，用 + 或 - 控制。例如实现 MyPartial：{ [K in keyof T]?: T[K] }；实现只读：加 readonly。还可配合 as 做键重映射（TS 4.1+），如把键转大写。映射类型是大量内置工具类型的底层机制，理解它能写出贴合业务的类型工具，也是高级类型题的核心考点。

## Q：条件类型和 infer 怎么配合使用？
条件类型形如 T extends U ? X : Y，根据类型兼容关系分支；infer 在 extends 子句中声明待推断的类型变量。经典用法：提取函数返回类型 ReturnType 用 T extends (...args: any) => infer R ? R : never；提取数组元素类型 T extends (infer E)[] ? E : E。infer 还可配合多个位置、递归实现复杂推导。注意条件类型对联合类型有分配律（裸类型参数会分发），可用 [T] extends [U] 阻止分发。这是类型编程高频难点。

## Q：什么是分布式条件类型（distributive conditional types）？
当条件类型作用于裸类型参数且传入联合类型时，会对联合每个成员分别求值再合并，这就是分布式条件类型。例如 Exclude<T, U> = T extends U ? never : T，正是靠分发实现过滤。分发只发生在类型参数是“裸”的时候，若包成 [T] extends [U] 则不分发。实际影响：写工具类型时若不想分发需显式包裹；想利用分发可简化联合处理。这是区分中级与高级 TS 掌握度的典型题。

## Q：如何手写实现 Exclude、Extract、NonNullable？
三者都基于分布式条件类型。Exclude<T, U>：T extends U ? never : T，从 T 中剔除可赋给 U 的成员。Extract<T, U>：T extends U ? T : never，保留可赋给 U 的成员。NonNullable<T>：T extends null | undefined ? never : T，剔除空值。它们的共同点是利用裸类型参数的分发特性逐个处理联合成员。面试常要求现场手写并解释为何能过滤联合，以及分发条件。掌握后可进一步推导 Omit、ReturnType 等实现。

## Q：Omit 是如何实现的，有什么局限？
Omit<T, K> 的实现是 Pick<T, Exclude<keyof T, K>>：先用 Exclude 从键联合中剔除 K，再用 Pick 挑选剩余键。局限有两点：一是它不校验 K 是否真属于 keyof T，传入不存在的键不会报错；二是对联合类型做 Omit 时结果不符合直觉（不会逐成员分发），需要自定义 DistributiveOmit。实际场景中若要严格约束 K，可自定义 OmitStrict<T, K extends keyof T>。这是考察工具类型原理与边界的高频追问。

## Q：unknown 与 any 在函数参数中如何选择？
优先用 unknown。any 会让函数内部对参数的任何操作都通过检查，错误被推迟到运行时；unknown 强制你在使用前收窄类型，把不安全操作显式化。典型场景：封装日志、错误处理、解析外部 JSON 时参数用 unknown，内部用 typeof/守卫判断后再用。若确实需要任意操作且能保证安全，才用 any 并加注释。团队规范通常禁止隐式 any、限制显式 any，用 ESLint 的 no-explicit-any 约束。

## Q：函数重载在 TS 中如何声明，有什么注意点？
函数重载通过多个只含签名的声明加一个实现签名来表达“同一函数多种调用形态”。调用时按声明顺序匹配第一个兼容签名，因此更具体的签名应放前面。实现签名对外不可见，参数需兼容所有重载。注意：重载声明之间必须有差异，否则无意义；箭头函数无法直接写重载，需用接口或类型交叉。实际场景：参数个数或类型不同返回不同结果的工具函数。也可用联合类型加条件类型替代重载，减少声明冗余。

## Q：this 类型和 ThisType 有什么用？
TS 函数可声明 this 参数（fake this）来约束调用上下文，如 function f(this: Window)。ThisType<T> 是编译器内置标记，用于在对象字面量中指定方法内 this 的类型，常见于 Vue 2 的 Options API 类型推导和链式调用库。它本身不改变运行时，只影响类型检查。实际场景：编写需要上下文绑定的工具库、mixin 模式。注意 this 参数必须放在参数列表首位，且不会出现在生成的 JS 中。

## Q：抽象类 abstract 和接口有什么区别？
抽象类是不能直接实例化的类，可包含实现代码和抽象成员，子类必须实现抽象成员；接口只描述结构，无实现（除默认外）。关键区别：类只能单继承抽象类，但可实现多个接口；抽象类可含构造函数、访问修饰符、具体方法，接口不能。选择上：需要共享实现和状态用抽象类，只约定契约用接口。实际场景：框架基类常用抽象类提供模板方法，跨层契约用接口。TS 中接口更利于解耦和测试 mock。

## Q：访问修饰符 public、private、protected 有何区别，编译后还在吗？
public 默认公开，private 仅类内可访问，protected 类内及子类可访问。它们只在编译期做检查，编译为 JS 后会被擦除，运行时并无真正私有。若需运行时私有，用 # 私有字段（ES 原生）。private 与 # 的区别：前者是类型层面，后者是运行时硬私有且不能通过索引绕过。实际开发中 private 用于表达封装意图，配合 readonly 约束不可变。追问常涉及 private 能否被结构化类型绕过——可以，因为 TS 是结构类型系统。

## Q：TS 是结构化类型还是名义类型，有什么影响？
TS 采用结构化类型系统（鸭子类型），只要结构兼容就视为兼容，而非依赖类型名称或继承关系。影响：两个不同接口若有相同成员可互相赋值；class 的 private/protected 成员会引入名义性，只有同源类才兼容。实际开发中这意味着“形状匹配”即可，利于解耦和 mock，但也可能因结构巧合导致误赋值。理解这一点有助于解释为何某些看似无关的类型能赋值，以及为何私有字段会破坏兼容。

## Q：如何给 window 或全局对象扩展自定义属性？
有三种方式：在 .d.ts 中用 declare global { interface Window { xxx: T } } 扩展；或用 declare const 声明全局变量；或在模块内 declare global 并确保文件是模块（含 import/export）。注意 interface Window 的声明合并会自动生效，无需导入。实际场景：挂载第三方 SDK、注入环境变量。要避免污染，建议集中在 types/global.d.ts 管理，并在 tsconfig 的 include 中覆盖。追问常涉及 declare global 与 declare module 的区别。

## Q：模块解析 moduleResolution 有哪些常见取值？
常见取值 node（经典 Node 解析）、node16/nodenext（支持 package.json exports 和 ESM 语义）、bundler（面向打包器，允许省略扩展名）。选择取决于运行时和构建工具：Node ESM 项目用 node16/nodenext，Vite/webpack 项目用 bundler。它影响 import 路径解析、扩展名要求和类型查找。配置错误会导致“找不到模块”或类型不匹配。实际项目中还需配合 module、target、esModuleInterop 一起设置，是 tsconfig 排查问题的高频区域。

## Q：esModuleInterop 和 allowSyntheticDefaultImports 的作用？
esModuleInterop 开启后允许以默认导入方式引入 CommonJS 模块，并生成兼容的运行时辅助代码，解决 import React from 'react' 在 CJS 下的互操作问题。allowSyntheticDefaultImports 只影响类型检查、不生成运行时辅助，通常由前者隐含开启。实际影响：不开 esModuleInterop 时 CJS 模块需用 import * as 形式。现代项目一般开启 esModuleInterop。追问常涉及它与 module 设置、打包器行为的配合。

## Q：什么是类型擦除，const enum 和普通 enum 编译后有何不同？
类型擦除指 TS 编译后删除所有类型注解、接口、类型别名，只保留 JS 运行代码。普通 enum 会生成真实对象（含双向映射），const enum 则在编译期被内联为字面量、不生成对象。但 const enum 在 isolatedModules 或 Babel 转译下不可用，因为跨文件内联需要类型信息。实际影响：enum 会增加产物体积、影响 tree-shaking；const enum 有兼容限制。这也是很多团队改用 as const 对象的原因。

## Q：satisfies 操作符解决了什么问题？
satisfies（TS 4.9+）在保持字面量精确类型的同时校验其满足某类型约束。此前用类型注解会拓宽类型（丢失字面量），用 as 又跳过校验。satisfies 让你既得到校验又保留最窄推断，例如配置对象既符合 Config 约束、键又保持字面量以便后续索引。实际场景：主题配置、路由表、常量映射。它不改变运行时。追问常对比 satisfies 与 as、类型注解三者在类型收窄和校验上的差异。

## Q：模板字面量类型有什么用？
模板字面量类型用反引号在类型层拼接字符串，可结合联合类型和 infer 生成或解析字符串模式。常见用途：约束事件名 on${Capitalize<K>}、生成 CSS 单位类型、路由参数解析、把联合组合成笛卡尔积。配合内置的 Uppercase、Lowercase、Capitalize、Uncapitalize 做大小写变换。它还能用 infer 在条件类型中提取子串。实际场景：类型安全的事件系统、i18n key 校验。注意组合爆炸会拖慢编译，需控制规模。

## Q：如何用类型系统实现“至少一个属性必填”？
常见方案是联合多个工具类型：type AtLeastOne<T, K extends keyof T = keyof T> = { [P in K]: Required<Pick<T, P>> & Partial<Omit<T, P>> }[K]。原理是用映射遍历每个键，构造“该键必填、其余可选”的成员，再取联合，从而保证至少有一个键存在。类似还有“互斥属性”用 never 排除。实际场景：配置项要求二选一、表单校验规则。这是类型编程进阶题，考察映射、Pick/Omit、索引访问和联合的综合运用。

## Q：类型编程中如何做递归类型，有什么风险？
递归类型指类型定义引用自身，用于处理嵌套结构，如 DeepReadonly、树形结构、路径类型、JSON 类型。实现方式是条件类型中递归调用自身并对数组/对象分支处理。风险主要是：过深递归触发 “Type instantiation is excessively deep” 编译错误、显著拖慢编译、复杂类型降低可读性。实践中应限制递归深度（如用计数器元组）、避免在大型联合上递归、必要时降级为宽松类型。这是高级 TS 面试常考的性能与边界意识。

## Q：如何为函数式组件或普通函数标注返回类型？
函数返回类型应显式标注，尤其是导出函数和公共 API，避免推断漂移导致调用方类型意外变化。普通函数直接写 function f(): T。异步函数标注 Promise<T>。React 函数组件可用 React.FC<P>（但社区有争议，因其隐含 children 和返回类型固定），更推荐直接标注 (props: P) => JSX.Element 或返回 ReactNode。实际建议：内部简单函数可依赖推断，对外接口显式标注，保证契约稳定。追问常涉及 FC 的优缺点。

## Q：什么是类型谓词（type predicate），asserts 断言函数有何不同？
类型谓词是返回 boolean 且返回类型写为 param is T 的函数，调用后 TS 在 true 分支收窄 param 为 T。asserts 断言函数返回 void 且返回类型写为 asserts param is T，表示“若函数正常返回则 param 一定是 T”，否则抛错，调用后后续代码直接收窄。区别：谓词用于条件分支，断言函数用于“失败即抛错”的校验场景。实际场景：参数校验库、运行时 schema 校验。注意断言函数要求显式类型标注，不能用箭头简写推断。

## Q：tsconfig 中 target、lib、module 分别控制什么？
target 决定编译输出的 JS 语法版本（如 ES2017 会降级可选链）；lib 指定可用的内置类型库（如 DOM、ES2020），影响类型检查而非输出；module 决定模块语法形式（CommonJS、ESNext 等）。三者需协调：target 低但用新 API 时要补 lib 或 polyfill；module 要与运行环境匹配。实际排错中，“找不到 Promise” 多是 lib 未含 ES2015，“require 未定义” 多是 module/types 配置问题。理解三者分工是配置 tsconfig 的基础。

## Q：如何处理第三方库类型缺失或类型错误？
优先安装 @types/包名。若无官方类型，可在项目中建 shims.d.ts 用 declare module '包名' 声明最小类型，或写更精确的模块声明。类型报错但库可用时，可用 // @ts-expect-error 局部抑制（优于 @ts-ignore，因为它要求确实有错）。还可用 skipLibCheck 跳过 node_modules 的 .d.ts 检查以加速编译。实际建议：最小声明 + 逐步补全，避免全局 any 污染；把 shim 集中在 types 目录统一管理。

## Q：unknown 在 catch 子句中的最佳实践是什么？
TS 4.4+ 默认把 catch 变量类型设为 unknown（useUnknownInCatchVariables，strict 下开启），因为抛出的不一定是 Error。最佳实践：先判断 instanceof Error 再用 message/stack，否则做兜底处理（如 String(err) 或序列化）。不要直接 as Error，因为可能是字符串或任意值。封装统一错误处理函数时，入参用 unknown，内部收窄。这与 any 的旧行为对比是高频追问，体现对类型安全和运行时健壮性的理解。

## Q：如何实现类型安全的 EventEmitter 或事件映射？
核心是用事件名到参数类型的映射接口，再让 on/emit 泛型约束在键上。例如定义 Events { foo: [a: number]; bar: [] }，on<K extends keyof Events>(k: K, fn: (...args: Events[K]) => void)，emit 同理。这样事件名和回调参数都被精确校验，拼错或参数不符会编译报错。实际场景：组件通信、状态管理、SDK 事件系统。追问常涉及如何约束 once、off 的类型，以及如何处理通配符事件，考察泛型、索引访问和元组的综合运用。

## Q：类型兼容性中协变、逆变、双变体现在哪里？
TS 中对象和数组属性是协变的（子类型可赋给父类型），函数参数在 strictFunctionTypes 下是逆变的（参数更宽的函数可赋给参数更窄的），方法声明默认双变（bivariant）以兼容旧代码。逆变意味着 (a: Animal)=>void 可赋给 (a: Dog)=>void，反之不行，因为要保证调用安全。实际影响：回调参数类型、事件处理器赋值时的兼容判断。理解变性能解释“为何某些函数赋值报错”，是高级类型题。

## Q：如何用 TS 描述一个深度只读、深度可选的类型？
深度只读需递归映射：DeepReadonly<T> = { readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K] }，并对数组、函数、Map 等特殊处理避免误递归。深度可选类似，递归加 ?。难点在于：要排除函数（否则破坏可调用性）、处理数组和元组、避免循环引用导致无限递归。实际场景：冻结配置、不可变状态。实现时通常加判断 T extends Function ? T : ...，并考虑用深度计数器防止爆栈。

## Q：declare module 和 declare global 有什么区别？
declare module 'x' 用于声明某个模块的形状，作用域是该模块，常用于给无类型第三方库补类型或声明资源模块（如 '*.svg'）。declare global 用于在模块文件中扩展全局作用域（Window、全局变量、全局接口），必须写在模块内（文件含 import/export）。二者常配合：在 d.ts 里 declare module 描述库，用 declare global 扩展全局。注意全局声明会污染所有文件，应集中管理。追问常涉及为何 declare global 必须放在模块文件中。

## Q：类型断言 as const 有什么作用？
as const 是常量断言，把字面量推断为最窄的只读字面量类型：字符串变字面量、数组变 readonly 元组、对象属性变 readonly。它常用于：让配置对象保留字面量以便派生联合类型（typeof obj[keyof typeof obj]）、让数组被推断为元组以配合函数参数、避免宽化。与普通 as 不同，as const 不改变运行时，只影响类型推断且方向是“收窄”。实际场景：Redux action 常量、路由表、枚举替代方案。追问常对比它与显式类型注解的差异。

## Q：如何从联合类型中提取或转换特定成员？
可用 Extract/Exclude 按可赋值性过滤，或用条件类型加 infer 按结构提取。例如从联合中取函数类型：Extract<T, (...a: any) => any>；取 Promise 包裹类型：T extends Promise<infer U> ? U : never。还可结合 keyof、映射类型做键级过滤。实际场景：从 action 联合中提取某类、从响应联合中取成功分支。难点在于联合分发和结构匹配的精确控制，必要时用 [T] 包裹阻止分发。这是类型编程综合题。

## Q：never 在穷尽检查中怎么用？
在可辨识联合的 switch 中，default 分支把值赋给 never 类型变量（或调用 assertNever(x: never): never），若新增成员未处理，该值类型不是 never，编译即报错，从而强制补全分支。原理是：所有成员都被前面 case 收窄排除后，剩余类型为 never。实际场景：状态机、action 处理、枚举分支。这是保证“新增类型不漏处理”的经典手法。追问常涉及为何要封装 assertNever 函数以及它与直接赋值的区别。

## Q：TypeScript 编译性能优化有哪些手段？
核心思路是减少类型检查工作量。手段包括：开启 skipLibCheck 跳过依赖 d.ts 检查；用 include/exclude 缩小范围；避免巨型联合和深层递归类型；拆分 project references 做增量构建；开启 incremental 缓存；慎用复杂条件类型和模板字面量笛卡尔积；用 isolatedModules 兼容快速转译工具（esbuild/swc）；避免在热路径导出过多类型。实际项目中先用 tsc --diagnostics 或 --extendedDiagnostics 定位瓶颈，再针对性优化。

## Q：什么是 project references，解决什么问题？
project references 允许把一个大型 TS 项目拆成多个子项目，各自有 tsconfig，通过 references 声明依赖，配合 composite 和增量构建实现只重新编译变更部分。它解决单体项目编译慢、边界不清的问题，适合 monorepo 和多包仓库。使用时子项目需开 composite 并生成 .d.ts，根 tsconfig 用 references 聚合，构建用 tsc -b。实际价值是加速 CI、明确包依赖边界。追问常涉及 composite 的要求和与打包工具的分工。

## Q：TypeScript 5.x 有哪些值得关注的新特性？
TS 5.x 重点包括：装饰器标准（Stage 3）落地、const 类型参数（const T 让泛型推断保留字面量）、satisfies（4.9 起延续使用）、using 声明与资源管理、moduleResolution bundler、以及性能优化（如更快的类型检查、更小的产物）。此外枚举和装饰器语义调整、isolatedDeclarations 支持快速声明生成。实际影响：装饰器写法与旧 experimentalDecorators 不同需注意迁移；const 泛型简化了保留字面量的写法。面试常问装饰器新旧差异与 satisfies 的用途。