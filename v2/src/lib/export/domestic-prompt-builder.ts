import type {
  MotionComponentMeta,
  TemplateConfig,
  TemplateId,
  WhiteboardPluginBindings,
} from "../motion/types";
import type {
  FreeformNode,
  UniversalElementOverride,
} from "@/lib/whiteboard/universal-editor";

interface SectionDescriptor {
  id: string;
  label: string;
  summary: string;
}

const TEMPLATE_SECTIONS: Record<TemplateId, SectionDescriptor[]> = {
  "cinema-stage": [
    {
      id: "hero",
      label: "电影视口序幕 (Hero)",
      summary:
        "开场静谧帷幕揭示 + 温润雪花石画框（#EAE7E1）与建筑发丝线十字星标 + 电影视口随滚动通过 clip-path 从居中画框平滑全屏展开 + 鼠标速度驱动液态折射与光学色散 WebGL1 着色器 + Intl.Segmenter 按词升起大标题",
    },
    {
      id: "manifesto",
      label: "暗室宣言诗篇 (Manifesto)",
      summary:
        "曜石黑（#08080A）无界暗室过渡，GSAP ScrollTrigger scrub 驱动品牌宣言逐词点亮显影",
    },
    {
      id: "gallery",
      label: "速度感应倾斜画廊 (Velocity-Skew Gallery)",
      summary:
        "非对称 12 栏典藏画廊，卡片随滚动速度柔和惯性倾斜（-5°..+5°）并联动画面微缩放，点击任意作品开启静谧全屏灯箱（支持 ESC 与遮罩关闭）",
    },
    {
      id: "cta",
      label: "专属共创落款与页脚 (CTA & Footer)",
      summary:
        "极简高对比度品牌收尾宣言 + 物理弹簧磁吸主按钮 + 版权页脚",
    },
  ],
  agency: [
    {
      id: "hero",
      label: "全屏视觉首屏 (Hero)",
      summary:
        "开场帷幕揭示 + 巨幅中英混排大标题（Intl.Segmenter 按词遮罩升起）+ 暖光 WebGL 流动基底 + 底部元数据与磁吸滚动提示",
    },
    {
      id: "manifesto",
      label: "品牌滚动宣言 (Manifesto)",
      summary:
        "深墨黑（#0B0B0D）高反差篇章，GSAP ScrollTrigger scrub 驱动逐字点亮工作室美学宣言",
    },
    {
      id: "gallery",
      label: "横向大片案例画廊 (Horizontal Gallery)",
      summary:
        "桌面端（>=768px）GSAP pin 横向胶片滚动 + 卡片悬停自定义磁性语义光标（「查看项目」）+ 点击弹出案例详情浮层；移动端（<768px）自动切换为纵向堆叠零横向溢出",
    },
    {
      id: "services",
      label: "瑞士网格服务手风琴 (Services Accordion)",
      summary:
        "4 项核心能力（品牌数字旗舰 / WebGL 空间体验 / 交互设计系统 / 动效电影指导）平滑展开收起交互",
    },
    {
      id: "cta",
      label: "巨型磁吸联络尾屏与页脚 (CTA & Footer)",
      summary:
        "全幅深色收尾宣言 + 物理弹簧磁吸主按钮 + 极简版权页脚",
    },
  ],
  saas: [
    {
      id: "hero",
      label: "建筑感微光首屏与 3D 控制台 (Hero)",
      summary:
        "建筑透视微光网格 + WebGL 氛围光束 + Intl.Segmenter 中文大标题 + 磁吸 CTA + 随滚动从 3D 透视平滑展平的实时产品预览台",
    },
    {
      id: "workflow",
      label: "三态交互工作流控制台 (Interactive Workflow)",
      summary:
        "左侧三步切换标签（01 信号采集 / 02 智能编排 / 03 极速交付）+ 右侧真实可点击、可筛选、可切换任务状态的实时代码仪表盘（严禁使用假静态截图）",
    },
    {
      id: "bento",
      label: "非对称 6 格微光 Bento 矩阵 (Bento Grid)",
      summary:
        "鼠标追踪 1px 径向微光边框 + 轻微 3D 透视倾斜，每格内置微型实时数据/指令可视化（延迟折线、流水线、⌘K 面板、安全盾、CJK 排版指标等）",
    },
    {
      id: "pricing",
      label: "月付/年付弹簧切换定价区 (Pricing)",
      summary:
        "探索版 / 专业版 / 企业旗舰版三栏架构，支持月付/年付平滑切换并实时更新价格",
    },
    {
      id: "cta",
      label: "高对比度收尾 CTA 与页脚 (CTA & Footer)",
      summary:
        "极简高对比度行动召唤横幅 + 磁吸主按钮 + 产品信息页脚",
    },
  ],
  "product-3d": [
    {
      id: "hero",
      label: "声学硬件 3D 交互舞台首屏 (Hero)",
      summary:
        "哑光曜石黑（#0D0D0F）精密工业舞台 + 鼠标跟随 3D 硬件模型/机身材质实时切换（曜石黑 / 原色钛 / 博朗橙）+ Intl.Segmenter 中文大标题 + 声波微光 WebGL 场",
    },
    {
      id: "craft",
      label: "精密工艺拆解与声学结构 (Craft)",
      summary:
        "三层工艺交互切换（CNC 钛合金一体机身 / 双腔体声学阻尼 / 32-bit 精密解码），搭配实时结构图解与公差数据",
    },
    {
      id: "specs",
      label: "工程级声学参数矩阵 (Specs)",
      summary:
        "博朗式工业网格参数表（频响曲线、信噪比、续航与重量），支持标准监听 / 母带直通模式切换实时更新读数",
    },
    {
      id: "cta",
      label: "限量批次预订尾屏与页脚 (CTA & Footer)",
      summary:
        "克制的高对比度预订横幅 + 物理磁吸主按钮 + 批次编号与极简工业页脚",
    },
  ],
  editorial: [
    {
      id: "hero",
      label: "典藏杂志封面首屏 (Hero)",
      summary:
        "温润象牙档案纸底（#FAF8F4）+ Kinfolk / Cereal 风格衬线大标题（Intl.Segmenter 逐词揭示）+ 刊号元数据与静谧光影基底",
    },
    {
      id: "essay",
      label: "滚动擦除长文随笔 (Scroll-Scrub Essay)",
      summary:
        "GSAP ScrollTrigger scrub 驱动中文器物美学随笔逐段浮现点亮，保留优雅行距与首字书卷气",
    },
    {
      id: "spread",
      label: "交互式跨页图版画册 (Editorial Spread)",
      summary:
        "三组策展图版切换（图版 I 器形 / 图版 II 釉色 / 图版 III 触感），左侧大幅静物构图与右侧收藏级注解联动",
    },
    {
      id: "archive",
      label: "器物分类索引目录 (Archive)",
      summary:
        "支持按品类筛选（全部 / 陶艺 / 木作 / 金工）的细线编目列表，点击条目可展开阅读器物小传浮层",
    },
    {
      id: "cta",
      label: "季刊订阅尾屏与版权页 (CTA & Footer)",
      summary:
        "沉静衬线订阅邀请 + 磁吸主按钮 + 出版物版权页脚",
    },
  ],
  architecture: [
    {
      id: "hero",
      label: "瑞士建筑网格首屏 (Hero)",
      summary:
        "清水混凝土石材灰（#ECEAE4）+ 精密坐标发丝线网格 + Intl.Segmenter 建筑感中英标题 + 日照光影氛围基底",
    },
    {
      id: "spatial",
      label: "空间光影与材质研究 (Spatial Study)",
      summary:
        "三时段日照研究交互切换（晨光 08:00 / 正午 13:00 / 暮色 17:30），实时联动建筑光影角度、材料反光与空间叙事",
    },
    {
      id: "pavilion",
      label: "三层交互式平面图切换器 (3-Level Floorplan)",
      summary:
        "B1 沉思展厅 / 1F 清水混凝土中庭 / 2F 天光阅览长廊三层建筑平面图实时切换，同步更新标高、跨度、面积与流线标注",
    },
    {
      id: "cta",
      label: "项目委托与事务所尾屏 (CTA & Footer)",
      summary:
        "建筑标尺式收尾横幅 + 磁吸委托按钮 + 事务所地址坐标页脚",
    },
  ],
  cinematic: [
    {
      id: "hero",
      label: "2.39:1 宽银幕放映首屏 (Hero)",
      summary:
        "极黑暗房底色（#050507）+ 上下 2.39:1 变形宽银幕遮幅黑边 + 细微 35mm 胶片颗粒质感 + 时间码元数据与 Intl.Segmenter 片名揭示",
    },
    {
      id: "synopsis",
      label: "导演阐述与剧情梗概 (Synopsis)",
      summary:
        "暗房静谧排版 + GSAP ScrollTrigger scrub 逐句显影对白与创作手记",
    },
    {
      id: "storyboard",
      label: "三幕交互式分镜放映卷 (3-Act Storyboard Reel)",
      summary:
        "第一幕 潜影 / 第二幕 显影 / 第三幕 定影三幕分镜切换，实时更新 2.39:1 宽画幅分镜构图、镜头焦段、时间码与调度说明",
    },
    {
      id: "credits",
      label: "演职员表与技术规格 (Credits)",
      summary:
        "支持按部门筛选（全部主创 / 导演与摄影 / 声音与美术）的影展级片尾字幕排版",
    },
    {
      id: "cta",
      label: "影展放映预约与尾屏 (CTA & Footer)",
      summary:
        "暗房银盐极简收尾 + 磁吸观影预约按钮 + 发行与版权信息页脚",
    },
  ],
  fashion: [
    {
      id: "hero",
      label: "高定时装画廊首屏 (Hero)",
      summary:
        "纯白画廊底（#FFFFFF）+ 曜石黑（#0A0A0A）极高反差大标题（Intl.Segmenter 按词遮罩揭示）+ 绯红（#991B1B）季号印记 + 丝绸微光 WebGL 氛围基底",
    },
    {
      id: "collection",
      label: "三季高定 Lookbook 交互切换 (3-Season Lookbook)",
      summary:
        "2026 春夏素丝 / 2026 秋冬曜黑 / 高定胶囊绯红三季造型实时切换，点击任意造型可弹出高定工艺与面料详情浮层",
    },
    {
      id: "atelier",
      label: "巴黎与上海高定工坊工艺 (Atelier)",
      summary:
        "立体剪裁、手推真丝褶皱与手工钉珠三维度工坊档案，极简细线分栏搭配实时切换的工时与面料规格读数",
    },
    {
      id: "cta",
      label: "私享沙龙预约尾屏与页脚 (CTA & Footer)",
      summary:
        "纯白与曜石黑极简收尾横幅 + 物理弹簧磁吸预约按钮 + 旗舰沙龙地址与版权页脚",
    },
  ],
  gallery: [
    {
      id: "hero",
      label: "白盒美术馆展览首屏 (Hero)",
      summary:
        "美术馆墙面灰白（#F7F7F5）+ 建筑感展陈导览排版（Intl.Segmenter 逐词揭示）+ 群青（#1D4ED8）展期标识 + 柔和轨道光 WebGL 氛围层",
    },
    {
      id: "halls",
      label: "三展厅策展导览与语音导览灯箱 (3-Hall Guide & Audio Lightbox)",
      summary:
        "一号展厅（空间与光）/ 二号展厅（单色秩序）/ 三号展厅（静默装置）实时切换，每件作品采用真实物理 14px 白色画框卡纸装裱，点击作品打开带语音导览播放进度与策展解说的灯箱弹窗",
    },
    {
      id: "curatorial",
      label: "策展人手记与展陈档案 (Curatorial)",
      summary:
        "GSAP ScrollTrigger scrub 驱动策展宣言逐句点亮，并附展厅开放时间、策展团队与学术讲座日程",
    },
    {
      id: "cta",
      label: "美术馆观展预约尾屏与页脚 (CTA & Footer)",
      summary:
        "克制的白盒购票与导览预约横幅 + 磁吸主按钮 + 美术馆馆址与版权页脚",
    },
  ],
  "spatial-3d": [
    {
      id: "hero",
      label: "电影开场帷幕与全屏常驻 3D 雕塑世界 (Hero)",
      summary:
        "对标 pear.no + grandecharte.co：电影开场百分比帷幕揭示 + 全屏常驻 3D 摄影机雕塑空间（Three.js / 原生 WebGL1）+ 四角建筑十字星标 HUD 与实时焦距/坐标读数 + Intl.Segmenter 按词揭示主标题",
    },
    {
      id: "chapters",
      label: "滚轮景深推拉空间章节 (Depth Chapters)",
      summary:
        "滚动驱动摄影机 Z 轴景深推拉穿越 4 个建筑光影章节（序幕·静默体量 / 折射·空间切面 / 声场·材质共鸣 / 边界·无限透视），背景 3D 雕塑随滚动实时旋转与缩放景深",
    },
    {
      id: "showcase",
      label: "建筑雕塑作品展陈与镜头切换 (Spatial Showcase)",
      summary:
        "支持切换多组空间雕塑机位视角（正交立面 / 轴测鸟瞰 / 广角低机位）并点击展开空间策展档案灯箱（支持 ESC 与遮罩关闭）",
    },
    {
      id: "cta",
      label: "空间装置委托尾屏与 HUD 页脚 (CTA & Footer)",
      summary:
        "深空建筑感收尾宣言 + 物理弹簧磁吸主按钮 + 经纬度坐标与版权页脚",
    },
  ],
  "infinite-portfolio": [
    {
      id: "canvas",
      label: "2.5D 无限拖拽与缩放作品画布 (Infinite 2.5D Canvas)",
      summary:
        "对标 Gufram / Deriva / Weisdevice：彻底打破传统垂直翻页 PPT，首屏即进入可自由鼠标拖拽惯性平移、滚轮/按钮无级缩放（0.6x–1.6x）、一键复位与分类筛选的 2.5D 作品散落画布，点击任意浮动作品卡弹出详情档案",
    },
    {
      id: "dossier",
      label: "可玩触感互动简历与能力矩阵 (Interactive Dossier)",
      summary:
        "触感纸质工作台风格：可点击切换的履历时间轴卡片、悬停物理微倾的技能标签徽章与实时项目指标抽屉",
    },
    {
      id: "contact",
      label: "工作室联络尾屏与磁吸名片 (Contact & Footer)",
      summary:
        "复古工业名片式收尾 + 物理磁吸主按钮 + 一键复制邮箱与版权页脚",
    },
  ],
  "interactive-pitch": [
    {
      id: "hero",
      label: "互动数据叙事首屏 (Hero)",
      summary:
        "对标 The Pudding / GitHub Globe：深空编辑部数据叙事封面 + Intl.Segmenter 中文大标题 + 核心融资/年度报告速览指标胶囊与磁吸探索按钮",
    },
    {
      id: "globe",
      label: "3D 脉冲飞线地球与区域节点 (3D Pulse Globe)",
      summary:
        "可鼠标拖拽旋转的 3D 经纬球体与动态大圆脉冲飞线，支持切换区域视角（全球总览 / 亚太核心 / 欧美枢纽）实时高亮城市节点与吞吐读数",
    },
    {
      id: "metrics",
      label: "滚轮数据叙事与多情景指标台 (Scroll Metrics)",
      summary:
        "支持保守 / 基准 / 爆发增长三情景切换的互动财务与增长看板，实时驱动数字滚动计数与条形/曲线趋势图过渡",
    },
    {
      id: "roadmap",
      label: "交互式里程碑演进轴 (Interactive Roadmap)",
      summary:
        "可点击与滚动联动的季度路线图节点，展开展示产品交付、商业化节点与关键技术壁垒",
    },
    {
      id: "cta",
      label: "投资人/合作方预约尾屏 (CTA & Footer)",
      summary:
        "高可信度机构级收尾横幅 + 物理磁吸预约/下载 BP 按钮 + 报告期号与页脚",
    },
  ],
  "particle-morph": [
    {
      id: "stage",
      label: "全屏实时 3D 粒子形变宇宙 (Particle Morph Stage)",
      summary:
        "深空曜石黑（#05070D）常驻交互式粒子舞台，数千颗柔光微粒实时响应鼠标磁力排斥与涡旋扰动，悬浮形态切换控制条（星云星环 / 莫比乌斯 / 量子球体 / 流体声波）一键触发平滑形变",
    },
    {
      id: "formations",
      label: "四态空间几何形变章节 (Formation Chapters)",
      summary:
        "随滚动与按钮双轨驱动的四个粒子形态叙事章节，同步展示粒子场参数、几何拓扑指标与当前坐标读数",
    },
    {
      id: "showcase",
      label: "粒子视觉实验档案展陈 (Visual Showcase)",
      summary:
        "极简暗夜玻璃态作品画廊，展示空间粒子与实时图形实验案例，点击可开启高清聚焦灯箱（支持 ESC 与遮罩关闭）",
    },
    {
      id: "cta",
      label: "粒子实验室共创尾屏与页脚 (CTA & Footer)",
      summary:
        "克制的深空落款宣言 + 物理弹簧磁吸主按钮 + 实验室版权页脚",
    },
  ],
  "morph-studio-3d": [
    {
      id: "stage",
      label: "3D 实时变装与材质重塑舞台 (3D Morph Stage)",
      summary:
        "高定摄影棚质感交互舞台，中央多层建筑雕塑支持 360° 拖拽旋转，底部悬浮 5 套一键变装胶囊（液态铬银 / 虹彩琉璃 / 哑光黑曜 / 全息霓虹 / 暖金丝绒），切换瞬间触发光学扫描线与全局环境色调平滑重染",
    },
    {
      id: "wardrobe",
      label: "五维材质工艺参数矩阵 (Material Wardrobe)",
      summary:
        "与当前激活造型联动的 PBR 材质档案面板，实时呈现金属度、粗糙度、折射率与三点布光色温参数",
    },
    {
      id: "gallery",
      label: "高定数字造型画册 (Lookbook Gallery)",
      summary:
        "三幅精选数字材质视觉图版，支持悬停光影呼吸与点击查看造型工艺详情浮层",
    },
    {
      id: "cta",
      label: "专属数字视觉定制尾屏与页脚 (CTA & Footer)",
      summary:
        "高对比度品牌收尾横幅 + 物理弹簧磁吸主按钮 + 版权页脚",
    },
  ],
  "creator-persona": [
    {
      id: "hero",
      label: "个体引力 3D 全息交互名片首屏 (Holographic Persona Hero)",
      summary:
        "深空暗玻璃底（#07080C）叠合鼠标流体光带背景，首屏居中呈现随光标 3D 倾斜与镜面高光扫过的全息个人名片、实时在线协作状态点与底部悬浮章节切换 Dock（关于我 / 代表作 / 能力星图 / 合作联络）",
    },
    {
      id: "works",
      label: "Bento 空间代表作矩阵 (Spatial Bento Works)",
      summary:
        "4 项精选个人代表作卡片，具备悬停微倾与磁吸高光反馈，点击弹出作品复盘灯箱（支持 ESC 与遮罩关闭）",
    },
    {
      id: "skills",
      label: "交互式能力星图与履历轨迹 (Skills & Timeline)",
      summary:
        "可按领域切换高亮的技能维度徽章矩阵，搭配清晰的时间轴里程碑与创作方法论",
    },
    {
      id: "contact",
      label: "一键复制邮箱与合作联络尾屏 (Contact & Footer)",
      summary:
        "交互式数字名片收尾区块，支持一键复制联络邮箱（带实时已复制提示）、预约交流按钮与极简页脚",
    },
  ],
  "prism-optics": [
    {
      id: "lens",
      label: "全屏长虹玻璃光学交互舞台 (Optical Shader Lens)",
      summary:
        "实时光学折射着色器首屏，提供浮动光学滤镜切换器（长虹玻璃折射 / 像素半调点阵 / 四色流体网格）以及可实时拖动的折射强度与棱镜密度滑块，紧接双轨速度响应动效文字带",
    },
    {
      id: "gallery",
      label: "滚轮焦距锐化建筑画廊 (Lens-Focus Gallery)",
      summary:
        "三组建筑与光影策展画幅，卡片在进入视口中心时由柔和光学虚化平滑对焦至锐利清晰，点击可查看光学参数与作品注解",
    },
    {
      id: "manifesto",
      label: "光学秩序品牌宣言 (Optical Manifesto)",
      summary:
        "暗室极简排版，随页面滚动逐词点亮关于光线、玻璃折射与数字材质的美学宣言",
    },
    {
      id: "cta",
      label: "光学交互共创尾屏与页脚 (CTA & Footer)",
      summary:
        "精密发丝线构图收尾横幅 + 物理弹簧磁吸主按钮 + 版权页脚",
    },
  ],
  "depth-tunnel": [
    {
      id: "tunnel",
      label: "3D Z 轴纵深漫游时空回廊 (3D Z-Axis Tunnel)",
      summary:
        "打破传统垂直切片布局：固定视口三维透视空间（perspective: 1100px）与消失点透视网格，随滚轮或章节胶囊（01–06 / 前进后退）沿 Z 轴平滑穿行 6 幅悬浮展陈画框，鼠标移动带动柔和空间倾斜视角，点击画框进入全屏策展聚焦",
    },
    {
      id: "archive",
      label: "空间展陈编目索引 (Exhibition Archive)",
      summary:
        "双栏高对比度展品档案目录，列出 6 件空间作品的深度坐标、年份与媒材信息，移动端（390px）自动优雅呈现零横向溢出",
    },
    {
      id: "cta",
      label: "空间展厅预约尾屏与页脚 (CTA & Footer)",
      summary:
        "极简暗室收尾横幅 + 物理弹簧磁吸主按钮 + 版权页脚",
    },
  ],
  "gravity-playground": [
    {
      id: "hero",
      label: "2D 重力物理碰撞游乐场首屏 (Gravity Physics Stage)",
      summary:
        "全屏交互式 2D 重力物理沙盒：胶囊标签与几何卡片真实受重力下落、弹性碰撞与惯性抛投，支持鼠标/触控拖拽甩动、零重力切换、引力扰动脉冲与一键重置排布",
    },
    {
      id: "manifesto",
      label: "实验宣言与动效原则 (Lab Manifesto)",
      summary:
        "高对比度瑞士排版实验宣言区，呈现物理弹性、阻尼反馈与直觉交互三项核心设计哲学",
    },
    {
      id: "showcase",
      label: "物理交互实验案例墙 (Interactive Experiments)",
      summary:
        "双栏高对比度交互实验档案卡片，点击任意实验可打开全屏详情灯箱（支持 ESC 与遮罩关闭）",
    },
    {
      id: "cta",
      label: "创意实验室合作尾屏与页脚 (CTA & Footer)",
      summary:
        "高反差实验收尾横幅 + 物理弹簧磁吸主按钮 + 版权页脚",
    },
  ],
  "web-os-studio": [
    {
      id: "desktop",
      label: "可拖拽多窗口桌面工作室 (Interactive Web OS Desktop)",
      summary:
        "顶部极简系统状态栏（含实时时钟与环境主题切换）+ 桌面多扇可自由拖拽、置顶聚焦、最小化与关闭的毛玻璃应用窗口（关于工作室 / 精选案例 / 实时终端 / 视觉实验室）+ 底部悬浮 Dock 栏；移动端（<768px）自动切换为流畅卡片视图零横向溢出",
    },
    {
      id: "apps",
      label: "核心数字能力模块索引 (Studio Modules)",
      summary:
        "极简网格列出交互系统、实时渲染、动效工程与品牌架构四项工作室能力模块，点击可快速唤起对应桌面窗口",
    },
    {
      id: "cta",
      label: "桌面终端联络尾屏与页脚 (CTA & Footer)",
      summary:
        "深邃桌面收尾宣言 + 物理弹簧磁吸主按钮 + 版权页脚",
    },
  ],
  "scroll-explode": [
    {
      id: "hero",
      label: "3D 滚动拆解结构舞台 (Scroll-Driven 3D Exploded Stage)",
      summary:
        "精密工业暗室舞台：5 层等轴三维结构组件随页面滚动或手动滑块沿 Z/Y 轴平滑展开与闭合，支持点击任意结构层高亮检视公差、材料与声光工程注解",
    },
    {
      id: "layers",
      label: "五层精密结构拆解档案 (Layer Architecture)",
      summary:
        "光学盖板、传感阵列、声学阻尼腔、主控计算板与一体底座五层结构交互切换，实时联动分解视图与工程参数",
    },
    {
      id: "specs",
      label: "工程级公差与性能参数矩阵 (Engineering Specs)",
      summary:
        "高精度瑞士网格参数矩阵，支持标准工况 / 极限负载双模式实时切换读数",
    },
    {
      id: "cta",
      label: "样机试产与工程预约尾屏 (CTA & Footer)",
      summary:
        "克制的高对比度收尾横幅 + 物理弹簧磁吸主按钮 + 版权页脚",
    },
  ],
  "liquid-ink-reveal": [
    {
      id: "hero",
      label: "水墨流光实时流体交互首屏 (Hero)",
      summary:
        "温润宣纸底色（#F5F2EB）叠合原生 WebGL1 水墨流体渲染画布，光标划过时在宣纸纹理上触发实时墨韵扩散、涟漪扰动与流光折射 + Intl.Segmenter 中文按词遮罩揭示主标题 + 墨色浓度与流速实时调节胶囊",
    },
    {
      id: "chapters",
      label: "墨韵流变诗意叙事章节 (Ink Chapters)",
      summary:
        "滚动驱动三境东方流体诗学章节（01 落墨·初晕 / 02 流光·生境 / 03 留白·余韵），支持逐词点亮显影与点击切换宣纸纹理/浓淡墨境",
    },
    {
      id: "gallery",
      label: "流体渲染与动态笔触作品画廊 (Fluid Gallery)",
      summary:
        "非对称留白策展画廊，展示 4 组流体光学与东方意境数字作品，卡片悬停呈现细腻墨晕扩散，点击弹出静谧策展详情灯箱（支持 ESC 与遮罩关闭）",
    },
    {
      id: "cta",
      label: "东方流体美学共创尾屏与页脚 (CTA & Footer)",
      summary:
        "留白印章式品牌收尾横幅 + 物理弹簧磁吸主按钮 + 极简落款页脚",
    },
  ],
  "scrollytelling-reel": [
    {
      id: "hero",
      label: "电影分镜卷轴序幕首屏 (Hero)",
      summary:
        "暗室胶片黑（#08090C）宽银幕序幕 + 顶部实时卷轴进度时间码 HUD + 细微光学暗角与 WebGL1 银盐流光基底 + Intl.Segmenter 按词升起大标题",
    },
    {
      id: "reel",
      label: "滚动驱动多幕分镜胶片卷轴 (Scrollytelling Reel)",
      summary:
        "左侧固定 2.39:1 电影分镜视口与右侧四幕叙事文字轨道联动（第一幕 序曲 / 第二幕 推进 / 第三幕 转折 / 第四幕 留白），随滚动或章节按钮平滑切换画面构图、焦段参数与光影色调",
    },
    {
      id: "director",
      label: "镜头调度与色彩分级手记 (Director Notes)",
      summary:
        "支持切换三种胶片调色风格（暖金银盐 / 冷调青灰 / 高反差单色）的实时镜头语言与构图参数对照卡",
    },
    {
      id: "cta",
      label: "影像叙事共创尾屏与页脚 (CTA & Footer)",
      summary:
        "电影片尾字幕式收尾横幅 + 物理弹簧磁吸主按钮 + 版权页脚",
    },
  ],
  "globe-storyteller": [
    {
      id: "hero",
      label: "3D 交互星球与全球坐标漫游首屏 (Hero & 3D Globe)",
      summary:
        "深空星轨曜石蓝黑（#060913）首屏常驻可拖拽旋转 3D 经纬星球画布，动态渲染大圆脉冲弧线与发光城市信标，配合 Intl.Segmenter 中文大标题与实时经纬度坐标 HUD",
    },
    {
      id: "destinations",
      label: "全球城市坐标与实时连线漫游章节 (Destinations)",
      summary:
        "5 座全球坐标站点交互切换（上海 / 东京 / 苏黎世 / 冰岛雷克雅未克 / 圣地亚哥），点击任意站点自动驱动 3D 星球平滑旋转聚焦并刷新当地经纬度、时区与人文故事卡片",
    },
    {
      id: "telemetry",
      label: "经纬轨迹与跨洲时区数据看板 (Telemetry)",
      summary:
        "精密单色发丝线网格数据看板，支持切换航线视图（文化巡展 / 气候观测 / 创意据点）实时联动跨洲节点统计与连线延迟读数",
    },
    {
      id: "cta",
      label: "全球数字叙事合作尾屏与页脚 (CTA & Footer)",
      summary:
        "星图坐标式高对比度收尾横幅 + 物理弹簧磁吸主按钮 + 全球据点落款页脚",
    },
  ],
  "blank-canvas": [
    {
      id: "stage",
      label: "自由画布舞台与氛围光场 (Freeform Stage)",
      summary:
        "全屏极简自由创作工作台，支持深邃暗夜（#07090F）与温润纸白（#F5F3EE）画布底色一键切换，并可挂载全屏 WebGL 氛围着色器与自由叠加图层",
    },
    {
      id: "starter",
      label: "居中起始排版卡片与主行动按钮 (Starter Block)",
      summary:
        "克制高对比度的居中起始标题、说明文案与主行动按钮卡片，便于在此基础上自由扩展排版、图片画幅与交互模块",
    },
  ],
};

