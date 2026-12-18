import type {
  MotionComponentMeta,
  TemplateConfig,
  TemplateId,
} from "../motion/types";

interface SectionDescriptor {
  id: string;
  label: string;
  summary: string;
}

const TEMPLATE_SECTIONS: Record<TemplateId, SectionDescriptor[]> = {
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
};

const TEMPLATE_TITLES_ZH: Record<TemplateId, string> = {
  agency: "创意机构大片站（Agency / Editorial）",
  saas: "现代 AI SaaS 产品站（SaaS / Architectural）",
  "product-3d": "声律实验室 3D 工业硬件旗舰站（Product 3D / Industrial）",
  editorial: "器物志 典藏杂志出版站（Editorial / Archival）",
  architecture: "筑境空间 瑞士网格建筑事务所站（Architecture / Spatial）",
  cinematic: "暗房影业 35mm 宽银幕电影站（Cinematic / 2.39:1）",
  fashion: "素序高定 极简奢华时装站（Fashion / Haute Couture）",
  gallery: "白盒美术馆 当代艺术策展站（Gallery / White Cube）",
};

const TEMPLATE_TITLES_EN: Record<TemplateId, string> = {
  agency: "Creative Agency Flagship (AgencyTemplate)",
  saas: "Modern AI SaaS Flagship (SaasTemplate)",
  "product-3d": "Sonic Lab 3D Hardware Flagship (Product3DTemplate)",
  editorial: "Object Journal Archival Editorial (EditorialTemplate)",
  architecture: "Atelier Zhujing Architectural Studio (ArchitectureTemplate)",
  cinematic: "Darkroom Pictures 35mm Cinema Showcase (CinematicTemplate)",
  fashion: "Suxu Atelier Haute Couture Lookbook (FashionTemplate)",
  gallery: "White Cube Contemporary Art Museum (GalleryTemplate)",
};

const TEMPLATE_INTERACTION_CHECKLIST: Record<TemplateId, string> = {
  agency:
    "横向画廊卡片点击后必须可打开案例详情弹窗（支持 ESC 和点击遮罩关闭）；服务列表手风琴必须支持平滑展开/折叠。",
  saas: "工作流三态 Tab 切换、右侧任务筛选与状态切换、Bento 卡片 1px 径向微光边框追踪、定价月付/年付切换全部必须用真实原生 JS 实现可点击交互。",
  "product-3d":
    "3D 硬件舞台必须响应鼠标微倾斜与三色材质切换（曜石黑 / 原色钛 / 博朗橙），工艺拆解层切换与声学规格模式切换全部用真实原生 JS 实现实时联动。",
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
  return `${safe.toFixed(2)}x（标准 Awwwards 丝滑节奏）`;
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
  }
}

/**
 * Generates a structured Chinese Prompt engineered specifically for mainland China
 * AI tools (豆包 Doubao, 腾讯 WorkBuddy, DeepSeek, Kimi) so they immediately output
 * a single self-contained zero-build `.html` file that runs in preview sandboxes.
 */
export function buildTemplateDomesticPrompt(
  templateId: TemplateId,
  config: TemplateConfig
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

  return `# 任务指令：生成 Awwwards 级动效整站（单文件零构建 HTML，适配豆包 / WorkBuddy / DeepSeek / Kimi 预览沙盒）

请你扮演顶级创意前端工程师与美术指导，为我一次性编写一个**可直接运行、惊艳流畅的单个完整 \`.html\` 文件**。

## 一、强制输出契约（必须严格遵守）
1. **必须输出单个自包含 \`.html\` 文件**：所有 HTML、CSS（\`<style>\`）与 JavaScript（\`<script>\`）全部内联在同一文件中，**严禁**输出 React / Next.js / Vite / npm / 多文件目录结构，确保粘贴进 **豆包、腾讯 WorkBuddy、DeepSeek、Kimi** 预览沙盒或双击本地浏览器即可直接运行，零构建步骤、零报错。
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

## 三、视觉美学指导（去 AI 模板味）
${aesthetic}
${webglRule}

## 四、页面区块结构（按以下开关精确生成）
### 需要生成的区块：
${enabledLines}

### 不需要生成的区块：
${disabledLines}

## 五、动效与交互细节清单
- **平滑滚动**：初始化 Lenis 并通过 \`gsap.ticker\` 同步 ScrollTrigger（检测到 \`prefers-reduced-motion: reduce\` 时自动关闭）。
- **物理磁吸按钮**：主 CTA 按钮（文案：「${config.ctaText}」）具备鼠标接近时的平滑磁吸跟随与松手弹性回弹效果。
- **真实可交互内容**：${TEMPLATE_INTERACTION_CHECKLIST[templateId]}

请直接输出完整、无需任何省略（不要写 \`// 此处省略...\`）的单文件 HTML 代码。`;
}

/**
 * Generates a structured React + TypeScript + Tailwind + GSAP developer prompt
 * for IDE workflows (Cursor / Windsurf / Trae / Claude Code).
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

  return `# Developer Prompt: Build ${templateTitle} (React 19 + TypeScript + Tailwind CSS v4 + GSAP)

Build a production-grade Awwwards-caliber interactive landing page using **React 19 + TypeScript + Tailwind CSS v4 + GSAP 3 (\`@gsap/react\`) + Lenis + Motion (\`motion/react\`)**.

## 1. Active TemplateConfig
\`\`\`json
${JSON.stringify(config, null, 2)}
\`\`\`

## 2. Art Direction & Anti-AI-Slop Rules
${aesthetic}

## 3. Motion & Rendering Architecture (Strict Engineering Guardrails)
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

## 4. Sections to Implement
### Enabled Sections
${enabledLines}

### Disabled Sections (Omit)
${disabledLines}

## 5. Deliverables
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
 * Generates a single-file HTML Prompt tailored for domestic AI tools
 * (豆包 / WorkBuddy / DeepSeek / Kimi) to reproduce any individual Motion Studio
 * component with the user's exact tuned parameter values.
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

  return `# 单组件复现指令：${meta.nameZh}（${meta.name}）— 豆包 / WorkBuddy 单文件 HTML 直出

请你帮我用**单个完整自包含的 \`.html\` 文件**（内联 CSS 与 JavaScript，零 npm / 零构建步骤）精准复现以下 Awwwards 级动效组件，并附带一个全屏居中展示舞台与简洁的参数实时微调浮层，确保粘贴进 **豆包、腾讯 WorkBuddy、DeepSeek、Kimi** 预览沙盒即可直接交互体验。

## 一、组件信息
- **中文名称**：${meta.nameZh}
- **英文标识**：\`${meta.name}\`（\`${meta.id}\`）
- **所属分类**：${meta.categoryLabel}（\`${meta.category}\`）
- **效果说明**：${meta.description}
- **特征标签**：${meta.tags.join(" / ")}

## 二、用户已调优参数（请作为默认初始值精确嵌入）
${paramRows}${extraRows}

## 三、国内沙盒运行与工程规范
1. **单文件零构建**：全部代码写在一个 \`.html\` 文件中，严禁拆分文件或使用 React/TypeScript/JSX 语法。
2. **中文字体栈**：使用 \`"PingFang SC", "HarmonyOS Sans SC", "MiSans", system-ui, sans-serif\`，不依赖海外字体 CDN。
3. ${webglGuidance}
4. **反 AI 廉价审美**：克制精致的光影、1px 细腻描边、丝滑阻尼曲线，适配桌面端与 390px 移动端，零横向溢出。
${hintBlock}
请直接输出完整、无省略的单文件 HTML 代码。`;
}
