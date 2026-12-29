import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export interface CinematicAct {
  id: string;
  actNumber: string;
  shortLabel: string;
  label: string;
  timecode: string;
  titleZh: string;
  titleEn: string;
  image: string;
  imagePosition?: string;
  imageFilter?: string;
  camera: string;
  stock: string;
  aspect: string;
  lighting: string;
  location: string;
  synopsis: string;
  directorNote: string;
}

export interface FestivalLaurel {
  id: string;
  festivalZh: string;
  festivalEn: string;
  selection: string;
  year: string;
}

export interface CreditEntry {
  id: string;
  roleEn: string;
  roleZh: string;
  nameZh: string;
  nameEn: string;
  note?: string;
}

export interface ScreeningSession {
  id: string;
  city: string;
  venue: string;
  date: string;
  time: string;
  format: string;
  seatsLeft: number;
}

export const CINEMATIC_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "首映宽银幕序幕",
    description: "2.39:1 宽银幕剧照、胶片颗粒与暖色变形镜头光晕着色器、电影主标题",
    defaultEnabled: true,
  },
  {
    id: "synopsis",
    label: "导演阐述诗篇",
    description: "随滚动逐词点亮的导演手记与影片技术档案",
    defaultEnabled: true,
  },
  {
    id: "storyboard",
    label: "三幕分镜放映室",
    description: "交互式三幕时间码切换、摄影机元数据与灯箱剧照放映",
    defaultEnabled: true,
  },
  {
    id: "credits",
    label: "影展桂冠与主创",
    description: "国际电影节入围月桂徽章与标准收藏级主创职员表",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "首映点映预约",
    description: "精选城市点映场次选择、电子影票预约与暗房影业页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_CINEMATIC_CONFIG: TemplateConfig = {
  brandName: "暗房影业 / NOCTURNE FILMS",
  heroTitle: "潮汐尽头\n静默黎明",
  heroSubtitle:
    "一部关于记忆潮汐与城市孤影的 35mm 变形宽银幕剧情长片。暗房影业 2026 年度出品，献给所有在暗室中凝视微光的观影者。",
  accentColor: "#EAB308",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    synopsis: true,
    storyboard: true,
    credits: true,
    cta: true,
  },
  ctaText: "预约点映 / 观看预告",
};

export const CINEMATIC_DIRECTOR_STATEMENT =
  "电影并非对现实的复刻，而是为即将消逝的光线建立一座暗房。我们以每秒二十四格的克制呼吸，在冰原退潮的灰蓝与雨夜灯笼的琥珀之间，寻找时间尚未凝固的缝隙。";

export const CINEMATIC_ACTS: CinematicAct[] = [
  {
    id: "act-1",
    actNumber: "ACT I",
    shortLabel: "第一幕 · 冰原黎明",
    label: "第一幕 · 冰原黎明 00:08:14:02",
    timecode: "00:08:14:02",
    titleZh: "冰原黎明",
    titleEn: "DAWN OVER BLACK SAND",
    image: assetPath("/assets/templates/cinema-01.png"),
    imagePosition: "center 48%",
    camera: "ARRI ALEXA 35 · 40MM ANAMORPHIC",
    stock: "KODAK 500T · 35MM LUT",
    aspect: "2.39 : 1 SCOPE",
    lighting: "PRE-DAWN NATURAL · 4200K",
    location: "北海岸黑曜砂滩 · 外景 01",
    synopsis:
      "潮水退去前的十七分钟，旅人在火山岩礁与海雾的交界处停下脚步。天际线泛起微弱的钨丝暖光，成为全片第一场未被打断的长镜头凝视。",
    directorNote:
      "全组放弃人工补光，只等待极地晨昏线掠过湿润黑砂的那八分钟，让海平面的灰蓝与远处一丝琥珀自然显影。",
  },
  {
    id: "act-2",
    actNumber: "ACT II",
    shortLabel: "第二幕 · 雨夜霓虹",
    label: "第二幕 · 雨夜霓虹 00:42:19:18",
    timecode: "00:42:19:18",
    titleZh: "雨夜霓虹",
    titleEn: "TUNGSTEN ALLEY IN RAIN",
    image: assetPath("/assets/templates/cinema-02.png"),
    imagePosition: "center 52%",
    camera: "ARRI ALEXA 35 · 50MM ANAMORPHIC",
    stock: "35MM SILVER HALIDE · T2.0",
    aspect: "2.39 : 1 SCOPE",
    lighting: "PRACTICAL TUNGSTEN · 2700K",
    location: "南方旧城砖巷 · 夜戏外景",
    synopsis:
      "暴雨倾泻在潮湿的青砖旧巷，屋檐下的暖黄灯笼在积水里拉出细长光斑。久别重逢的两人并未开口，唯有雨声与雾气中的远处冷白街灯缓缓交错。",
    directorNote:
      "以 2700K 实用钨丝灯笼作为唯一主光源，配合变形镜头特有的横向琥珀拉丝光晕，让湿润石板路呈现出近乎暗房印相的质感。",
  },
  {
    id: "act-3",
    actNumber: "ACT III",
    shortLabel: "第三幕 · 黎明静默",
    label: "第三幕 · 黎明静默 01:18:05:11",
    timecode: "01:18:05:11",
    titleZh: "黎明静默",
    titleEn: "STILLNESS AT FIRST LIGHT",
    image: assetPath("/assets/templates/cinema-01.png"),
    imagePosition: "center 34%",
    imageFilter: "contrast(1.08) saturate(0.76) brightness(0.9)",
    camera: "ARRI ALEXA 35 · 75MM ANAMORPHIC",
    stock: "35MM FINE GRAIN · T2.8",
    aspect: "2.39 : 1 SCOPE",
    lighting: "SILVER TWILIGHT · 5600K",
    location: "远海礁石群 · 终场长镜头",
    synopsis:
      "当所有对白沉入海风，摄影机缓缓向后拉远。人物化作宽银幕中央一道克制的剪影，时间码在二十四帧的呼吸里归于寂静。",
    directorNote:
      "终场四分十二秒刻意撤去全部配乐，仅保留浪潮低频与胶片过片机轻微的机械底噪，把最后的留白交还给银幕前的每一位观众。",
  },
];