const TEMPLATE_TITLES_ZH: Record<TemplateId, string> = {
  "cinema-stage": "光影剧场 电影视口旗舰站（Cinema Stage / 液态折射与速度倾斜画廊）",
  agency: "创意机构大片站（Agency / Editorial）",
  saas: "现代 AI SaaS 产品站（SaaS / Architectural）",
  "product-3d": "声律实验室 3D 工业硬件旗舰站（Product 3D / Industrial）",
  editorial: "器物志 典藏杂志出版站（Editorial / Archival）",
  architecture: "筑境空间 瑞士网格建筑事务所站（Architecture / Spatial）",
  cinematic: "暗房影业 35mm 宽银幕电影站（Cinematic / 2.39:1）",
  fashion: "素序高定 极简奢华时装站（Fashion / Haute Couture）",
  gallery: "白盒美术馆 当代艺术策展站（Gallery / White Cube）",
  "spatial-3d": "穹境空间 3D 摄影机雕塑漫游旗舰站（Spatial 3D / 摄影机空间漫游）",
  "infinite-portfolio": "异维工坊 2.5D 无限拖拽画布作品集（Infinite Portfolio / 无限探索画布）",
  "interactive-pitch": "星图纪元 3D 飞线地球数据叙事 BP（Interactive Pitch / 互动数据路演）",
  "particle-morph": "星尘形变 粒子交互宇宙旗舰站（Particle Morph / 实时 3D 粒子形变）",
  "morph-studio-3d": "幻形工坊 3D 实时变装舞台（Morph Studio 3D / 实时材质与光影换肤）",
  "creator-persona": "个体引力 爆款个人交互名片（Creator Persona / 3D 全息名片与空间作品集）",
  "prism-optics": "棱镜视界 长虹玻璃光学交互站（Prism Optics / 实时光学着色器体验）",
  "depth-tunnel": "时空回廊 3D Z 轴纵深漫游画廊（Depth Tunnel / 三维纵深穿行展廊）",
  "gravity-playground": "引力游乐场 2D 物理碰撞创意站（Gravity Playground / 真实重力拖拽沙盒）",
  "web-os-studio": "云境桌面 交互式多窗口 Web OS 工作室（Web OS Studio / 可拖拽视窗与 Dock）",
  "scroll-explode": "解构视界 3D 滚动分层拆解旗舰站（Scroll Explode / 工业级三维结构分解）",
  "liquid-ink-reveal": "水墨流光 流体交互站（Liquid Ink Reveal / 实时墨韵扩散与东方流光）",
  "scrollytelling-reel": "卷轴叙事 电影分镜站（Scrollytelling Reel / 滚动驱动多幕宽银幕卷轴）",
  "globe-storyteller": "星球坐标 3D 全球漫游站（Globe Storyteller / 3D 经纬星球与跨洲叙事）",
  "blank-canvas": "空白自由画布（Blank Canvas / 自由搭建与动效创作工作台）",
};

