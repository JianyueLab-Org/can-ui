/**
 * The network's own map of itself — every CAN site, in one place.
 *
 * ## Why this is in can-ui and not in each site
 *
 * Before this module, "which sites exist and how do I link to one" was written
 * down independently in can-web, can-controller, can-portal and can-efb, and
 * not written down at all in can-exam, can-dev and can-radar. The result was
 * measurable rather than theoretical: the exam centre linked to exactly one
 * other site, the radar — the most public page on the network — linked to
 * none, and the section switcher offered three destinations out of nine.
 *
 * A member who wanted the flight bag from the radar had to know the hostname.
 *
 * One copy per site is how that happens. Nine hosts have to agree about what
 * the network contains, and agreement maintained by hand across nine
 * repositories is agreement that decays — each site drifts on the day someone
 * adds a page to it and to nowhere else. This is the same problem
 * `ThemeLangControls` had before it was lifted here, and the same fix.
 *
 * ## Why the labels are here too
 *
 * This is a deliberate exception to the rule in `i18n.ts` — *the site owns the
 * dictionaries, can-ui only knows how to read one* — and it is worth stating
 * why, because the rule is a good one.
 *
 * These strings name **can-ui's peers**. "在线雷达" is not a phrase the radar
 * gets to write differently from the way the exam centre writes it: it is the
 * network's name for one of its own components, the way `LANGUAGES` carries
 * each language's endonym rather than asking every site to spell 日本語. Push
 * them out to the sites and there are nine names × four locales × seven sites
 * to keep in step, which is 252 strings maintained by memory. The first one to
 * drift is the one nobody notices.
 *
 * The rule still holds for everything a site says about *itself* — its own
 * page names, its own copy. That stays in the site's dictionary.
 *
 * ## What this module does not do
 *
 * It does not decide what a member may see. `minRating` is a **hint for
 * drawing a menu**, not an authorization boundary: the sites listed here check
 * their own sessions, and can-api checks every route behind them. Its only job
 * is to keep a link out of a menu when following it would certainly end in a
 * 403 — the same rule can-controller's `nav.ts` states for its instructor
 * group. Removing an entry from a menu protects nothing; adding one grants
 * nothing.
 */

import type { IconName } from "./icons";
import type { Locale } from "./i18n";
import { RATING_ADMIN, RATING_INSTRUCTOR } from "./ratings";
import { SITE_PAGES } from "./sitePages";

export { RATING_ADMIN, RATING_INSTRUCTOR, RATING_SUP } from "./ratings";

/** Every site in the network. Keys are stable — sites store them. */
export type SiteKey =
  | "web"
  | "controller"
  | "exam"
  | "portal"
  | "efb"
  | "radar"
  | "dev"
  | "docs"
  | "database"
  | "va";

/**
 * Which column of the footer an entry belongs to.
 *
 * Three groups, chosen so a member can find a site by *what they are doing*
 * rather than by which repository happens to serve it: `flight` is what a
 * pilot opens, `atc` is what a controller opens, `network` is everything that
 * belongs to neither seat.
 */
export type SiteSection = "flight" | "atc" | "network";

export interface NetworkSite {
  key: SiteKey;
  /** Scheme + host, no trailing slash. Paths are appended by the caller. */
  origin: string;
  /** Path on that origin the entry points at. Always starts with "/". */
  path: string;
  /** ICON_PATHS key. */
  icon: IconName;
  section: SiteSection;
  /**
   * Hide the entry below this rating. A drawing hint, never a guard — see the
   * module comment. Absent means every signed-in member; see `publicSite` for
   * the ones that do not even need that.
   */
  minRating?: number;
  /** Reachable without signing in — decides what an anonymous visitor sees. */
  publicSite?: boolean;
  /**
   * Not open to members yet: left out of the menu, footer and ⌘K of every other
   * site. The site itself still lists it. Its origin, labels and pages stay
   * registered.
   */
  hidden?: boolean;
  /** Top-level pages offered in every other site's ⌘K. See `sitePages.ts`. */
  pages: readonly NetworkPage[];
}