export const FESTIVAL_LAURELS: FestivalLaurel[] = [
  {
    id: "cannes",
    festivalZh: "戛纳国际电影节",
    festivalEn: "FESTIVAL DE CANNES",
    selection: "主竞赛单元入围 · OFFICIAL SELECTION",
    year: "2026",
  },
  {
    id: "venice",
    festivalZh: "威尼斯国际影展",
    festivalEn: "MOSTRA DI VENEZIA",
    selection: "最佳摄影评审团特别提及",
    year: "2026",
  },
  {
    id: "tokyo",
    festivalZh: "东京国际电影节",
    festivalEn: "TOKYO FILM FESTIVAL",
    selection: "亚洲未来单元开幕影片",
    year: "2026",
  },
  {
    id: "criterion",
    festivalZh: "标准收藏精选",
    festivalEn: "THE CRITERION EDITION",
    selection: "35MM 4K 修复典藏编号 #1284",
    year: "2026",
  },
];

export const CAST_AND_CREW: CreditEntry[] = [
  {
    id: "director",
    roleEn: "WRITTEN & DIRECTED BY",
    roleZh: "编剧 / 导演",
    nameZh: "林 澈",
    nameEn: "LIN CHE",
    note: "暗房影业创始导演",
  },
  {
    id: "cinematography",
    roleEn: "DIRECTOR OF PHOTOGRAPHY",
    roleZh: "摄影指导",
    nameZh: "周 野",
    nameEn: "ZHOU YE, ASC",
    note: "ARRI ALEXA 35 · 变形宽银幕",
  },
  {
    id: "score",
    roleEn: "ORIGINAL SCORE",
    roleZh: "原创配乐",
    nameZh: "坂本 苍",
    nameEn: "AOI SAKAMOTO",
    note: "模拟磁带与室内弦乐录制",
  },
  {
    id: "cast",
    roleEn: "STARRING",
    roleZh: "领衔主演",
    nameZh: "沈 秋 · 陆 沉",
    nameEn: "SHEN QIU · LU CHEN",
    note: "特别出演：白 露",
  },
  {
    id: "production-design",
    roleEn: "PRODUCTION DESIGN",
    roleZh: "美术指导",
    nameZh: "陈 默",
    nameEn: "CHEN MO",
    note: "实景置景与光影装置",
  },
  {
    id: "lab",
    roleEn: "DI & SOUND MIX",
    roleZh: "调色与全景声混录",
    nameZh: "暗房后期实验室",
    nameEn: "NOCTURNE LAB SHANGHAI",
    note: "DOLBY ATMOS · 24 FPS",
  },
];

export const SCREENING_SESSIONS: ScreeningSession[] = [
  {
    id: "shanghai",
    city: "上海 · SHANGHAI",
    venue: "上海影城 1 号厅 · 杜比全景声",
    date: "2026.12.26",
    time: "19:30",
    format: "4K LASER · 2.39:1",
    seatsLeft: 18,
  },
  {
    id: "beijing",
    city: "北京 · BEIJING",
    venue: "百老汇电影中心 · 1 号胶片厅",
    date: "2026.12.28",
    time: "20:00",
    format: "35MM PRINT · 24 FPS",
    seatsLeft: 9,
  },
  {
    id: "tokyo",
    city: "东京 · TOKYO",
    venue: "涩谷 EUROSPACE · 导演映后场",
    date: "2027.01.04",
    time: "18:45",
    format: "35MM PRINT · Q&A",
    seatsLeft: 14,
  },
];