const TEMPLATE_TITLES_EN: Record<TemplateId, string> = {
  "cinema-stage": "Cinema Stage Flagship (CinemaStageTemplate)",
  agency: "Creative Agency Flagship (AgencyTemplate)",
  saas: "Modern AI SaaS Flagship (SaasTemplate)",
  "product-3d": "Sonic Lab 3D Hardware Flagship (Product3DTemplate)",
  editorial: "Object Journal Archival Editorial (EditorialTemplate)",
  architecture: "Atelier Zhujing Architectural Studio (ArchitectureTemplate)",
  cinematic: "Darkroom Pictures 35mm Cinema Showcase (CinematicTemplate)",
  fashion: "Suxu Atelier Haute Couture Lookbook (FashionTemplate)",
  gallery: "White Cube Contemporary Art Museum (GalleryTemplate)",
  "spatial-3d": "Spatial 3D Camera Sculpture World (Spatial3DTemplate)",
  "infinite-portfolio": "2.5D Infinite Drag & Zoom Portfolio Canvas (InfinitePortfolioTemplate)",
  "interactive-pitch": "Interactive Data Story & 3D Pulse Globe Pitch Deck (InteractivePitchTemplate)",
  "particle-morph": "Aether Particle Morph Universe (ParticleMorphTemplate)",
  "morph-studio-3d": "Forma 3D Real-Time Look-Swap Stage (MorphStudio3DTemplate)",
  "creator-persona": "Creator Persona Holographic Identity Hub (CreatorPersonaTemplate)",
  "prism-optics": "Prism Optics Fluted Glass Interactive Stage (PrismOpticsTemplate)",
  "depth-tunnel": "Vortex 3D Z-Axis Depth Tunnel Gallery (DepthTunnelTemplate)",
  "gravity-playground": "Gravity Playground 2D Physics Sandbox (GravityPlaygroundTemplate)",
  "web-os-studio": "Web OS Studio Interactive Desktop Workspace (WebOsStudioTemplate)",
  "scroll-explode": "Scroll Explode 3D Layer Disassembly Showcase (ScrollExplodeTemplate)",
  "liquid-ink-reveal": "Liquid Ink Reveal Fluid Interactive Showcase (LiquidInkRevealTemplate)",
  "scrollytelling-reel": "Scrollytelling Reel Cinematic Storyboard Showcase (ScrollytellingReelTemplate)",
  "globe-storyteller": "Globe Storyteller 3D Interactive Atlas Showcase (GlobeStorytellerTemplate)",
  "blank-canvas": "Blank Freeform Studio Canvas (BlankCanvasTemplate)",
};