/**
 * One ⌘K entry for a page on a site.
 *
 * `minRating` and `signedIn` are drawing hints, like `NetworkSite.minRating`.
 */
export interface NetworkPage {
  /** Unique within the site. */
  key: string;
  /** Path on the site, starting with "/". */
  path: string;
  icon: IconName;
  title: Readonly<Record<Locale, string>>;
  /** Extra search terms. Other-locale titles are matched already. */
  keywords?: readonly string[];
  minRating?: number;
  signedIn?: boolean;
}

/**
 * The ten sites.
 *
 * Origins are hardcoded, exactly as they were in every copy this replaces:
 * they are hostnames rather than secrets, and this module is imported by
 * browser islands where reading `process.env` throws.
 *
 * Declaration order is the order they render in. It runs flight → ATC →
 * network rather than alphabetically or by age, because that is the order a
 * member's day runs in.
 */
export const NETWORK_SITES: readonly NetworkSite[] = [
  {
    key: "efb",
    origin: "https://efb.ceruleanavi.net",
    path: "/",
    icon: "map",
    section: "flight",
    pages: SITE_PAGES.efb,
  },
  {
    key: "radar",
    origin: "https://radar.ceruleanavi.net",
    path: "/",
    icon: "mapPin",
    section: "flight",
    pages: SITE_PAGES.radar,
    publicSite: true,
  },
  {
    key: "va",
    origin: "https://va.ceruleanavi.net",
    path: "/",
    icon: "paperAirplane",
    section: "flight",
    pages: SITE_PAGES.va,
    hidden: true,
  },
  {
    key: "controller",
    origin: "https://controller.ceruleanavi.net",
    path: "/",
    icon: "signal",
    section: "atc",
    pages: SITE_PAGES.controller,
  },
  {
    key: "exam",
    origin: "https://exam.ceruleanavi.net",
    path: "/",
    icon: "academicCap",
    section: "atc",
    pages: SITE_PAGES.exam,
  },
  {
    key: "portal",
    origin: "https://portal.ceruleanavi.net",
    path: "/instr/roster",
    icon: "shieldCheck",
    section: "atc",
    pages: SITE_PAGES.portal,
    minRating: RATING_INSTRUCTOR,
  },
  {
    // 主站是网络的门厅，不是「飞行」那一栏的一件工具 —— 飞行员面板是它里面的一
    // 页，由分区切换器负责。这里指首页而不是 /pilots，而且**是公开的**：把它写成
    // 会员专属会让一个登出的访客在卫星站上彻底失去回主站的路。
    key: "web",
    origin: "https://ceruleanavi.net",
    path: "/",
    icon: "home",
    section: "network",
    pages: SITE_PAGES.web,
    publicSite: true,
  },
  {
    key: "docs",
    origin: "https://docs.ceruleanavi.net",
    path: "/",
    icon: "bookOpen",
    section: "network",
    pages: SITE_PAGES.docs,
    publicSite: true,
  },
  {
    // 落在**首页**而不是 `/docs`。两个理由，第二个是硬的：
    //
    // 一，这一条名字叫「开发者中心」，那它就该指那个站的门厅 —— 接口文档是它里
    // 面的一页。和上面主站那一条指首页而不是 `/pilots` 同理。
    //
    // 二，**`/docs` 现在要登录**（见 can-dev 的 `PROTECTED`），而这一条是
    // `publicSite: true`。继续指着 `/docs`，就等于在每个站的菜单里给未登录访客
    // 画一条必然撞上登录墙的链接 —— 那正是 `minRating` 存在要避免的事。首页是公
    // 开的：它说明这个站是什么，并且自己带着登录入口和一条去 `/docs` 的链接。
    key: "dev",
    origin: "https://platform.ceruleanavi.net",
    path: "/",
    icon: "commandLine",
    section: "network",
    pages: SITE_PAGES.dev,
    publicSite: true,
  },
  {
    key: "database",
    origin: "https://database.ceruleanavi.net",
    path: "/",
    icon: "globeAlt",
    section: "network",
    pages: SITE_PAGES.database,
    minRating: RATING_ADMIN,
  },
];

