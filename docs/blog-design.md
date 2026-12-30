# 博客页面与内容维护

## 页面结构

网站使用亮色。主导航为首页、关于、文章。骰子按钮在点击时读取由文章索引生成的 `/assets/data/paths.json`，随机选择一篇其他文章，读取失败则进入文章页。首页依次为落日封面、个人介绍和全部分类。头像衔接封面波浪与个人介绍。封面右下的风景按钮可以隐藏页面内容，点击画面或按 Escape 返回。页脚保留站点名和版权，支持回到顶部。

关于页的双栏结构参考 [Jinshan Liu 的学术主页](https://shanhe321.github.io/)。左侧为个人信息、联系链接和分节导航，窗口高度超过 800px 时随滚动固定。Google Scholar 由 `profile.scholar` 配置后显示。右侧依次为 Biography、Education、Publications、Honors。Biography 保留用户指定的多模态智能、世界模型与 Agentic AI 兴趣句。960px 及以下改为个人信息在上、正文在下，740px 及以下论文改为上下排列。资料与正文由 `_tabs/about.md` 维护，首页也复用其中的姓名和联系方式。调整章节标题时同步检查 `_layouts/about.html` 中的锚点。Education 展示南京大学官方校徽。Honors 使用英文 `2026 National Scholarship, Ministry of Education of China` 和 `2026 Outstanding Student, Nanjing University`。正文为衬线字体，桌面 18px、手机 17px，论文作者 15px、简介 16px。

全部文章仍由 `_posts/` 的真实 Markdown 渲染，默认永久链接继续使用 `/posts/:title/`。正文通过 Chirpy 的 `refactor-content.html` 处理表格、图片、代码和标题锚点，页面外壳及交互独立维护，不加载旧主题的界面脚本。代码高亮、行号、复制，MathJax 的 physics 与自定义宏，以及原 Giscus Discussions 配置均保留。

`_plugins/blog_catalog.rb` 从 Jekyll 的文章对象生成完整目录和全文索引 `/assets/data/posts.json`。增加文章后重新构建即可接入。文章页的即时筛选匹配标题、摘要与分类，可用 `/` 聚焦搜索框。筛选栏在滚动时留在导航下方。文章页不显示介绍句或常读分类快捷按钮，全部分类通过浅色中性样式下拉菜单选择。菜单增强原生 `select`，显示全部文章与全部真实分类；选中项使用浅灰米色底和深色文字，隐藏内部滚动条外观并保留滚动功能；键盘支持方向键、Home/End、Enter 和 Escape，点击外部或移出焦点关闭。禁用 JavaScript 时保留原生选择控件与完整文章列表。筛选值、URL 查询和重置操作共用同一状态，显示文本与结果同步。

两门软件工程课程的原始分类名分别含 `Ⅰ` 与 `ⅠⅠ`，筛选使用完整原名；首页卡片与文章筛选的显示文本把 `ⅠⅠ` 合并为单个 `Ⅱ` 字符，避免字体拉开两个罗马数字。旧分类路径恰好相同时，兼容页面合并展示两门课程的文章。新入口始终使用 `/articles/?category=原始分类名`。

## 首页分类卡片

首页从 `site.data.blog_catalog.categories` 渲染所有真实分类，名称、顺序与篇数来自实际文章。每张卡片背面列出该分类最近的最多六篇真实文章，点击标题直接进入文章；底部“查看全部”进入 `/articles/?category=完整分类原名`。`_data/category_covers.yml` 保存封面、原图片和页面来源；图片随 `assets/img/categories/` 本地发布。优先使用该分类文章中的现成结构图；原文无图或图片不适合缩略封面时，选择有出处的现成主题图，不自绘或把代码排版成图片。结构图完整展示，生活照片仅用于随笔。

封面视图采用文件夹形状。宽屏三列，1110px 及以下两列，740px 及以下一列。桌面悬停时翻转，触屏和窄屏点击封面翻看。键盘聚焦正面链接可直接进入分类，翻面按钮可打开最近文章，Escape 收起。减少动态效果时跳过翻转。列表视图显示分类名、篇数及原有封面简介，点击直接进入分类。视图选择保存在浏览器本地的 `heyween-topic-view`。禁用脚本时仍可通过封面进入文章页。

`paginate: null` 停止生成首页文章分页。原 `/page2/` 至 `/page11/` 由插件保留为文章页的客户端跳转入口，设为 `noindex,follow` 并排除在站点地图之外；它们不是 HTTP 301，也不会继续生成重复首页。

## 研究合作条目

`_data/collaborations.yml` 保存合作单位、起止月份、合作者、研究方向、主页和标识，当前隐藏该栏目及侧栏入口。将 `_tabs/about.md` 中的 `profile.show_collaborations` 改为 `true` 后，`_includes/blog/collaborations.html` 会在 Education 之后显示合作条目，侧栏同步恢复入口。四段日期与个人合作关系来自用户提供的信息，栏目使用 Research Collaborations，不附加未经确认的实习职位或成果。DevOps+ Research Laboratory 是南京大学软件研发效能实验室的官方英文名称；LINK 学院名称使用 School of Intelligence Science and Technology。顾怿洋（Yiyang Gu）的机构标为 Zhongguancun Academy，罗霄（Xiao Luo）的机构标为 UW–Madison；页面分别标清，不将两人的隶属混写。

DevOps+ 合作方向具体描述 Kubernetes 开源社区长线程软件开发讨论中的情绪分析。LAMDA 使用官方名称 LAMDA Group，所属 School of Artificial Intelligence；合作者为 Tian-Shuo Liu（Ph.D. student，依据实验室当前成员列表）与 Yang Yu。项目按用户要求直接以英文说明为用于药动学与药效学（PK/PD）推演的虚拟人体大模型；进入 China International College Students’ Innovation Competition 国赛阶段的进展由用户提供，不写为获奖结果。数据中的可选 `people.role` 与 `progress` 字段分别展示合作者身份与项目进展。

安全合作方向表述为 adversarial robustness and security of multimodal large language models，描述研究主题，不宣称具体攻击方法或评测成果。DevOps+ 与 LAMDA 横向字标来自各自实验室官网，LINK 标识来自导师官方主页，UW 盾徽取自 UW 统计系官网原始 SVG，中关村学院字标取自学院英文官网；来源与原始尺寸记录在 `assets/credits/collaborations.json`，本地文件随站点发布并保留原比例。LINK 入口使用用户指定的官网 `https://www.nju-link.com/`。

## 论文条目

`_data/publications.yml` 统一保存三篇论文的正式标题、完整作者顺序、会议/预印本信息、简介和来源；首页不再显示论文短链接。关于页通过 `_includes/blog/publications.html` 渲染，桌面左图右文，手机上下排列，自己的名字加粗并加下划线，共同一作按论文原文保留星号，不再显示 Equal contribution 解释文字。简介以两条贡献/发现突出论文创新与真实实验结果，核实后的 Paper、Project、GitHub 链接统一存入数据文件。ViDiC 使用会议官方作者顺序，用户已确认接收赛道为 `NeurIPS 2026 (Evaluations & Datasets Track)`；CoVEBench 标为 `arXiv 2026`，不推测录用会议。

主图来自原论文或官方项目，原样保存在 `assets/img/publications/`，点击可放大；图源与元数据来源一并记录在数据文件中。南京大学校徽使用学校官网的透明单色 SVG，保留盾徽的原始矢量路径，并采用原 JPEG 校徽的主紫色 `#6e0f6d`；白色区域显示为透明，来源与处理记录见 `assets/credits/nju-emblem.json`；Google Scholar 图标使用已有 Font Awesome Free 6.7.2 许可。关于页直接输出 Markdown 渲染结果与该组件，不再经过主题的图片 CDN 改写，保证本地图随部署发布；文章正文仍保留原有转换流程。

## 视觉与动画

头像继续引用原始 `assets/img/favicons/head.png`。首页封面使用用户提供的横图 `7.png`，原样保存为 `assets/img/cover-sunset.png`，通过 CSS 适配桌面与手机裁切。页面采用从封面提取的暖橘强调色、淡杏色和近白底色，正文保持暖中性深色；`assets/css/blog.scss` 汇总 `_sass/site/` 下的样式模块，颜色、字体和间距变量定义在 `_base.scss`。封面高度在桌面按 66svh、窄屏按 55svh 计算，并设有上下限。手写文字在天空中央偏上。标题为 HEYWEEN's Blog，与诗句一起采用包参谋慧庭手写体官方 3.0 版生成 SVG 轮廓；两句诗并排显示，HTML 保留标题与完整诗句供辅助技术读取。本站不分发字体文件；SVG 字形随仓库保存，正式构建和访客浏览均不依赖本机字体。仅重新生成字形时需要本地字体和 fontTools，可用 `python3 tools/render-hero-poem.py --font /本地字体路径/BaoCanMouHuiTing-Regular.ttf` 重新生成字形。字体来自[包参谋官方仓库](https://github.com/baocanmou/baocanmou-huiting)，采用 SIL OFL 1.1，许可证保存在 `assets/credits/baocanmou-huiting-OFL.txt`。

站内 WebP 预览图位于 `assets/img/sized/`。头像使用 384px 版本和 64px 图标，落日使用 1440px 与 2200px 两档。分类封面和论文图由 `_includes/blog/thumbnail.html` 查找同名 WebP，没有缩略图时使用原图。新图请使用唯一文件名，更换原图时同步更新或移除对应缩略图。论文放大链接始终指向原图。衍生文件直接纳入版本管理，部署时无需图像处理依赖。

`_includes/blog/capybara.html` 保留经用户确认的手绘骑鱼动画：暖焦糖色卡皮巴拉骑着萨卡班班甲鱼向右冲刺。原始本地 `assets/img/capybara-sprint.webp`、0.64 秒帧序和镜像方向均保持不变，默认 `#intro-preview` 继续播放它；首页“放松一下”（`#relax`）每次打开均从六种动画中重新随机选择一种并持续循环，同一次打开期间不切换动作。

自动页面加载从六种动画中均匀随机选一种：抱鱼互动、吸管喝鱼杯、吃西瓜、小鱼漂水睡觉（均为 4×2 八帧精灵表，前三种 1 秒一轮、睡觉 1.6 秒一轮），卡皮巴拉和小鱼一起转圈（头追尾、体量接近、两端留空，CSS 连续旋转，在博客中的宽度为其他动画的 60%），以及原骑鱼动画。转圈鱼脸的两个小鼻孔位于灰色区，下方使用独立的倒三角嘴。睡觉场景把水层和鱼层分开：水域从画布约 32% 延伸至 94%，鱼外轮廓以外保持透明；八帧按鱼身定位，排除伸缩鼻泡的影响，整鱼以 5.6 秒缓慢往返漂移；鼻泡和 ZZZ 在每帧都存在，并以独立的 1.6 秒周期变化位置。五种新素材由 imagegen 按用户录屏动作及已确认角色的暖色手绘风格生成，保存在 `assets/img/loaders/`；骑鱼继续使用原图。一次加载固定一种动作，不在循环中重新抽签；原生站内导航通过带目标地址、时限和令牌的 sessionStorage 记录把选中动作交给目的页，并在消费、显式取消、过期或缓存恢复时清理；8 秒兜底仅关闭遮罩，有效记录保留至目的页消费或 30 秒过期。仅下载和解码当前选中的资源，存储不可用时正常退回本页随机，图片解码失败时退出遮罩。

加载动画覆盖原生站内页面跳转和首屏图片解码，不等待屏外媒体和第三方嵌入。同页锚点、即时筛选和新窗口不触发整页遮罩。不人为延长等待，加载完成即收起，保留超时兜底；画面只显示动画，没有额外文案、按钮或字标。`?loader=fish-hug#intro-preview` 等地址可持续预览指定新动作，合法值为 `fish-hug`、`fish-sip`、`watermelon`、`together-spin`、`relax`、`fish-sleep`，无效值回落到骑鱼动画；通过 Escape 或点击空白处关闭。手动预览、页面加载和离站导航分别管理状态，加载完成不会误关手动预览，关闭后恢复原焦点。减少动态效果时跳过自动加载动画，手动预览显示静态帧；弹层打开时将背景设为 inert 并管理焦点。封面底部三层波浪周期分别为 10.4、13.6、17.2 秒，减少动态效果时停止流动。

`assets/js/blog.js` 处理全站导航、文章阅读、图片查看和加载动画。首页分类与文章筛选分别由 `home.js` 和 `catalog.js` 按页面加载。遮罩淡出与筛选反馈使用浏览器原生 Web Animations API，无此能力时直接切换。原 Anime.js 文件与许可保留在 `assets/vendor/animejs/`，站点不再请求该库。

首页个人介绍包含原头像、中英文姓名、学院、GitHub、邮件和 bilibili。关于我和放松一下的手绘图标分别采用卡皮巴拉头与萨卡班班甲鱼头，随 `assets/img/icons/` 本地发布。三个社交图标使用 Font Awesome Free 6.7.2 原始 SVG，许可保存在 `assets/credits/fontawesome-LICENSE.txt`，出处保留在图源资料页。首页不显示“封面图源”入口，原始图源和许可资料仍随站点保存。

阅读框最大宽度 1140px，桌面目录列 240px，无目录时正文居中。目录包含正文中有锚点的一级至三级标题，高亮当前小节。950px 及以下改为折叠目录。正文桌面 18px、手机 17px，代码分别 14px、13px。宽表格与代码可在各自区域内横向滚动。

## 缓存与旧主题

不再注册离线 worker。根目录 `sw.min.js` 保留在原发布路径用于退休旧 worker，只移除可以确认属于本站的旧 Chirpy 缓存并注销自身，不干预同域其他项目。`_plugins/blog_theme_assets.rb` 只排除来自主题 gem 的旧界面 bundles 与默认 404，保留本地替代文件，避免相同输出路径冲突。

旧终端布局、切换入口、相关样式、旧分类以外的索引入口已移除；索引元数据不再发布已取消的分类维度。

## 验证与发布

```sh
JEKYLL_ENV=production bundle exec jekyll build
bundle exec htmlproofer _site --disable-external
bundle exec ruby tools/check-site.rb _site
```

在仓库目录执行构建，确保原有 Git 最后修改时间插件能读取历史。GitHub Actions 在 Linux 构建后发布。 `tools/check-site.rb` 核对文章与分类索引、旧地址、论文和合作信息。传入第二个参数指定改版前的构建目录时，还会比对原页面、正文、索引和主要视觉资产。

已有两篇文章的永久链接仅大小写不同：`/posts/OVERVIEW/` 与 `/posts/overview/`。保留它们原有地址。本地预览全部文章时，输出目录必须位于区分大小写的文件系统；默认 macOS 卷会将两份输出覆盖为同一文件。Linux 的 CI 输出可分别保留两篇。

外部图片、MathJax CDN 与 Giscus 需要网络；内部链接检查不代表所有外部资源永久可用。