const TEMPLATE_INTERACTION_CHECKLIST: Record<TemplateId, string> = {
  "cinema-stage":
    "首屏温润雪花石画框内的电影视口必须随滚动通过 clip-path 从 inset(11% 14% round 20px) 平滑全屏展开至 100%，内嵌鼠标速度驱动的液态折射与光学色散 WebGL1 着色器（鼠标静止时严格零畸变）；宣言区支持滚动逐词点亮；画廊卡片随滚动速度柔和惯性倾斜（-5°..+5°）并支持点击打开静谧全屏灯箱（支持 ESC、上一张/下一张与遮罩关闭）。",
  agency:
    "横向画廊卡片点击后必须可打开案例详情弹窗（支持 ESC 和点击遮罩关闭）；服务列表手风琴必须支持平滑展开/折叠。",
  saas: "工作流三态 Tab 切换、右侧任务筛选与状态切换、Bento 卡片 1px 径向微光边框追踪、定价月付/年付切换全部必须用真实原生 JS 实现可点击交互。",
  "product-3d":
    "3D 硬件舞台必须响应鼠标微倾斜与三色材质切换（曜石黑 / 原色钛 / 工业橙），工艺拆解层切换与声学规格模式切换全部用真实原生 JS 实现实时联动。",
  editorial:
    "随笔区块支持滚动擦除逐字显影；跨页画册三组图版切换、器物归档分类筛选与点击展开器物小传弹窗全部用真实原生 JS 实现。",
  architecture:
    "空间光影三时段切换实时改变日照氛围与读数；三层建筑平面图（B1 / 1F / 2F）切换器实时更新 SVG 建筑图纸与标高/面积指标。",
  cinematic:
    "页面顶部与底部呈现 2.39:1 电影遮幅与克制 35mm 颗粒层；三幕分镜放映卷切换实时更新宽银幕分镜构图与时间码；主创字幕表支持按部门筛选。",
  fashion:
    "三季高定 Lookbook（2026 春夏 / 2026 秋冬 / 高定胶囊）切换器实时更新造型画幅、编号与面料数据，点击造型可打开高定细节灯箱（支持 ESC 与遮罩关闭）；工坊工艺维度支持交互切换。",
  gallery:
    "三展厅（一号 / 二号 / 三号展厅）策展导览切换器实时更新带 14px 物理白色画框卡纸装裱的馆藏作品；点击任意作品打开带可播放/暂停语音导览进度条与文字解说的灯箱弹窗（支持 ESC 与遮罩关闭）。",
  "spatial-3d":
    "全屏常驻 3D 雕塑画布随页面滚动实时推拉摄影机 Z 轴景深并响应鼠标视差，四角建筑十字星标 HUD 实时刷新深度与光标坐标；机位视角切换与作品灯箱弹窗全部用真实原生 JS 实现（支持 ESC 与遮罩关闭）。",
  "infinite-portfolio":
    "首屏 2.5D 作品画布必须支持真实的鼠标/触控惯性拖拽平移、滚轮/按钮缩放（0.6x–1.6x）、一键复位视角、分类高亮筛选以及点击作品卡弹出详情档案；互动简历时间轴支持点击切换。",
  "interactive-pitch":
    "3D 脉冲飞线地球必须支持真实鼠标拖拽旋转与区域视角切换（全球总览 / 亚太核心 / 欧美枢纽）；数据指标台支持保守/基准/爆发三情景切换并实时更新可视化图表与读数；路线图节点支持交互展开。",
  "particle-morph":
    "全屏粒子舞台必须由真实 Canvas/WebGL 粒子系统驱动，支持点击 4 个形态按钮（星云星环 / 莫比乌斯 / 量子球体 / 流体声波）或滚动页面实时平滑形变，并响应鼠标磁力排斥与涡旋扰动；作品档案支持点击打开灯箱（支持 ESC 与遮罩关闭）。",
  "morph-studio-3d":
    "3D 实时变装舞台必须支持鼠标拖拽旋转雕塑并点击 5 套造型胶囊（液态铬银 / 虹彩琉璃 / 哑光黑曜 / 全息霓虹 / 暖金丝绒）实时切换材质反射、光影配色与全局环境氛围，切换时呈现光学扫描线微闪，同时联动更新下方材质参数读数。",
  "creator-persona":
    "首屏个人全息名片必须随光标实时 3D 倾斜并呈现镜面扫光；悬浮底部 Dock 支持在关于我 / 代表作 / 能力星图 / 合作联络之间平滑切换与定位；代表作卡片支持点击预览详情灯箱；联络区支持一键复制邮箱并弹出提示。",
  "prism-optics":
    "全屏光学首屏必须支持实时切换 3 种光学模式（长虹玻璃折射 / 像素半调点阵 / 四色流体网格）并通过滑块即时调节折射强度与棱镜密度；双轨动效文字带随悬停柔和减速；下方画廊卡片随滚动进入视口中心从柔和虚化平滑锐化对焦。",
  "depth-tunnel":
    "3D 时空回廊必须通过真实的 Z 轴三维透视（translate3d Z 坐标插值）随滚动与 01–06 章节按钮/前进后退键平滑向前穿行 6 幅展陈画框，响应鼠标柔和空间倾斜，点击画框可开启全屏策展聚焦（支持 ESC 与遮罩关闭），移动端无横向溢出。",
  "gravity-playground":
    "首屏 2D 物理重力游乐场必须运行真实碰撞与重力积分，支持鼠标/触控抓取并抛投胶囊与几何卡片、一键切换零重力、触发引力冲击波与复位排布；案例实验卡片支持点击打开详情灯箱（支持 ESC 与遮罩关闭）。",
  "web-os-studio":
    "交互式桌面工作区必须支持拖拽标题栏自由移动窗口、点击任意窗口置顶聚焦、关闭与通过底部 Dock 一键重新打开/唤起窗口，顶部状态栏实时更新时钟并支持氛围光场切换；移动端自动切换为清晰堆叠卡片零横向溢出。",
  "scroll-explode":
    "3D 滚动拆解舞台必须随页面滚动及手动分解滑块平滑展开/合拢 5 层等轴三维结构，支持点击任意结构层或下方图层索引高亮检视工程注解，并支持标准工况/极限负载参数切换。",
  "liquid-ink-reveal":
    "首屏水墨流体舞台必须实时响应鼠标/触控移动产生墨韵扩散与流光涟漪，支持切换浓淡墨境（松烟浓墨 / 烟雨淡墨 / 朱砂流金）与流速控制；诗意叙事章节支持交互切换；流体画廊卡片点击弹出静谧策展详情灯箱（支持 ESC 与遮罩关闭）。",
  "scrollytelling-reel":
    "多幕分镜卷轴必须实现左侧固定 2.39:1 电影视口与右侧四幕叙事轨道滚动及点击双轨联动，顶部实时刷新时间码与章节进度；导演手记支持切换三种胶片调色风格并实时更新镜头参数对照。",
  "globe-storyteller":
    "3D 经纬星球画布必须支持真实指针拖拽旋转与惯性自转，点击 5 座全球坐标站点自动平滑旋转聚焦并刷新经纬度、时区与人文叙事卡；跨洲数据看板支持切换航线视图实时更新统计读数。",
  "blank-canvas":
    "全屏自由画布必须支持深色（#07090F）与浅色（#F5F3EE）底色实时切换、背景氛围光场 WebGL 渲染、居中起始排版卡片清晰可读，以及磁吸风格主行动按钮反馈与移动端自适应无横向溢出。",
};

function isSectionEnabled(
  enabledSections: Record<string, boolean>,
  id: string
): boolean {
  return enabledSections[id] !== false;
}

function formatMotionSpeedLabel(speed: number): string {
  const safe = Number.isFinite(speed) ? Math.max(0.25, Math.min(3, speed)) : 1;
  if (safe <= 0.75) return `${safe.toFixed(2)}x（电影慢节奏，舒缓沉稳）`;
  if (safe >= 1.35) return `${safe.toFixed(2)}x（清脆疾速，高响应感）`;
  return `${safe.toFixed(2)}x（标准丝滑节奏）`;
}

function formatSectionsList(
  templateId: TemplateId,
  enabledSections: Record<string, boolean>
): { enabledLines: string; disabledLines: string } {
  const specs = TEMPLATE_SECTIONS[templateId];
  const enabled: string[] = [];
  const disabled: string[] = [];

  specs.forEach((sec, idx) => {
    if (isSectionEnabled(enabledSections, sec.id)) {
      enabled.push(
        `${idx + 1}. **[开启] ${sec.label}**（\`${sec.id}\`）：${sec.summary}`
      );
    } else {
      disabled.push(`- [已关闭，请勿生成] ${sec.label}（\`${sec.id}\`）`);
    }
  });

  return {
    enabledLines:
      enabled.length > 0
        ? enabled.join("\n")
        : "1. 至少保留 Hero 首屏与 CTA 尾屏区块。",
    disabledLines:
      disabled.length > 0 ? disabled.join("\n") : "（无关闭区块，全部生成）",
  };
}