/**
 * The three sites the section switcher already covers.
 *
 * A header that draws the switcher passes these to `NetworkMenu` as `exclude`,
 * so the menu is the *complement* of the switcher rather than a second copy of
 * it. Listing a destination twice in one bar does not make it easier to find;
 * it makes the bar longer.
 *
 * **`web` is deliberately not in this list.** The switcher's pilot entry goes to
 * `/pilots` and the menu's entry goes to `/` — the panel and the front door are
 * different destinations, and dropping the second would leave a signed-out
 * visitor on a satellite with no way back to the main site at all.
 */
export const WORKSPACE_SITE_KEYS: readonly SiteKey[] = ["controller", "exam"];

/**
 * Where the community actually talks, and where the code is.
 *
 * Network-wide constants for the same reason the site names are: they were
 * copied by hand into can-web's footer and can-dev's, and **both copies of the
 * GitHub URL contained a space** — `https://github.com/Cerulean Aviation
 * Network/`, the wreckage of the AirwaySN rename, shipped on every page of two
 * sites because nothing type-checks a string that happens to be a URL.
 */
export interface CommunityLink {
  key: "github" | "bilibili" | "qq" | "discord";
  href: string;
}

export const COMMUNITY_LINKS: readonly CommunityLink[] = [
  { key: "github", href: "https://github.com/JianyueLab-Org" },
  { key: "bilibili", href: "https://space.bilibili.com/3546824224803315" },
  {
    key: "qq",
    href: "https://qm.qq.com/cgi-bin/qm/qr?k=Y11e185GOAgYhI6_M9lOLOvmz2YArvTG&jump_from=webapi&authKey=riivLLjWMo16LUdNtmZegWp/E4p8Uhuf2A63aYD1SZckDV+6A1AUAUJDOD8wsLn2",
  },
  { key: "discord", href: "https://discord.gg/uWxEtNEVp9" },
];

/**
 * 中国大陆 ICP 备案号，全网一个常量。
 *
 * 备案号按规定要在**每一页**的页面底部显示，并链到工信部的查询入口。这里是一
 * 个常量而不是九份手抄，理由和 `COMMUNITY_LINKS` 是同一条，而且更硬：一个抄错
 * 的备案号不报错、不变红、不影响任何功能 —— 它和那个带空格的 GitHub URL 属于
 * 同一类字符串，只是这一个错了是合规问题而不是死链。
 *
 * **`number` 里的 `-3` 是网站序号，不是版本号。** 主体备案号是
 * `浙ICP备2026064687号`，后缀标识该主体名下的第几个网站，每个网站对应自己那一
 * 份域名清单。换域名或新增站点时改的是这个后缀，不是随便跟着版本走的东西。
 *
 * 链接目标必须是 `beian.miit.gov.cn` 而不是站内页面：规定要的是能核验，指向自
 * 己的页面等于自己证明自己。
 */
export interface IcpFiling {
  /** The filing number, shown verbatim. */
  number: string;
  /** The public lookup service the number must link to. */
  href: string;
}

export const ICP_FILING: IcpFiling = {
  number: "浙ICP备2026064687号-3",
  href: "https://beian.miit.gov.cn/",
};

/** Indexed lookup, for the common case of "where does this key live". */
export const SITE_BY_KEY: Readonly<Record<SiteKey, NetworkSite>> =
  Object.fromEntries(NETWORK_SITES.map((s) => [s.key, s])) as Record<
    SiteKey,
    NetworkSite
  >;

/**
 * A dev/staging override for one or more sites' origins.
 *
 * Sites already read their own env-configured origin (`CAN_WEB_ORIGIN`, …)
 * to know their own host on a dev box; `origins` is how they pass that same
 * knowledge into `siteUrl` for a *different* site, so a workspace switcher or
 * a site list renders dev-box links instead of production ones. It never
 * changes which sites show — that is still `minRating` and `publicSite` — it
 * only changes where a shown one points.
 */
export type SiteOrigins = Partial<Record<SiteKey, string>>;

