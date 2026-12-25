/**
 * The navigation data a shell renders.
 *
 * Plain data, declared by the site, because only the site knows its own
 * routes. can-ui renders it and decides nothing about it — which is what makes
 * one shell serve a pilot portal, a controller centre and an exam centre
 * without any of them appearing in this package.
 *
 * The one thing worth stating: **name every entry for what is in it.** "进度",
 * "题库", "机组" are predictable; "首页", "更多", "其他" are not, and a nav
 * whose labels do not predict their contents costs a click every time.
 */

import type { IconName } from "./icons";

export interface NavChild {
  name: string;
  href: string;
  icon?: IconName;
  /** Show in the rail layout's phone tab bar. See `railTabs`. */
  phoneTab?: boolean;
}

export interface NavItem {
  name: string;
  /** Omit on a group — an item with `children` and no `href` is a section. */
  href?: string;
  /** ICON_PATHS key. */
  icon: IconName;
  children?: NavChild[];
  /** Show in the rail layout's phone tab bar. See `railTabs`. */
  phoneTab?: boolean;
}

/** One link of a flattened nav. See `navLeaves`. */
export interface NavLeaf {
  name: string;
  href: string;
  /** The child's own icon, else its group's. */
  icon: IconName;
  phoneTab: boolean;
  /** The name of the group a child sits in. Absent on top-level items. */
  group?: string;
}

/**
 * The nav as a flat list of links, in nav order: each top-level item with an
 * href, then each group's children. Items without an href and `#`
 * placeholders are dropped. Palette, frame links and phone tabs all read it.
 */
export function navLeaves(nav: readonly NavItem[]): NavLeaf[] {
  const out: NavLeaf[] = [];
  for (const item of nav) {
    if (item.href && item.href !== "#") {
      out.push({
        name: item.name,
        href: item.href,
        icon: item.icon,
        phoneTab: !!item.phoneTab,
      });
    }
    for (const child of item.children ?? []) {
      if (!child.href || child.href === "#") continue;
      out.push({
        name: child.name,
        href: child.href,
        icon: child.icon ?? item.icon,
        phoneTab: !!child.phoneTab,
        group: item.name,
      });
    }
  }
  return out;
}

/**
 * Always-visible cross-links pinned to the foot of the rail.
 *
 * These used to live inside a collapsed "quick access" accordion, which put
 * the most-used links in the product two clicks away and behind a guess.
 */
export interface NavSecondary {
  label: string;
  items: NavChild[];
}

/**
 * Whether a link points at the page being viewed.
 *
 * Prefix-aware but not naively so. A link to `/exams` must light on
 * `/exams/papers`, but a link to `/exams/` — a section root — must *not*
 * light on every route beneath it, or the dashboard entry is lit on every page
 * in the section and stops meaning anything. The trailing slash is the
 * opt-out, and the character check after the prefix is what stops `/exam`
 * matching `/examples`.
 *
 * Shared by `SidebarNav` and `CanFrame`. It used to be three
 * copies — SidebarNav's, can-efb's `lib/nav.ts`, and an `isActive` in each
 * page site's header — which agreed only by accident.
 */
export function isCurrentPath(
  href: string | undefined,
  pathname: string,
): boolean {
  if (!href || href === "#" || href.startsWith("http")) return false;
  if (href.endsWith("/")) {
    return pathname === href || pathname === href.slice(0, -1);
  }
  if (pathname === href) return true;
  if (pathname.startsWith(href)) {
    const nextChar = pathname[href.length];
    return !nextChar || nextChar === "/";
  }
  return false;
}