function getAestheticGuidelines(
  templateId: TemplateId,
  accentColor: string
): string {
  switch (templateId) {
    case "cinema-stage":
      return [
        "- **模板定位**：光影剧场 电影视口旗舰站（电影视口展开 + 鼠标速度液态折射 + 速度感应倾斜画廊）。",
        "- **色彩系统（反 AI 廉价味铁律）**：首屏以**温润雪花石画框底（`#EAE7E1`）+ 建筑发丝线十字星标 + 浓墨字（`#111113`）**开场，随滚动视口全屏展开后无缝沉入**曜石黑暗室（`#08080A`）+ 暖象牙白字（`#F5F2EC`）**；品牌强调色严格克制地使用 `" +
          accentColor +
          "` 点缀细线、序号与主行动按钮。",
        "- **严禁事项**：严禁使用廉价霓虹发光、高饱和紫绿渐变、花哨圆角弹窗或堆砌式卡片网格；一切动效服从光学物理阻尼与电影镜头的克制呼吸感。",
        "- **交互灵魂**：桌面端首屏电影视口通过 `clip-path` 随滚动展开至 100% 全屏，内部 WebGL1 液态折射着色器严格受鼠标移动速度门控（静止时零畸变）；画廊卡片随滚动速度柔和惯性倾斜并支持静谧全屏灯箱浏览。",
      ].join("\n");

    case "agency":
      return [
        "- **模板定位**：创意数字机构 / 独立设计工作室大片站（对标 Cuberto / Locomotive / Noomo）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**暖白画廊宣纸底（`#F4F2ED`）+ 浓墨黑字（`#111113`）**为主调，与**深曜石黑（`#0B0B0D`）+ 暖灰白字（`#F4F2ED`）**形成戏剧化章节明暗切换；品牌强调色严格使用 `" +
          accentColor +
          "`。",
        "- **严禁事项**：严禁出现廉价的「黑底 + 荧光紫/荧光绿渐变 + 发光霓虹描边卡片 + 廉价 Emoji 图标」模板味。",
        "- **交互灵魂**：桌面端实现极细圆点自定义磁性语义光标（悬停画廊作品自动变形为带「查看项目」文字的圆环），移动端触摸设备自动隐藏；大留白、强网格、电影感宽画幅。",
      ].join("\n");

    case "saas":
      return [
        "- **模板定位**：现代 AI / SaaS 生产力工具官网（对标 Linear / Raycast / Vercel）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**建筑感冷灰曜石黑（`#090A0F`）+ 1px 金属发丝线（`rgba(255,255,255,0.08)`）+ 冰银文字层级（`#F1F5F9` / `#94A3B8`）**为主调；品牌强调色严格克制地使用 `" +
          accentColor +
          "` 点缀高光与活跃状态。",
        "- **严禁事项**：严禁使用厚重发光彩虹渐变或死板的假静态占位图；产品展示区必须是真正可点击、可筛选、有状态反馈的实时前端代码工作台。",
        "- **交互灵魂**：1px 鼠标追踪径向微光边框、3D 透视展平控制台、清脆物理阻尼微交互与精确的数据排版。",
      ].join("\n");

    case "product-3d":
      return [
        "- **模板定位**：声律实验室 工业声学硬件旗舰发布站（对标 Braun / Dieter Rams / Teenage Engineering / Apple Hardware）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**哑光曜石黑（`#0D0D0F`）+ 阳极原色钛灰（`#D4D4D8` / `#27272A`）+ 等宽工程刻度字**为基底，品牌强调色（博朗工业橙或用户定制色 `" +
          accentColor +
          "`）仅用于旋钮刻度、声学指示灯与主 CTA。",
        "- **严禁事项**：严禁出现赛博朋克霓虹紫光、廉价塑料反光或花哨粒子背景；一切光影服从金属拉丝与哑光阻尼的工业克制感。",
        "- **交互灵魂**：交互式 3D 硬件舞台（随鼠标微倾并支持实时切换曜石黑 / 原色钛 / 阳极橙三种机身饰面）、工艺层拆解与精密声学规格切换。",
      ].join("\n");

    case "editorial":
      return [
        "- **模板定位**：器物志 当代手工艺与美学典藏杂志（对标 Kinfolk / Cereal / Casa Brutus）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**温润象牙档案纸（`#FAF8F4`）+ 深炭墨（`#1C1917`）+ 温石灰（`#78716C`）**构成极高阅读舒适度的出版物纸感；品牌强调色 `" +
          accentColor +
          "` 克制地用于印章、刊号与图版标记。",
        "- **排版与严禁事项**：标题与引文优先使用国内优雅衬线字体栈（`\"Songti SC\", \"Noto Serif SC\", \"STSong\", Georgia, serif`）；严禁深色发光卡片、厚重圆角按钮与营销弹窗味。",
        "- **交互灵魂**：ScrollTrigger scrub 驱动的长文随笔逐字显影、跨页图版画册切换与可筛选可详读的器物编目档案。",
      ].join("\n");

    case "architecture":
      return [
        "- **模板定位**：筑境空间 建筑与空间设计事务所官网（对标 David Chipperfield / Zumthor / 瑞士国际主义平面网格）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**清水混凝土石材灰（`#ECEAE4`）+ 建筑碳黑（`#1A1A18`）+ 1px 制图坐标发丝线（`rgba(26,26,24,0.12)`）**为主调；品牌强调色 `" +
          accentColor +
          "` 仅用于标高线、剖面指示与活跃楼层。",
        "- **严禁事项**：严禁花哨渐变阴影与大圆角卡片；所有容器坚持锐利几何倒角、精确对齐的瑞士多栏网格与克制的图纸比例感。",
        "- **交互灵魂**：日照三时段空间光影研究切换，以及 B1 / 1F / 2F 三层交互式建筑平面图切换器（实时联动 SVG 图纸与标高跨度数据）。",
      ].join("\n");

    case "cinematic":
      return [
        "- **模板定位**：暗房影业 独立电影制片与 35mm 放映档案站（对标 A24 / Criterion Collection / MUBI）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**极黑暗房底色（`#050507`）+ 银盐暖白（`#E5E2DC`）+ 暗灰字幕层（`#7A7873`）**为主调；品牌强调色 `" +
          accentColor +
          "` 仅点缀胶片场记时间码、REC 指示点与主按钮。",
        "- **视觉特征与严禁事项**：全局呈现 2.39:1 变形宽银幕上下遮幅与极其克制的 35mm 胶片颗粒叠加层；严禁廉价科技蓝光、常规 SaaS 卡片布局或多余装饰线条。",
        "- **交互灵魂**：导演手记滚动显影、三幕（潜影 / 显影 / 定影）交互式宽银幕分镜放映卷与可按部门筛选的影展级片尾字幕表。",
      ].join("\n");

    case "fashion":
      return [
        "- **模板定位**：素序高定 当代高级定制时装屋官网（对标 The Row / Celine / Lemaire / Balenciaga Couture）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**纯白画廊底（`#FFFFFF`）+ 曜石黑字与高反差细线（`#0A0A0A`）+ 浅灰留白辅助层（`#F5F5F4`）**构成极度克制的奢华画廊气场；品牌强调色（高定绯红 `#991B1B` 或用户定制色 `" +
          accentColor +
          "`）仅克制地用于季号印记、Look 编号高亮与主 CTA 悬停态。",
        "- **严禁事项**：严禁使用大圆角阴影卡片、廉价渐变背景、电商促销角标或花哨图标；坚持刀锋般锐利的 0px 倒角、大尺度画幅留白与时装杂志级字距控制。",
        "- **交互灵魂**：三季高定 Lookbook 交互切换器（2026 春夏素丝 / 2026 秋冬曜黑 / 高定胶囊绯红）+ 点击任意造型打开高定面料与剪裁灯箱 + 工坊工艺档案交互切换。",
      ].join("\n");

    case "gallery":
      return [
        "- **模板定位**：白盒美术馆 当代艺术策展与数字馆藏导览站（对标 Tate Modern / MoMA / Fondation Beyeler / White Cube）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**美术馆墙面灰白（`#F7F7F5`）+ 展签炭黑（`#111111`）+ 真实物理 14px 白色画框卡纸装裱（`#FFFFFF` 宽边 + 极细投影）**营造白盒空间质感；品牌强调色（国际群青 `#1D4ED8` 或用户定制色 `" +
          accentColor +
          "`）仅用于展厅编号、语音导览播放进度条与预约入口。",
        "- **严禁事项**：严禁使用霓虹渐变、娱乐化动效或破坏墙面呼吸感的拥挤网格；所有作品必须保留物理画框卡纸与标准博物馆展签（艺术家、年份、媒材、尺寸）。",
        "- **交互灵魂**：三展厅（一号 / 二号 / 三号展厅）策展导览切换 + 点击任意装裱作品打开带语音导览播放控制与策展解说的灯箱弹窗 + 策展人手记滚动显影。",
      ].join("\n");

    case "spatial-3d":
      return [
        "- **模板定位**：穹境空间 全屏常驻 3D 摄影机雕塑漫游旗舰站（对标 pear.no / grandecharte.co — 彻底告别传统垂直 PPT 切片）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**深空建筑石墨黑（`#0A0B0D`）+ 极细 1px 建筑发丝线（`rgba(244,242,237,0.14)`）+ 雕塑暖石白（`#F4F2ED`）**构成博物馆级的空间纵深感；品牌强调色 `" +
          accentColor +
          "` 仅克制地用于 HUD 焦距刻度、星标焦点与主 CTA。",
        "- **严禁事项**：严禁做成常规上下堆叠的 SaaS 卡片页或廉价赛博朋克霓虹发光；3D 雕塑世界必须全屏常驻，四角保留建筑十字星标 HUD 与实时焦距/坐标读数。",
        "- **交互灵魂**：电影开场百分比帷幕揭示 + 滚轮景深推拉驱动 3D 摄影机穿越建筑章节 + 多机位视角切换与空间档案灯箱。",
      ].join("\n");

    case "infinite-portfolio":
      return [
        "- **模板定位**：异维工坊 2.5D 无限拖拽/缩放作品画布与可玩互动简历（对标 Gufram / Deriva / Weisdevice — 打破垂直翻页的自由探索画布）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**触感制图工作台暖灰纸底（`#EFECE6`）+ 极细坐标点阵 + 浓墨黑（`#141413`）+ 物理纸卡微阴影**营造实体建筑师工作台质感；品牌强调色 `" +
          accentColor +
          "` 仅用于画布缩放刻度、选中标签与磁吸印章。",
        "- **严禁事项**：严禁退化为普通垂直博客列表或廉价深色渐变作品集；首屏必须是真正可拖拽平移、可缩放、可复位的 2.5D 无限画布舞台。",
        "- **交互灵魂**：鼠标/触控惯性拖拽 2.5D 作品散落画布 + 0.6x–1.6x 缩放与坐标 HUD + 点击作品卡弹出档案详情 + 触感互动履历时间轴。",
      ].join("\n");

    case "interactive-pitch":
      return [
        "- **模板定位**：星图纪元 滚轮数据叙事与 3D 脉冲飞线地球互动 BP/年报（机构级可玩数据新闻与融资路演）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**深邃轨道曜石黑（`#07090F`）+ 冰川数据白（`#F8FAFC`）+ 1px 精密图表刻度线（`rgba(148,163,184,0.16)`）**打造专业金融数据出版级公信力；品牌强调色 `" +
          accentColor +
          "` 用于 3D 地球脉冲飞线、关键数据高光与情景激活态。",
        "- **严禁事项**：严禁使用静态假图表图片、花哨 3D 立体饼图或夸张营销弹幕；所有数据指标与飞线地球必须由真实代码驱动并支持情景/区域实时联动。",
        "- **交互灵魂**：可拖拽旋转的 3D 脉冲飞线地球（支持全球/亚太/欧美区域切换）+ 保守/基准/爆发三情景实时联动 KPI 与图表 + 交互式里程碑路线图。",
      ].join("\n");

    case "particle-morph":
      return [
        "- **模板定位**：星尘形变 实时 3D 粒子交互宇宙旗舰站（数千微粒随念成型与空间场域叙事）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**深空曜石黑（`#05070D`）+ 星尘银白（`#F8FAFC`）+ 1px 精密坐标发丝线（`rgba(248,250,252,0.12)`）**为基底；品牌强调色 `" +
          accentColor +
          "` 与柔紫光晕用于粒子能量核心与激活形态胶囊。",
        "- **严禁事项**：严禁做成堆砌式垂直幻灯片或廉价闪烁霓虹特效；粒子光点保持柔和散景边缘与物理阻尼插值，确保文字层次清晰可读。",
        "- **交互灵魂**：全屏常驻粒子舞台支持点击 4 种三维几何形态（星云星环 / 莫比乌斯 / 量子球体 / 流体声波）与滚轮双轨平滑形变，鼠标划过产生细腻的磁力排斥与涡旋扰动。",
      ].join("\n");

    case "morph-studio-3d":
      return [
        "- **模板定位**：幻形工坊 3D 实时变装与材质重塑舞台（高定数字摄影棚级换肤交互体验）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**高定暗棚底色（`#0A0B0E`）+ 随当前造型平滑切换的环境染色光场 + 1px 金属细线**构成高质感工作室舞台；品牌强调色 `" +
          accentColor +
          "` 点缀激活造型、光学扫描线与主 CTA。",
        "- **严禁事项**：严禁使用廉价塑料感纯色球体或刺眼彩虹背景；所有材质切换必须体现金属拉丝、琉璃折射、哑光吸光与全息线框的真实反差。",
        "- **交互灵魂**：360° 指针拖拽旋转中央雕塑 + 底部悬浮 5 套一键变装胶囊（液态铬银 / 虹彩琉璃 / 哑光黑曜 / 全息霓虹 / 暖金丝绒），切换瞬间伴随光学扫描线扫过与 PBR 参数面板联动。",
      ].join("\n");

    case "creator-persona":
      return [
        "- **模板定位**：个体引力 爆款独立创作者与交互设计师个人名片站（高记忆点数字身份中枢）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**深邃暗玻璃底（`#07080C`）+ 通透半透明磨砂玻璃卡片（`rgba(255,255,255,0.04)`）+ 1px 镜面高光描边**为基底；品牌强调色 `" +
          accentColor +
          "` 克制点缀在线脉冲状态点、Dock 弹簧指示器与技能高亮。",
        "- **严禁事项**：严禁做成老套的纯白简历表格或过度拥挤的链接堆砌页；保持呼吸感、极简 Bento 几何秩序与原生系统指针。",
        "- **交互灵魂**：首屏 3D 倾斜全息个人名片（光标跟随镜面扫光）+ 鼠标流体光带背景 + 底部悬浮 4 章节交互 Dock + 磁吸作品 Bento 卡片与一键复制邮箱。",
      ].join("\n");

    case "prism-optics":
      return [
        "- **模板定位**：棱镜视界 长虹玻璃光学交互站（实时光学着色器与建筑摄影策展体验）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**暗室光学深蓝黑（`#07090E`）+ 清冷银白文字（`#F1F5F9`）+ 极细光学刻度发丝线**构建实验室级玻璃质感；品牌强调色 `" +
          accentColor +
          "` 驱动长虹玻璃色散边缘与活跃光学滤镜指示。",
        "- **严禁事项**：严禁使用厚重模糊遮挡正文或低帧率卡顿滤镜；着色器保持 WebGL1 兼容、60fps 流畅运行并附优雅 CSS 降级。",
        "- **交互灵魂**：实时切换 3 种光学滤镜（长虹玻璃折射 / 像素半调点阵 / 四色流体网格）+ 折射强度与棱镜密度滑块实时调节 + 双轨速度响应动效带 + 滚轮中心锐化对焦画廊。",
      ].join("\n");

    case "depth-tunnel":
      return [
        "- **模板定位**：时空回廊 3D Z 轴纵深漫游画廊（打破传统垂直翻页的沉浸式三维穿行展廊）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**深邃展厅曜石黑（`#06070A`）+ 暖象牙展签白（`#F5F2EC`）+ 1px 消失点建筑透视网格线**营造美术馆空间纵深；品牌强调色 `" +
          accentColor +
          "` 点缀深度刻度标尺、激活展品节点与主 CTA。",
        "- **严禁事项**：严禁退化为普通垂直滚动图片墙；桌面端必须呈现真实的 Z 轴三维透视推拉穿行，移动端（390px）自动优雅切换为无横向溢出的纵深索引体验。",
        "- **交互灵魂**：固定视口三维透视空间随滚轮与 01–06 章节胶囊/前进后退键平滑穿行 6 幅悬浮画框 + 光标柔和空间倾斜视角 + 点击画框进入全屏策展聚焦。",
      ].join("\n");

    case "gravity-playground":
      return [
        "- **模板定位**：引力游乐场 2D 物理碰撞创意实验站（高触感重力沙盒与独立交互实验室）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**暖灰画纸底（`#F3F1EB`）+ 建筑碳黑（`#121214`）+ 清晰几何描边卡片**构成极强辨识度的瑞士实验风格；品牌强调色 `" +
          accentColor +
          "` 用于高亮物理胶囊、引力触发器与主 CTA。",
        "- **严禁事项**：严禁做成死板静态文字排版或廉价发光粒子；物理沙盒必须拥有真实重力加速度、边界弹性反弹与鼠标抓抛交互。",
        "- **交互灵魂**：鼠标/触控直接抓取并甩动重力胶囊与几何模块 + 零重力悬浮开关 + 引力冲击波脉冲与一键复位 + 案例实验灯箱。",
      ].join("\n");

    case "web-os-studio":
      return [
        "- **模板定位**：云境桌面 交互式多窗口 Web OS 创意工作室（打破常规长图页面的桌面操作系统式体验）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**深邃夜幕蓝黑（`#090C14`）+ 细腻磨砂玻璃窗体（`rgba(18,22,34,0.76)`）+ 1px 半透明高光描边**营造沉浸式数字桌面；品牌强调色 `" +
          accentColor +
          "` 用于活跃窗口指示、Dock 聚焦点与终端高光。",
        "- **严禁事项**：严禁做成伪静态桌面截图；窗口必须真正可拖拽移动、可置顶聚焦、可关闭并通过 Dock 重新打开，且移动端无横向溢出。",
        "- **交互灵魂**：实时顶部系统状态栏 + 多扇可拖拽毛玻璃窗口（关于 / 案例 / 终端 / 视觉实验室）+ 底部悬浮 Dock 快捷唤起。",
      ].join("\n");

    case "scroll-explode":
      return [
        "- **模板定位**：解构视界 3D 滚动分层拆解旗舰站（工业级多层级精密拆解与工程叙事）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**哑光工程曜石黑（`#08090C`）+ 精密钛灰发丝线（`rgba(244,244,245,0.14)`）+ 冰白工程刻度字**营造实验室级精密质感；品牌强调色 `" +
          accentColor +
          "` 克制点缀展开比例读数、当前聚焦层与主 CTA。",
        "- **严禁事项**：严禁使用花哨彩虹光效或静态平面图；5 层三维结构必须随滚动与滑块实时沿 Z/Y 轴分离并联动展示工程注解。",
        "- **交互灵魂**：滚轮与手动滑块双轨驱动 5 层等轴三维结构展开 + 点击图层实时高亮拆解说明 + 双工况工程规格矩阵切换。",
      ].join("\n");

    case "liquid-ink-reveal":
      return [
        "- **模板定位**：水墨流光 流体交互站（融合东方宣纸留白美学与实时水墨流体光影渲染的数字旗舰）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**温润宣纸素白（`#F5F2EB`）+ 松烟浓墨字（`#121316`）+ 极细纸墨分隔线（`rgba(18,19,22,0.12)`）**营造高质感东方策展呼吸感；品牌强调色 `" +
          accentColor +
          "` 克制点缀印章标识、流体光晕与主 CTA。",
        "- **严禁事项**：严禁使用荧光霓虹渐变、厚重暗黑卡片或廉价古风素材堆砌；标题优先使用国内商业安全衬线字体栈（`\"Songti SC\", \"Noto Serif SC\", \"STSong\", Georgia, serif`），一切流体动效保持细腻阻尼与高可读性。",
        "- **交互灵魂**：原生 WebGL1 水墨流体渲染 + 光标涟漪扩散画布 + 三境墨韵（松烟浓墨 / 烟雨淡墨 / 朱砂流金）实时切换 + 诗意章节切换与静谧作品灯箱。",
      ].join("\n");

    case "scrollytelling-reel":
      return [
        "- **模板定位**：卷轴叙事 电影分镜站（以 2.39:1 宽银幕电影视口与滚动叙事轨道为核心的沉浸式长卷体验）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**暗室胶片黑（`#08090C`）+ 银盐暖白字（`#F4F1EA`）+ 1px 暗房画幅细线（`rgba(244,241,234,0.13)`）**构建影院放映级质感；品牌强调色 `" +
          accentColor +
          "` 仅点缀实时时间码 HUD、活跃幕次边框与主 CTA。",
        "- **严禁事项**：严禁退化为普通图文博客或廉价科技蓝光模板；宽银幕视口必须保持 2.39:1 电影比例、清晰焦段与时间码元数据。",
        "- **交互灵魂**：左侧固定宽银幕视口与右侧四幕叙事轨道实时联动 + 顶部时间码进度同步 + 导演手记三档胶片调色风格实时切换。",
      ].join("\n");

    case "globe-storyteller":
      return [
        "- **模板定位**：星球坐标 3D 全球漫游站（以可拖拽 3D 经纬星球与跨洲叙事节点为核心的空间地理体验）。",
        "- **色彩系统（反 AI 廉价味铁律）**：以**深空星轨曜石蓝黑（`#060913`）+ 星图冰白字（`#F1F5F9`）+ 1px 精密经纬发丝线（`rgba(148,163,184,0.18)`）**塑造高可信度地理图集气质；品牌强调色 `" +
          accentColor +
          "` 用于大圆脉冲航线、当前选中城市信标与经纬度 HUD。",
        "- **严禁事项**：严禁使用静态世界地图截图或刺眼炫彩地球；3D 经纬球体必须由实时代码绘制并支持真实拖拽旋转、惯性自转与点击城市平滑对焦。",
        "- **交互灵魂**：可拖拽 3D 交互星球 + 5 座全球城市坐标一键聚焦与叙事卡联动 + 跨洲航线多视图遥测数据看板。",
      ].join("\n");

    case "blank-canvas":
      return [
        "- **模板定位**：空白自由画布（极简、克制的自由搭建起点，适合从零组合文字、图像、按钮与全屏背景着色器）。",
        "- **色彩系统（反 AI 廉价味铁律）**：支持**深邃暗夜底（`#07090F`）+ 冰白字（`#F5F7FB`）**与**温润纸白底（`#F5F3EE`）+ 浓墨字（`#111216`）**双底色无损切换；品牌强调色 `" +
          accentColor +
          "` 克制点缀标识光点、极淡氛围光晕与主行动按钮。",
        "- **严禁事项**：严禁塞入多余装饰卡片、刺眼荧光霓虹边框或干扰创作视线的冗余区块，保持纯净建筑级留白与清晰层次。",
        "- **交互灵魂**：全屏氛围画布 + 一键明暗底色切换 + 居中可编辑起始卡片与流畅进场动效。",
      ].join("\n");
  }
}