/**
 * Absolute URL of a path on another site. `siteUrl("docs", "/zh_CN/atc")`.
 *
 * `origins?.[key]` overrides the registry origin when it holds a non-empty
 * string — see `SiteOrigins`. A trailing slash on the override is stripped so
 * callers can pass an env var verbatim; an absent or empty override falls
 * back to `SITE_BY_KEY[key].origin` exactly as before.
 */
export function siteUrl(
  key: SiteKey,
  path?: string,
  origins?: SiteOrigins,
): string {
  const site = SITE_BY_KEY[key];
  const override = origins?.[key];
  const origin =
    override && override.length > 0 ? override.replace(/\/$/, "") : site.origin;
  return `${origin}${path ?? site.path}`;
}

/** The env variable that overrides one site's origin. */
export function originEnvName(key: SiteKey): string {
  return `PUBLIC_CAN_${key.toUpperCase()}_ORIGIN`;
}

/** `import.meta.env`, or any object of the same shape. */
export type OriginEnv = Readonly<Record<string, string | boolean | undefined>>;

/**
 * Every site's origin: `PUBLIC_CAN_<SITE>_ORIGIN` when set and non-blank,
 * the registry origin otherwise. A trailing slash is stripped.
 *
 * Pass `import.meta.env`. `PUBLIC_` variables are inlined at build time, so
 * the result is the same on the server and in an island.
 */
export function originsFromEnv(env: OriginEnv): Record<SiteKey, string> {
  return Object.fromEntries(
    NETWORK_SITES.map((site) => {
      const raw = env[originEnvName(site.key)];
      const value =
        typeof raw === "string" ? raw.trim().replace(/\/+$/, "") : "";
      return [site.key, value || site.origin];
    }),
  ) as Record<SiteKey, string>;
}

export interface SiteLabel {
  /** The site's name. Shown in the menu, the footer and the palette. */
  name: string;
  /**
   * A handful of characters saying what is *in* it.
   *
   * Not decoration. `nav.ts` states the rule these exist to serve — name every
   * entry for what is in it — and a list of nine product names fails it: a
   * member who has never opened the flight bag cannot tell from "电子飞行包"
   * whether their flight plan is in there. The tagline is where that answer
   * goes.
   */
  tagline: string;
}

type LabelTable = Readonly<Record<SiteKey, SiteLabel>>;

const ZH_CN: LabelTable = {
  web: { name: "主站", tagline: "面板、名册与活动" },
  efb: { name: "电子飞行包", tagline: "飞行计划与气象" },
  radar: { name: "在线雷达", tagline: "实时在线流量" },
  va: { name: "虚拟航司", tagline: "航空公司与机组" },
  controller: { name: "管制员中心", tagline: "ATIS 与席位预约" },
  exam: { name: "考试中心", tagline: "理论考试与培训" },
  portal: { name: "教员与管理门户", tagline: "花名册与晋升" },
  docs: { name: "会员文档", tagline: "规章与行为准则" },
  dev: { name: "开发者中心", tagline: "接口文档与应用" },
  database: { name: "航行资料库", tagline: "机场与航路数据" },
};

const ZH_TW: LabelTable = {
  web: { name: "主站", tagline: "面板、名冊與活動" },
  efb: { name: "電子飛行包", tagline: "飛行計畫與氣象" },
  radar: { name: "線上雷達", tagline: "即時線上流量" },
  va: { name: "虛擬航司", tagline: "航空公司與機組" },
  controller: { name: "管制員中心", tagline: "ATIS 與席位預約" },
  exam: { name: "考試中心", tagline: "理論考試與培訓" },
  portal: { name: "教員與管理入口", tagline: "花名冊與晉升" },
  docs: { name: "會員文件", tagline: "規章與行為準則" },
  dev: { name: "開發者中心", tagline: "介面文件與應用" },
  database: { name: "航行資料庫", tagline: "機場與航路資料" },
};

const EN_US: LabelTable = {
  web: { name: "Main Site", tagline: "Panel, roster and events" },
  efb: { name: "Flight Bag", tagline: "Flight plans and weather" },
  radar: { name: "Live Radar", tagline: "Traffic online now" },
  va: { name: "Virtual Airlines", tagline: "Airlines and crews" },
  controller: { name: "Controller Centre", tagline: "ATIS and bookings" },
  exam: { name: "Exam Centre", tagline: "Theory exams and training" },
  portal: { name: "Staff Portal", tagline: "Roster and promotions" },
  docs: { name: "Documentation", tagline: "Regulations and conduct" },
  dev: { name: "Developer Centre", tagline: "API reference and apps" },
  database: { name: "Aeronautical Data", tagline: "Airports and airways" },
};

const JA_JP: LabelTable = {
  web: { name: "メインサイト", tagline: "パネル・名簿・イベント" },
  efb: { name: "電子フライトバッグ", tagline: "飛行計画と気象" },
  radar: { name: "オンラインレーダー", tagline: "リアルタイム交通" },
  va: { name: "バーチャル航空", tagline: "航空会社と乗員" },
  controller: { name: "管制官センター", tagline: "ATIS と席予約" },
  exam: { name: "試験センター", tagline: "学科試験と訓練" },
  portal: { name: "教官・管理ポータル", tagline: "名簿と昇格" },
  docs: { name: "会員ドキュメント", tagline: "規程と行動規範" },
  dev: { name: "開発者センター", tagline: "API リファレンスとアプリ" },
  database: { name: "航空情報データベース", tagline: "空港と航路データ" },
};

/**
 * Labels by locale code — the same four codes `LANGUAGES` carries.
 *
 * English is the fallback for an unknown code rather than Chinese, matching
 * `CHROME_MESSAGES`: a site passing a locale this package has not heard of is
 * a site running ahead of its can-ui, and English is the one every operator
 * here reads.
 */
export const SITE_LABELS: Readonly<Record<string, LabelTable>> = {
  "zh-cn": ZH_CN,
  "zh-tw": ZH_TW,
  "en-us": EN_US,
  "ja-jp": JA_JP,
};

export function siteLabels(locale: string): LabelTable {
  return SITE_LABELS[locale] ?? EN_US;
}

/**
 * The footer's column headings, and the one line under the mark.
 *
 * Here for the same reason the site names are — they name the network's own
 * structure, and a footer that says 飞行 on one host and 飞行员 on the next is
 * the drift this module exists to stop. Note the headings name a **seat**, not
 * a repository: a member looks for the flight bag under "飞行", not under
 * "can-efb".
 */
export interface SectionHeadings {
  flight: string;
  atc: string;
  network: string;
  community: string;
  /** One sentence under the logo. */
  description: string;
  /**
   * The network menu's trigger word.
   *
   * Here rather than in each site's dictionary for the same reason as the rest
   * of this table: it names the *network*, not the site, and a control that
   * reads 全网 on one host and 更多 on the next is two controls as far as a
   * member is concerned.
   */
  menuLabel: string;
}

const HEADINGS: Readonly<Record<string, SectionHeadings>> = {
  "zh-cn": {
    flight: "飞行",
    atc: "管制",
    network: "网络",
    community: "社区",
    menuLabel: "全网",
    description: "Cerulean Aviation Network —— 面向飞行模拟爱好者的空管网络。",
  },
  "zh-tw": {
    flight: "飛行",
    atc: "管制",
    network: "網路",
    community: "社群",
    menuLabel: "全網",
    description: "Cerulean Aviation Network —— 面向飛行模擬愛好者的空管網路。",
  },
  "en-us": {
    flight: "Flying",
    atc: "Controlling",
    network: "Network",
    community: "Community",
    menuLabel: "Network",
    description:
      "Cerulean Aviation Network — an air traffic control network for flight simulation.",
  },
  "ja-jp": {
    flight: "フライト",
    atc: "管制",
    network: "ネットワーク",
    community: "コミュニティ",
    menuLabel: "ネットワーク",
    description:
      "Cerulean Aviation Network —— フライトシミュレーションのための航空管制ネットワーク。",
  },
};