const PLUGIN_LABELS_ZH: Record<string, string> = {
  default: "模板原生默认（default）",
  "spatial-camera-3d": "3D 摄影机雕塑世界（spatial-camera-3d）",
  "interactive-globe-3d": "3D 脉冲飞线地球（interactive-globe-3d）",
  "aurora-fluid-shader": "流体极光着色器（aurora-fluid-shader）",
  "silk-wave-shader": "丝绸光影波纹着色器（silk-wave-shader）",
  "chromatic-blob-shader": "色散液态球着色器（chromatic-blob-shader）",
  "liquid-glass-grid": "液态玻璃网格场（liquid-glass-grid）",
  "particle-field-3d": "3D 空间粒子场（particle-field-3d）",
  "fluted-glass-shader": "长虹玻璃光学折射着色器（fluted-glass-shader）",
  "ascii-dither-shader": "像素半调点阵光场着色器（ascii-dither-shader）",
  "mouse-trail-fluid-shader": "鼠标流体光带拖尾着色器（mouse-trail-fluid-shader）",
  "mesh-aurora-gradient": "四色有机流体网格渐变（mesh-aurora-gradient）",
  "kinetic-ticker-ribbon": "速度响应双轨动效徽章带（kinetic-ticker-ribbon）",
  "kinetic-split-headline": "动能中文分词大标题（kinetic-split-headline）",
  "scramble-decode-text": "解码矩阵动效文字（scramble-decode-text）",
  "scroll-highlight-story": "滚动逐句点亮叙事（scroll-highlight-story）",
  "magnetic-button": "物理弹簧磁吸按钮（magnetic-button）",
  "infinite-drag-canvas": "2.5D 无限拖拽作品画布（infinite-drag-canvas）",
  "card-stack-deck": "物理叠卡抽屉画廊（card-stack-deck）",
  "curtain-reveal-image": "幕布揭示视差画幅（curtain-reveal-image）",
  "scroll-explode-viewer": "滚动拆解三维视图（scroll-explode-viewer）",
};

function describePluginId(id: string | undefined): string {
  const key = id && id.trim() ? id.trim() : "default";
  return PLUGIN_LABELS_ZH[key] ?? `\`${key}\``;
}

function formatWhiteboardPluginsSection(
  plugins: WhiteboardPluginBindings | undefined,
  headingPrefix: string
): string {
  if (!plugins) return "";

  const lines: string[] = [
    `${headingPrefix} 白板已挂载动效积木组合`,
    `- **舞台/背景积木（\`stagePlugin\`）**：${describePluginId(plugins.stagePlugin)}`,
    `- **主标题动效积木（\`headlinePlugin\`）**：${describePluginId(plugins.headlinePlugin)}`,
    `- **主按钮交互积木（\`buttonPlugin\`）**：${describePluginId(plugins.buttonPlugin)}`,
    `- **画廊/展示区积木（\`galleryPlugin\`）**：${describePluginId(plugins.galleryPlugin)}`,
    `- **电影开场帷幕（\`enablePreloader\`）**：${plugins.enablePreloader ? "开启（`true`，首屏先呈现 00%→100% 计数与双开帷幕揭示动画）" : "关闭（`false`）"}`,
    `- **Web Audio 触感微音效（\`soundEnabled\`）**：${plugins.soundEnabled ? "开启（`true`，内置原生 Web Audio 振荡器合成点击/悬停微音效与右下角静音开关，零外部音频文件）" : "关闭（`false`）"}`,
  ];

  const paramEntries = Object.entries(plugins.pluginParams ?? {}).filter(
    ([, val]) => val && typeof val === "object" && Object.keys(val).length > 0
  );

  if (paramEntries.length > 0) {
    lines.push("- **已调优积木参数（`pluginParams`，请作为初始值精确写入代码）**：");
    for (const [pluginId, paramMap] of paramEntries) {
      const pairs = Object.entries(paramMap)
        .map(([k, v]) => `\`${k}=${JSON.stringify(v)}\``)
        .join("，");
      lines.push(`  - ${describePluginId(pluginId)}：${pairs}`);
    }
  }

  return "\n" + lines.join("\n") + "\n";
}

export interface WhiteboardNodeTransformExport {
  x: number;
  y: number;
  scale: number;
  fontSize?: number;
  color?: string;
  opacity?: number;
  zIndex?: number;
  hidden?: boolean;
}

export interface WhiteboardCustomMediaExport {
  dataUrl: string;
  fileName?: string;
  effect: string;
  dimOpacity: number;
  filmGrain: boolean;
  focalY: number;
}

export interface WhiteboardExportExtras {
  nodeTransforms?: Record<string, WhiteboardNodeTransformExport>;
  customMedia?: WhiteboardCustomMediaExport | null;
  universalOverrides?: Record<string, UniversalElementOverride>;
  freeNodes?: FreeformNode[];
}

const CUSTOM_MEDIA_EFFECT_LABELS: Record<string, string> = {
  "ken-burns": "电影推拉漫游（ken-burns 缓慢缩放平移）",
  "parallax-dof": "鼠标视差景深（parallax-dof 跟随微移）",
  "soft-blur": "柔和氛围虚化（soft-blur 呼吸光影）",
  "liquid-ripple": "液态微澜律动（liquid-ripple）",
  static: "静态全幅高清铺底（static）",
};

function formatWhiteboardExtrasSection(
  extras?: WhiteboardExportExtras
): string {
  if (!extras) return "";

  const lines: string[] = [];
  const media = extras.customMedia;
  if (media && typeof media.dataUrl === "string" && media.dataUrl.trim()) {
    const effectLabel =
      CUSTOM_MEDIA_EFFECT_LABELS[media.effect] ??
      `自定义动效（${media.effect || "ken-burns"}）`;
    const dimPct = Math.round(
      Math.min(0.95, Math.max(0, Number.isFinite(media.dimOpacity) ? media.dimOpacity : 0.35)) * 100
    );
    const focalY = Math.round(
      Math.min(100, Math.max(0, Number.isFinite(media.focalY) ? media.focalY : 50))
    );
    const mediaLabel = media.fileName ? `「${media.fileName}」` : "用户上传的全屏背景图";
    lines.push(
      `- **自定义全屏背景图**：已配置 ${mediaLabel} 作为首屏全幅铺底背景（\`object-fit: cover\`，纵向焦点 \`object-position: 50% ${focalY}%\`），背景动效为 **${effectLabel}**，暗化压暗遮罩透明度 \`${dimPct}%\`，胶片颗粒质感：${media.filmGrain ? "开启" : "关闭"}（在生成代码中请预留全屏背景图层容器与对应 CSS 动画，便于直接替换图片资源）。`
    );
  }

  const transforms = extras.nodeTransforms;
  if (transforms && typeof transforms === "object") {
    const adjustedLines: string[] = [];
    for (const [slotId, t] of Object.entries(transforms)) {
      if (!t || typeof t !== "object") continue;
      const parts: string[] = [];
      const x = Number.isFinite(t.x) ? Math.round(t.x) : 0;
      const y = Number.isFinite(t.y) ? Math.round(t.y) : 0;
      const scale = Number.isFinite(t.scale) ? Number(t.scale.toFixed(2)) : 1;
      if (x !== 0 || y !== 0) parts.push(`位移 \`translate(${x}px, ${y}px)\``);
      if (scale !== 1) parts.push(`缩放 \`scale(${scale})\``);
      if (typeof t.fontSize === "number" && Number.isFinite(t.fontSize)) {
        parts.push(`字号 \`${Math.round(t.fontSize)}px\``);
      }
      if (typeof t.color === "string" && t.color.trim()) {
        parts.push(`文字颜色 \`${t.color.trim()}\``);
      }
      if (
        typeof t.opacity === "number" &&
        Number.isFinite(t.opacity) &&
        t.opacity !== 1
      ) {
        parts.push(`不透明度 \`${Number(t.opacity.toFixed(2))}\``);
      }
      if (typeof t.zIndex === "number" && Number.isFinite(t.zIndex)) {
        parts.push(`层级 \`z-index: ${Math.round(t.zIndex)}\``);
      }
      if (t.hidden) {
        parts.push("状态：`隐藏 (display: none)`");
      }
      if (parts.length > 0) {
        adjustedLines.push(`  - 插槽 \`[data-wb-slot="${slotId}"]\`：${parts.join("，")}`);
      }
    }
    if (adjustedLines.length > 0) {
      lines.push("- **画布自由拖拽与样式微调（请按以下偏移与样式精确还原）**：");
      lines.push(...adjustedLines);
    }
  }

  const overrides = extras.universalOverrides;
  if (overrides && typeof overrides === "object") {
    const overrideLines: string[] = [];
    for (const [elId, ov] of Object.entries(overrides)) {
      if (!ov || typeof ov !== "object") continue;
      const parts: string[] = [];
      if (ov.hidden) {
        parts.push("状态：`隐藏 (display: none)`");
      } else {
        if (typeof ov.text === "string") {
          const snippet = ov.text.length > 48 ? `${ov.text.slice(0, 48)}…` : ov.text;
          parts.push(`改写文案为「${snippet}」`);
        }
        if (typeof ov.imageSrc === "string" && ov.imageSrc.trim()) {
          parts.push("已替换为自定义图片资源");
        }
        const dx = Number.isFinite(ov.dx) ? Math.round(ov.dx) : 0;
        const dy = Number.isFinite(ov.dy) ? Math.round(ov.dy) : 0;
        const scale = Number.isFinite(ov.scale) ? Number(ov.scale.toFixed(2)) : 1;
        if (dx !== 0 || dy !== 0) parts.push(`位移 \`translate(${dx}px, ${dy}px)\``);
        if (scale !== 1) parts.push(`缩放 \`scale(${scale})\``);
        if (
          typeof ov.fontSizeDelta === "number" &&
          Number.isFinite(ov.fontSizeDelta) &&
          ov.fontSizeDelta !== 0
        ) {
          const sign = ov.fontSizeDelta > 0 ? "+" : "";
          parts.push(`字号调整 \`${sign}${Math.round(ov.fontSizeDelta)}px\``);
        }
        if (typeof ov.color === "string" && ov.color.trim()) {
          parts.push(`颜色 \`${ov.color.trim()}\``);
        }
        if (
          typeof ov.opacity === "number" &&
          Number.isFinite(ov.opacity) &&
          ov.opacity !== 1
        ) {
          parts.push(`不透明度 \`${Number(ov.opacity.toFixed(2))}\``);
        }
        if (typeof ov.borderRadius === "number" && Number.isFinite(ov.borderRadius)) {
          parts.push(`圆角 \`${Math.round(ov.borderRadius)}px\``);
        }
        if (ov.imageFilter && ov.imageFilter !== "none") {
          parts.push(`影像质感 \`${ov.imageFilter}\``);
        }
        if (ov.motionPreset && ov.motionPreset !== "none") {
          parts.push(`交互动效 \`${ov.motionPreset}\`（触发：\`${ov.trigger ?? "enter"}\`）`);
        }
      }
      if (parts.length > 0) {
        overrideLines.push(`  - 元素 \`[data-ms-id="${elId}"]\`：${parts.join("，")}`);
      }
    }
    if (overrideLines.length > 0) {
      lines.push("- **画布全元素直点直改覆盖（请精确保留以下内容、位置与动效）**：");
      lines.push(...overrideLines);
    }
  }

  const freeNodes = extras.freeNodes;
  if (Array.isArray(freeNodes) && freeNodes.length > 0) {
    const visibleFree = freeNodes.filter((n) => n && !n.hidden);
    if (visibleFree.length > 0) {
      lines.push("- **画布自由新增悬浮图层（请以绝对定位叠层精确还原）**：");
      for (const node of visibleFree) {
        const descParts: string[] = [
          `类型 \`${node.kind}\``,
          `坐标 \`(${Math.round(node.x)}px, ${Math.round(node.y)}px)\``,
          `宽 \`${Math.round(node.width)}px\``,
        ];
        if (node.scale !== 1) descParts.push(`缩放 \`${Number(node.scale.toFixed(2))}x\``);
        if (node.text) descParts.push(`文案「${node.text}」`);
        if (node.effectId) descParts.push(`特效 \`${node.effectId}\``);
        if (node.motionPreset && node.motionPreset !== "none") {
          descParts.push(`动效 \`${node.motionPreset}\`（\`${node.trigger ?? "enter"}\`）`);
        }
        lines.push(`  - 图层「${node.label}」：${descParts.join("，")}`);
      }
    }
  }

  if (lines.length === 0) return "";
  return `\n### 自定义背景与自由排版微调\n${lines.join("\n")}\n`;
}

/**
 * Generates a structured Chinese single-file interactive webpage AI prompt
 * that outputs a single self-contained zero-build `.html` file runnable
 * directly in any browser or web preview sandbox.
 */