export function sectionHeadings(locale: string): SectionHeadings {
  return HEADINGS[locale] ?? HEADINGS["en-us"];
}

/**
 * Community link names.
 *
 * GitHub and Discord are proper nouns and are not translated in any locale —
 * writing them out per locale anyway would invite somebody to "translate" one.
 * Only the two that genuinely differ carry variants.
 */
const COMMUNITY_LABELS: Readonly<Record<string, Record<string, string>>> = {
  "zh-cn": {
    github: "GitHub",
    bilibili: "哔哩哔哩",
    qq: "QQ 群",
    discord: "Discord",
  },
  "zh-tw": {
    github: "GitHub",
    bilibili: "嗶哩嗶哩",
    qq: "QQ 群",
    discord: "Discord",
  },
  "en-us": {
    github: "GitHub",
    bilibili: "Bilibili",
    qq: "QQ Group",
    discord: "Discord",
  },
  "ja-jp": {
    github: "GitHub",
    bilibili: "ビリビリ",
    qq: "QQ グループ",
    discord: "Discord",
  },
};

/** Community links, named in the member's locale. */
export function communityLinks(
  locale: string,
): Array<{ key: string; href: string; name: string }> {
  const labels = COMMUNITY_LABELS[locale] ?? COMMUNITY_LABELS["en-us"];
  return COMMUNITY_LINKS.map((link) => ({
    key: link.key,
    href: link.href,
    name: labels[link.key] ?? link.key,
  }));
}

/** One site's label in one locale. */
export function siteLabel(locale: string, key: SiteKey): SiteLabel {
  return siteLabels(locale)[key];
}

/** A resolved entry, ready to render: absolute href plus localized text. */
export interface ResolvedSite extends SiteLabel {
  key: SiteKey;
  href: string;
  icon: IconName;
  section: SiteSection;
  /** True when this entry is the site the member is looking at. */
  current: boolean;
}

export interface SiteListOptions {
  /** Locale code, e.g. `zh-cn`. */
  locale: string;
  /** The site doing the rendering, so it can mark or drop itself. */
  current?: SiteKey;
  /** Session rating, for the `minRating` hint. Absent = treated as signed out. */
  rating?: number;
  /** Whether anybody is signed in. Absent/false hides members-only entries. */
  signedIn?: boolean;
  /** Drop the current site. A switcher wants it marked; a footer wants it gone. */
  excludeCurrent?: boolean;
  /** Dev/staging origin overrides — see `siteUrl`. Never changes which sites show. */
  origins?: SiteOrigins;
}

/**
 * The sites worth showing this member, in declaration order.
 *
 * **A missing rating hides more, not less** — the same choice can-controller's
 * `nav.ts` makes, and for the same reason: a session whose rating did not
 * resolve should see fewer things rather than a menu of links that 403. The
 * `typeof` check is deliberate; `undefined >= 8` being false is luck rather
 * than intent.
 */
export function visibleSites(options: SiteListOptions): ResolvedSite[] {
  const {
    locale,
    current,
    rating,
    signedIn = false,
    excludeCurrent,
    origins,
  } = options;
  const labels = siteLabels(locale);

  return NETWORK_SITES.filter((site) => {
    if (excludeCurrent && site.key === current) return false;
    if (site.hidden && site.key !== current) return false;
    if (site.publicSite) return true;
    if (!signedIn) return false;
    if (site.minRating === undefined) return true;
    return typeof rating === "number" && rating >= site.minRating;
  }).map((site) => ({
    key: site.key,
    href: siteUrl(site.key, undefined, origins),
    icon: site.icon,
    section: site.section,
    current: site.key === current,
    ...labels[site.key],
  }));
}

/** The same list, grouped into the footer's three columns, empty ones dropped. */
export function sitesBySection(
  options: SiteListOptions,
): Array<{ section: SiteSection; sites: ResolvedSite[] }> {
  const all = visibleSites(options);
  return (["flight", "atc", "network"] as const)
    .map((section) => ({
      section,
      sites: all.filter((s) => s.section === section),
    }))
    .filter((group) => group.sites.length > 0);
}