export function buildTemplateDomesticPrompt(
  templateId: TemplateId,
  config: TemplateConfig,
  whiteboardExtras?: WhiteboardExportExtras
): string {
  const templateTitle = TEMPLATE_TITLES_ZH[templateId];
  const { enabledLines, disabledLines } = formatSectionsList(
    templateId,
    config.enabledSections
  );
  const aesthetic = getAestheticGuidelines(templateId, config.accentColor);
  const webglRule = config.enableWebGL
    ? `- **原生 WebGL GLSL 着色器背景（已开启）**：在 Hero 背景内联原生 WebGL1 \`<canvas>\` 片段着色器（不依赖 Three.js/OGL 大包），实现与品牌色 \`${config.accentColor}\` 呼应的 60fps 丝滑光影流场；自动限制 \`dpr <= 1.5\`，使用 \`IntersectionObserver\` 在离屏时暂停渲染，并在 \`prefers-reduced-motion: reduce\` 或不支持 WebGL 时平滑降级为优雅 CSS 径向渐变。`
    : `- **轻量静态光影背景（WebGL 已关闭）**：不初始化 WebGL 上下文，改用高性能多层 CSS 径向光晕与细微建筑噪点/网格纹理，保证极速首屏与低功耗。`;
  const fontRule =
    templateId === "editorial" || templateId === "fashion"
      ? `标题与重点叙事使用国内优雅衬线字体栈 \`"Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif\`，正文与技术元数据辅以无衬线栈 \`"PingFang SC", "HarmonyOS Sans SC", "MiSans", system-ui, sans-serif\`，严禁外链 Google Fonts 导致国内卡顿。`
      : `使用国内高颜值无闪烁系统字体栈：\`"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif\`，严禁外链 Google Fonts 导致国内卡顿。`;
  const pluginsBlock = formatWhiteboardPluginsSection(
    config.plugins,
    "## 三、"
  );
  const extrasBlock = formatWhiteboardExtrasSection(whiteboardExtras);
  const aestheticHeading = config.plugins ? "## 四、" : "## 三、";
  const sectionsHeading = config.plugins ? "## 五、" : "## 四、";
  const checklistHeading = config.plugins ? "## 六、" : "## 五、";

  return `# 单文件交互网页 AI 提示词：生成电影级动效整站（独立可运行 HTML）

请你扮演顶级创意前端工程师与美术指导，为我一次性编写一个**可直接运行、惊艳流畅的单个完整 \`.html\` 文件**。

## 一、强制输出契约（必须严格遵守）
1. **必须输出单个自包含 \`.html\` 文件**：所有 HTML、CSS（\`<style>\`）与 JavaScript（\`<script>\`）全部内联在同一文件中，**严禁**输出 React / Next.js / Vite / npm / 多文件目录结构，确保粘贴进任意网页预览沙盒或双击本地浏览器即可直接运行，零构建步骤、零报错。
2. **国内免翻墙高速 CDN 与优雅降级**：
   - 动效库优先使用国内高速镜像（\`cdn.staticfile.net\` 或 \`npm.elemecdn.com\`），并配置 \`onerror\` 自动回退到 \`cdn.jsdelivr.net\`：
     - GSAP 3：\`https://cdn.staticfile.net/gsap/3.12.5/gsap.min.js\`
     - ScrollTrigger：\`https://cdn.staticfile.net/gsap/3.12.5/ScrollTrigger.min.js\`
     - Lenis 平滑滚动：\`https://cdn.staticfile.net/lenis/1.1.14/lenis.min.js\`（或 \`https://npm.elemecdn.com/lenis@1.1.14/dist/lenis.min.js\`）
   - 若离线或 CDN 不可达，页面内容必须默认完整可见，交互通过原生 JS 优雅降级，绝不白屏。
3. **中文字体与原生中文分词动效**：
   - ${fontRule}
   - 等待 \`document.fonts.ready\` 后，使用浏览器原生 \`Intl.Segmenter('zh-CN', { granularity: 'word' })\` 对主标题进行真正的中文按词切分，包裹 \`overflow: hidden\` 遮罩层实现优雅的逐词升起动效。
4. **响应式与零横向溢出**：
   - 完整适配桌面端（1440px）与移动端（390px），根节点设置 \`overflow-x: clip\`，严禁出现任何横向滚动条。

## 二、品牌与定制参数（请原样嵌入页面）
- **模板风格**：${templateTitle}
- **品牌名称（brandName）**：${config.brandName}
- **主标题（heroTitle）**：${config.heroTitle}
- **副标题（heroSubtitle）**：${config.heroSubtitle}
- **品牌强调色（accentColor）**：\`${config.accentColor}\`
- **全局动效倍率（motionSpeed）**：${formatMotionSpeedLabel(config.motionSpeed)}（所有 GSAP 时长均按 \`基础时长 / ${config.motionSpeed}\` 换算）
- **WebGL 着色器开关（enableWebGL）**：${config.enableWebGL ? "开启" : "关闭"}
- **主行动按钮文案（ctaText）**：${config.ctaText}
${extrasBlock}${pluginsBlock}
${aestheticHeading}视觉美学指导（去 AI 模板味）
${aesthetic}
${webglRule}

${sectionsHeading}页面区块结构（按以下开关精确生成）
### 需要生成的区块：
${enabledLines}

### 不需要生成的区块：
${disabledLines}

${checklistHeading}动效与交互细节清单
- **平滑滚动**：初始化 Lenis 并通过 \`gsap.ticker\` 同步 ScrollTrigger（检测到 \`prefers-reduced-motion: reduce\` 时自动关闭）。
- **物理磁吸按钮**：主 CTA 按钮（文案：「${config.ctaText}」）具备鼠标接近时的平滑磁吸跟随与松手弹性回弹效果。
- **真实可交互内容**：${TEMPLATE_INTERACTION_CHECKLIST[templateId]}

请直接输出完整、无需任何省略（不要写 \`// 此处省略...\`）的单文件 HTML 代码。`;
}

/**
 * Generates a structured React + TypeScript + Tailwind + GSAP developer prompt
 * for standard frontend engineering workflows (标准前端工程包).
 */
export function buildTemplateDeveloperPrompt(
  templateId: TemplateId,
  config: TemplateConfig
): string {
  const templateTitle = TEMPLATE_TITLES_EN[templateId];
  const { enabledLines, disabledLines } = formatSectionsList(
    templateId,
    config.enabledSections
  );
  const aesthetic = getAestheticGuidelines(templateId, config.accentColor);
  const pluginsBlock = formatWhiteboardPluginsSection(
    config.plugins,
    "## 2."
  );
  const artNum = config.plugins ? "3" : "2";
  const archNum = config.plugins ? "4" : "3";
  const secNum = config.plugins ? "5" : "4";
  const delivNum = config.plugins ? "6" : "5";

  return `# Developer Prompt: Build ${templateTitle} (React 19 + TypeScript + Tailwind CSS v4 + GSAP)

Build a production-grade interactive landing page using **React 19 + TypeScript + Tailwind CSS v4 + GSAP 3 (\`@gsap/react\`) + Lenis + Motion (\`motion/react\`)**.

## 1. Active TemplateConfig
\`\`\`json
${JSON.stringify(config, null, 2)}
\`\`\`
${pluginsBlock}
## ${artNum}. Art Direction & Anti-AI-Slop Rules
${aesthetic}

## ${archNum}. Motion & Rendering Architecture (Strict Engineering Guardrails)
1. **Strict Transform Ownership**: GSAP (\`ScrollTrigger\`) owns scroll-driven choreography ONLY; \`motion/react\` owns component micro-interactions (spring tabs, modals, accordions, magnetic buttons). **NEVER animate \`transform\` on the same DOM node with both GSAP and Motion.**
2. **Safe React Lifecycle**: Wrap every GSAP timeline & ScrollTrigger inside \`useGSAP({ scope: containerRef, dependencies: [...] })\` from \`@gsap/react\` so unmount cleanly reverts \`pin-spacer\` and inline styles without hydration or DOM conflicts.
3. **Lenis + GSAP Sync**: Sync \`lenis.on("scroll", ScrollTrigger.update)\` with \`gsap.ticker.add((time) => lenis.raf(time * 1000))\` and \`gsap.ticker.lagSmoothing(0)\`. Respect \`prefers-reduced-motion: reduce\`.
4. **CJK Typography Engine**: Use domestic CJK-first system stack (\`PingFang SC\`, \`HarmonyOS Sans SC\`, \`MiSans\`, \`Noto Sans SC\`${
    templateId === "editorial" || templateId === "fashion"
      ? ", plus `Songti SC` / `Noto Serif SC` for editorial/couture display serifs"
      : ""
  }). Wait for \`document.fonts.ready\`, then split Chinese copy via \`new Intl.Segmenter("zh-CN", { granularity: "word" })\` before applying masked line/word reveals.
5. **WebGL Resource Guard**: ${
    config.enableWebGL
      ? "Wrap any OGL/WebGL canvas in an `IntersectionObserver` viewport guard that pauses the `requestAnimationFrame` loop offscreen, caps `dpr <= 1.5` on mobile, and degrades cleanly to a CSS gradient on reduced motion."
      : "`enableWebGL` is `false`: omit WebGL canvases and render refined CSS architectural lighting/grids."
  }
6. **Responsive Integrity**: Zero horizontal overflow on both \`1440x900\` desktop and \`390x844\` mobile (\`overflow-x: clip\`, \`gsap.matchMedia()\` for desktop-only horizontal pinning).

## ${secNum}. Sections to Implement
### Enabled Sections
${enabledLines}

### Disabled Sections (Omit)
${disabledLines}

## ${delivNum}. Deliverables
- Modular typed components with clean props accepting \`Partial<TemplateConfig>\`.
- Zero TypeScript errors under \`strict: true\`.
- Complete, runnable implementation with no placeholder comments.`;
}

function formatParamValue(
  value: unknown,
  unit?: string
): string {
  if (typeof value === "boolean") {
    return value ? "开启 (`true`)" : "关闭 (`false`)";
  }
  if (typeof value === "number") {
    return unit ? `\`${value}${unit}\`` : `\`${value}\``;
  }
  return `\`${String(value)}\``;
}

/**
 * Generates a universal single-file HTML AI prompt to reproduce any individual
 * Motion Studio component with the user's exact tuned parameter values.
 */
export function buildComponentDomesticPrompt(
  meta: MotionComponentMeta,
  params: Record<string, unknown>
): string {
  const mergedParams: Record<string, unknown> = {
    ...meta.defaultProps,
    ...params,
  };

  const paramRows =
    meta.params.length > 0
      ? meta.params
          .map((spec) => {
            const val =
              mergedParams[spec.key] !== undefined
                ? mergedParams[spec.key]
                : spec.defaultValue;
            const desc = spec.description ? ` — ${spec.description}` : "";
            return `- **${spec.label}**（\`${spec.key}\`）：${formatParamValue(
              val,
              spec.unit
            )}${desc}`;
          })
          .join("\n")
      : "- 使用默认视觉与动效参数。";

  const extraKeys = Object.keys(params).filter(
    (k) => !meta.params.some((spec) => spec.key === k)
  );
  const extraRows =
    extraKeys.length > 0
      ? "\n" +
        extraKeys
          .map((k) => `- **自定义参数**（\`${k}\`）：${formatParamValue(params[k])}`)
          .join("\n")
      : "";

  const webglGuidance = meta.usesWebGL
    ? [
        "- **WebGL / Shader 实现要求**：使用原生 WebGL1（或国内 CDN 轻量脚本）内联 GLSL 顶点/片段着色器，确保 60fps 流畅渲染；",
        "- **性能与兼容护栏**：自动限制 \`dpr <= 1.5\`，页面不可见或离屏时暂停 \`requestAnimationFrame\`；检测到 \`prefers-reduced-motion: reduce\` 或不支持 WebGL 时平滑降级为 CSS 渐变。",
      ].join("\n")
    : "- **动效引擎要求**：使用国内高速镜像 CDN 加载 GSAP 3（\`https://cdn.staticfile.net/gsap/3.12.5/gsap.min.js\` 与 \`ScrollTrigger.min.js\`，附 \`onerror\` 回退 \`cdn.jsdelivr.net\`），辅以原生 CSS/JS 物理弹簧过渡；如涉及中文文本拆字，必须使用原生 \`Intl.Segmenter('zh-CN', { granularity: 'word' })\`。";

  const hintBlock = meta.domesticPromptHint
    ? `\n## 四、组件专属实现提示\n${meta.domesticPromptHint}\n`
    : "";

  return `# 通用 AI 网页复刻指令：${meta.nameZh}（${meta.name}）— 独立可运行 HTML

请你帮我用**单个完整自包含的 \`.html\` 文件**（内联 CSS 与 JavaScript，零 npm / 零构建步骤）精准复现以下交互动效组件，并附带一个全屏居中展示舞台与简洁的参数实时微调浮层，确保粘贴进任意网页预览沙盒或本地浏览器即可直接交互体验。

## 一、组件信息
- **中文名称**：${meta.nameZh}
- **英文标识**：\`${meta.name}\`（\`${meta.id}\`）
- **所属分类**：${meta.categoryLabel}（\`${meta.category}\`）
- **效果说明**：${meta.description}
- **特征标签**：${meta.tags.join(" / ")}

## 二、用户已调优参数（请作为默认初始值精确嵌入）
${paramRows}${extraRows}

## 三、单文件沙盒运行与工程规范
1. **单文件零构建**：全部代码写在一个 \`.html\` 文件中，严禁拆分文件或使用 React/TypeScript/JSX 语法。
2. **中文字体栈**：使用 \`"PingFang SC", "HarmonyOS Sans SC", "MiSans", system-ui, sans-serif\`，不依赖海外字体 CDN。
3. ${webglGuidance}
4. **反 AI 廉价审美**：克制精致的光影、1px 细腻描边、丝滑阻尼曲线，适配桌面端与 390px 移动端，零横向溢出。
${hintBlock}
请直接输出完整、无省略的单文件 HTML 代码。`;
}
