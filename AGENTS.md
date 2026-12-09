# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) and other agents working in this
repository. `CLAUDE.md` is a symlink to it — edit **this** file; a tool that replaces rather than
appends will otherwise turn the link into a regular file and quietly fork the two names apart.

## What this is

**can-ui** is the Cerulean Aviation Network design system: one set of tokens, one motion layer and
one set of Vue primitives, shared by every web component on the network.

It exists because that set already existed **six times**. `can-web`, `can-dev`, `can-radar`,
`can-exam`, `can-efb` and `can-controller` each carry a `src/components/ui/` directory and a
~1,220-line `src/styles/globals.css`, and the overlapping files are byte-identical — `BaseButton`,
`BaseCard`, `BaseBadge`, `AlertBox`, `Icon` and `ThemeLangControls` do not differ by a character
between can-web, can-controller and can-exam. Six copies that agree today are six copies that
disagree after the next fix, and the drift is invisible: each site's CI only ever builds its own.

The icon tables had already started: 62 distinct glyph names across the six `icons.ts` files,
each site having added what its own pages needed. They did not conflict — but only because nobody
had yet edited one.

## The adoption contract

**Every token name that already existed keeps its spelling.** `--color-can`, `bg-surface`,
`text-ink`, `text-muted`, `border-subtle`, `rounded-card`, `.btn-primary`, `.badge-info`,
`.skeleton`, `.data-table` — all unchanged. `src/styles/tokens.css` is a **superset** of can-web's
`globals.css`, not a replacement for it.

**Component props are unchanged too.** `Button`, `Card`, `Badge`, `Input`, `Select`, `Toggle`,
`DataTable`, `StatCard`, `PageHeader`, `EmptyState`, `Skeleton`, `Spinner`, `AlertBox` and
`Icon` take exactly what `Base*` took in can-web. `Dialog` gains `v-model:open` and an optional
`closeLabel` (the × control's accessible name; unset, `messages.close` decides). `Skeleton` and
`Spinner` gain optional `locale` and `messages`; `Skeleton` also gains `label`. `DataTable`
gains `locale` and `messages` beside its `loadingLabel`. Their accessible name is the label prop,
then `messages.loading`, then `LOADING_UI[locale]` (`src/i18n.ts`, four locales; unset locale
reads zh-cn).

That is deliberate and it is the whole migration strategy: a design system that renames things is
a design system nobody adopts, because adopting it becomes a rewrite of every page rather than a
change of import path. Migrating a site is:

1. delete its `src/components/ui/` and its `src/components/icons.ts`;
2. replace its `src/styles/globals.css` with `@import "@jianyuelab-org/can-ui/styles";` plus whatever is genuinely
   local (can-radar's Leaflet block, a page-specific rule);
3. rewrite the imports — `@/components/ui/BaseButton.vue` → `@jianyuelab-org/can-ui`, dropping
   the `Base` prefix.

Nothing else should have to change. If something does, that is a bug in this repo.

### The peer ranges are as wide as the code allows, not as narrow as the gallery

`astro` is `^6.0.0 || ^7.0.0` and `tailwindcss` is `^4.0.0`, and both are deliberately wider than
what this repo itself builds against — the gallery is on Astro 7 and Tailwind 4.3 because there was
no reason for it not to be.

A peer range is a claim about what the **exported** surface needs, and this package exports almost
no Astro at all: `ThemeScript.astro` is an `is:inline` script with no Astro API in it, and
everything else in the `exports` map is Vue, CSS and TypeScript. The CSS uses `@theme`, `@source`
and `@custom-variant`, all of which are Tailwind 4.0. Nothing here can tell the difference between
Astro 6 and 7.

The first cut said `^7.0.0`, which quietly locked out **can-web**, the site this whole design system
was extracted from (it was on Astro 6 at the time). That is the failure mode to watch for: a
range copied from `devDependencies` describes the gallery's build, not the package's contract, and
the consumers do not upgrade in lockstep. Widen when the exported code genuinely does not care;
narrow only when something in `files` actually breaks on the older major.

## Layout

```
src/
  styles/        tokens.css · base.css · components.css · frame.css · motion.css → index.css
  motion/        the spring engine, momentum projection, gesture tracking
  composables/   useOverlay · usePress · usePreferences · useTheme · useNotifications · haptics
  components/    43 Vue components + ThemeScript.astro + RailScript.astro
  assets/logo/   the identity — 12 official files + 6 generated adaptive ones
  icons.ts       the union of all six sites' icon tables, plus what the chrome needed
  i18n.ts        createTranslator, createSiteI18n, the chrome's own string keys
  networkLinks.ts the switcher groups and the account links
  nav.ts         NavItem / NavSecondary / Workspace — the shell's data shapes
  sites.ts       the nine sites, their labels, who may see each, originsFromEnv
  sitePages.ts   every site's ⌘K pages
  ratings.ts     RATING_INSTRUCTOR · RATING_SUP · RATING_ADMIN · RATING_SHORT
  notifications.ts         kinds, params, paths, row link, icon, badge, relative time
  notificationMessages.ts  NOTIFICATION_MESSAGES · NOTIFICATION_UI · renderNotification
  notificationPoller.ts    the bell's requests and polling loop
  popoverPosition.ts       Popover placement, flip and clamp
  palette.ts     ⌘K items and the matcher
  notFound.ts    NotFound's strings and links
  frame.ts       CanFrame's pure helpers
  rail.ts        the rail's data-rail state
  signOut.ts     the sign-out request
  frameEntry.ts  @jianyuelab-org/can-ui/frame — frame, sign-out and rail helpers, no Vue
  checkPages.ts  check:pages — Bun only (server side), not in the barrel
  demo/          the gallery's islands (not exported)
  pages/         the gallery: / · /motion · /tokens · /brand · /frame
bin/             can-ui-check-pages
test/fixtures/   a fixture src/pages tree for checkPages.test.ts
```

`src/index.ts` is the barrel. `src/demo/` and `src/pages/` are the gallery and are **not** part of
the package's public surface — `package.json`'s `exports` map does not reach them.

## The rules that are load-bearing

### Motion: CSS for what nobody can touch, springs for everything else

This is the split the whole `src/motion/` directory exists to enforce, and it is not stylistic.

A CSS transition has a duration and an end value fixed at the instant it starts. Interrupt it and
the browser's only move is to begin a _new_ transition from wherever the old one got to — **at zero
velocity**. The element stops dead and sets off again. That discontinuity is what an interface
feels like when it is arguing with you instead of following you, and it is unfixable from CSS.

A spring carries position _and_ velocity, so re-targeting mid-flight bends the motion rather than
restarting it.

So: **anything a finger can reach is a spring** — a sheet, a drawer, a segmented indicator, a drag,
a toggle knob. Anything else — an entrance, a page cross-fade, a colour settling, a hover — is CSS,
because it is cheaper and the fact that it cannot be interrupted does not matter.

Three details inside the engine are easy to undo by accident:

- **`Spring.to()` starts from `this.current`**, the presentation value — what is actually on
  screen. Starting from the logical target is what produces the visible jump on a fast double-tap.
- **Velocity is carried, not reset.** `spring.pause()` on grab, never `spring.stop()`: stopping
  zeroes the velocity, and catching a moving surface then visibly hitches.
- **The integration is analytic, not stepped.** A dropped frame produces a longer step rather than
  a wrong one, so 60Hz and 120Hz agree exactly — `spring.test.ts` asserts this to three decimal
  places. Replacing it with Euler integration would pass a casual look and fail on a 120Hz display.

`Spring2D` is two independent springs on purpose. One spring driven by 2D _distance_ desynchronises
the moment X and Y move at different speeds, curving the path and giving a purely horizontal flick
some vertical drift.

### Materials: never stack one on another

Since 27.5.0 the material tokens are opaque with no blur; the classes stay for the adoption contract.

**A material must go on the page, and solid surfaces go on the material.** `Popover` follows this: the
material is the panel, and its contents are opaque.

Dark materials are _darker_ than the page, not lighter.

### Text tiers

`ink`, `muted` and `faint` (`src/styles/tokens.css`). `faint` reaches AA (4.5:1) on every page
surface. `muted` is at least 1.4× `faint` on `surface`. `src/tokens.test.ts` checks both.

| Theme | Token   | Value     | base / surface | raised | sunken | overlay | chrome |
| ----- | ------- | --------- | -------------- | ------ | ------ | ------- | ------ |
| light | `muted` | `#4b5762` | 6.83 / 7.40    | 7.40   | 6.70   | 7.40    | 7.40   |
| light | `faint` | `#66707c` | 4.64 / 5.03    | 5.03   | 4.56   | 5.03    | 5.03   |
| dark  | `muted` | `#98a3af` | 7.50 / 7.50    | 6.97   | 7.69   | 6.63    | 7.22   |
| dark  | `faint` | `#778695` | 5.15 / 5.15    | 4.79   | 5.28   | 4.56    | 4.96   |

"base" is `--background`. Before 27.8.0 `faint` was `#7d8894` / `#5f6c79` (3.6:1) and `muted`
`#4f5b67` / `#8a97a4`.

### The three accessibility preferences are three different answers

- `prefers-reduced-motion` — no _vestibular_ motion, not no feedback. Springs jump to target
  (`Spring.to` checks it every call, live, not cached at import); slides become cross-fades;
  overshoot is dropped. Opacity and colour changes stay, because they carry the meaning.
- `prefers-reduced-transparency` — materials become near-solid and any blur is dropped **entirely**.
  A weakened blur is the worst of both: still a GPU cost, still text on a moving background.
- `prefers-contrast: more` — solid backgrounds and a defined border on anything that was separated
  by a tint or a shadow.

Handled in `motion.css` for the static cases and read by `usePreferences` where the decision is
structural.

### The theme has three modes, and the third one is the default

`light`, `dark`, `system` — and `system` is stored as **the absence of a stored
value** under the `theme` key. That is not a shortcut; it is the contract, and both
`ThemeScript.astro` (which runs before first paint, inline, with no access to this
module) and `useTheme` implement it independently. Anything that is not exactly
`"light"` or `"dark"` means follow the system, so a stray value fails safe.

A two-state toggle has a trapdoor in it: the first tap writes a preference that can
never be taken back, and the member is pinned to one appearance while their phone
goes on switching at sunset around them. Every platform this interface imitates
offers Light / Dark / Automatic, and offers Automatic because it is what most people
want. `ThemeToggle` and `ThemeLangControls` therefore **cycle** light → dark →
system: the explicit choices come first so the common tap still flips the appearance
at once, and `system` sits where somebody looking for it reaches it by pressing again.

**`mode` and `isDark` are different questions.** `mode` is the member's choice;
`isDark` is what is on screen, read off the `dark` class. In `system` mode the choice
does not change at sunset but the rendering does. Render from `isDark` (which logo,
which icon); show selection from `mode`.

Everything is installed once per document: one MutationObserver on the class, one
`prefers-color-scheme` listener, one `storage` listener. Before this, every component
that cared — a Logo, a ThemeToggle, a ThemeLangControls — built its own observer on
the same attribute.

Two failures that are invisible until you look for them, both fixed here:

- **The wipe used to reveal the old palette.** A view transition snapshots the new
  state in the same frame as the DOM change, and `body`'s colour transition has not
  moved at that instant — so the snapshot was painted in the _old_ colours, the wipe
  showed nothing changing, and the real palette popped in when the pseudo-elements
  were torn down. `html.theme-transitioning` now suppresses that transition; the wipe
  _is_ the easing.
- **Reduced motion used to get a hard flash.** The blanket rule collapses every
  transition, so with the wipe skipped the whole viewport changed brightness in one
  frame — which is one of the specific things that preference asks us to stop doing.
  A colour cross-fade is not vestibular motion, so `body` keeps a 200ms one inside the
  reduced-motion block.

### Mobile is a pointer question, not a width question

Every mobile rule in this system is gated on **`pointer: coarse`** — the primary input being a
finger — and not on a breakpoint. That is not a style preference: a 1024px iPad has every one of
these problems and a 375px desktop window has none of them. Gating on width gets both wrong.

**Touch targets.** Two utilities, and picking the wrong one is a real bug rather than a rough edge:

- `.tap-target` expands the hit rectangle by 10px with a pseudo-element, moving nothing. For a
  control whose visual size is the design — the 24px switch track, a dismiss ×. **Only where there
  is clear space around it:** two adjacent ones overlap and the later in DOM order silently
  swallows taps meant for the earlier.
- `.tap-row` raises the element itself to 44px. For rows in a list, where neighbours are flush and
  an expanded hit area would land on the wrong one.

Both are inert with a mouse. A 44px menu row on a desktop is wasted space, and a hit area reaching
10px past a button catches clicks aimed at the thing beside it.

Everything built before this pass was under 44px on touch: the switch at 24, the dismiss × at 24,
the segmented items at 28, the theme and language buttons at 36, the nav sub-links at 32. Only
`.btn` and `.input` had ever been given a floor.

**The scroll lock has to take the body out of flow.** `overflow: hidden` on `<html>` is the
textbook answer and does nothing on iOS Safari — the page scrolls behind the backdrop and
rubber-bands while a sheet is being dragged. `useOverlay` also sets `position: fixed` on the body
with a negative `top`, and **puts the scroll position back on release**; forgetting that half
sends the member to the top of the page every time they close a dialog.

**The keyboard is measured, not assumed.** A bottom-anchored dialog — which is what every dialog
becomes on a phone — is covered by the on-screen keyboard, because `position: fixed` resolves
against the layout viewport and the keyboard only resizes the _visual_ one. Chrome can be told
(`interactive-widget=resizes-content` in the viewport meta, which the layouts carry); Safari
cannot, so `useViewport` measures the difference and publishes `--keyboard-inset`. Dialog, Sheet
and CommandPalette pad by it. Any new overlay with a text field in it should too.

**A control that does not fit scrolls; it does not wrap or shrink.** Four CJK segments do not fit
on a 375px phone. Wrapping turns one control into two rows that stop reading as a single choice,
and shrinking makes the labels illegible before it makes them fit. `.segmented` scrolls, hides its
scrollbar, and the component scrolls the selected segment into view — so the state is never the
part that is off-screen.

**Bottom-anchored chrome clears the home indicator** with `pb-safe`, and that includes a sheet's
_body_ when it has no footer, or the last row is visible but not tappable. `pb-safe` replaces the
bottom padding with the inset, which is 0 off a phone. A padded footer uses `pb-safe-N` (e.g.
`pt-4 pb-safe-4`): the larger of the inset and spacing step N.

### Custom utilities are `@utility`

`base.css` declares its utilities (`bg-surface-*`, `border-subtle`, `border-strong`,
`divide-subtle`, the materials, `pb-safe`) with `@utility`. Tailwind v4 generates variants only
for registered utilities: a plain class inside `@layer utilities` has no `hover:`, `sm:` or
`dark:` form, and those call sites compile to nothing. `bg-can`, `text-can` and `border-can` come
from `@theme`.

### `@source` in index.css is not optional

Tailwind v4 auto-detects source files but **deliberately skips `node_modules`** — and this package
_is_ node_modules to every consumer. `src/styles/index.css` therefore carries an explicit
`@source "../"`, which overrides that exclusion and points at can-ui's own `src/`.

Without it, every utility that appears only inside a can-ui component is missing from the
consumer's build: `bg-info-bg` on AlertBox, `size-11` on a large icon button, the entire `sm:` half
of DataTable. It arrives as a handful of unrelated-looking spacing bugs rather than as an obvious
missing scan path, which is why it is worth the paragraph.

### Consumers must mark this package `noExternal`

The package ships **source** — `.vue`, `.ts`, `.css` — not a build. That is deliberate: every
consumer is the same Astro + Vue + Tailwind v4 toolchain, so a build step here would only be a
second compiler in the way. The cost is that Vite must be told not to externalise it:

```js
// astro.config.mjs in the consuming site
export default defineConfig({
  vite: { ssr: { noExternal: ["@jianyuelab-org/can-ui"] } },
});
```

Without it SSR tries to `require` a `.vue` file and the page 500s on first render.

### Dev port 4327

The ladder is fixed: 4321 can-web, 4322 can-dev, 4323 can-radar, 4324 can-efb, 4325 can-exam,
4326 can-controller, **4327 can-ui**, 4328 can-portal, 4329 can-database, 4330 can-va. The next
free one is 4331. (can-exam used to say 4324 as well — can-efb had it first, so can-exam moved; its
`package.json`, its `PUBLIC_ORIGIN` default and its `.env.example` all say 4325 now. can-docs is off
the ladder entirely on VitePress's 5173.)

### TypeScript stays on 6.x

TS 7 is the native port and breaks both halves of the type gate: `astro check` dies inside
`@astrojs/language-server`, and `vue-tsc` cannot resolve `typescript/lib/tsc`. Neither is our code.
Revisit when `@astrojs/check` and `vue-tsc` ship TS 7 support — not because a bot reopened the bump.

## The chrome layer

`CanFrame`, `SidebarNav`, `ThemeLangControls`, `CommandPalette`, `Drawer` and `Avatar` are the
site frame. The four couplings below were found lifting `AppShell`, which 27.2.0 removed. They
were the last things lifted because they were the only ones with real couplings rather than
merely large ones, and the couplings are worth naming — the next shell somebody tries to share
will have the same four:

1. **`AppShell` called can-api.** Sign-out was `api("/api/v1/auth/signout")` inline. A design
   system that knows the network's auth endpoint is not a design system. It is now an `@signout`
   event; the site makes the call, which it has to anyway — clearing the cookie is can-api's job
   and only the site knows where to send the member afterwards.
2. **It imported the site's i18n module.** Now `messages` in, `src/i18n.ts` out.
3. **The brand was `<img src="/logo-full.png">`** — a path only can-web serves. Now a slot,
   defaulting to `<Logo>`, which resolves its own bundled asset.
4. **The account menu linked to `/pilots/status`**, a route on one of six sites. Now
   `profileItems`, or the `profileMenu` slot.

Everything else about them is unchanged from can-web — the layout, the breakpoints, the class
lists. Those were argued about once already; re-deciding them while moving files is how a
migration becomes a redesign nobody asked for.

**`ThemeLangControls` is the single most duplicated file on the network** — 243 lines, byte for
byte identical in all six sites. It is also the one nobody would notice drifting, because a
language menu offering three locales on one site and four on another is only visible to somebody
who opens both.

The language menu is a `Popover` (teleported, `fixed`), so no scroll container clips it; `placement` (Popover's `Placement`) sets where it opens — default `bottom-end` inline, `top-end` floating, and CanFrame's rail passes `top-start`.

Two fixes went in on the way, both real bugs rather than tidying:

- **`SidebarNav` derived which sections start open exactly once, during setup.** A `navigation`
  array that changed afterwards — a locale switch, a rail built from a computed — never
  re-derived, so the active section silently stopped opening. It is a watcher now, and a section
  the member has explicitly toggled is left alone rather than being re-opened under them.
- **`useOverlay`'s scroll lock is reference-counted.** A sheet opened from inside a dialog used to
  restore `overflow` when _it_ closed, letting the page scroll behind the dialog still open.
- `useOverlay` routes Escape and Tab through one document listener. The most recently opened
  eligible overlay handles each key. Closed, disconnected and disposed overlays are skipped.
  Reopening puts a surface at the top. Escape skips `dismissible: false`; Tab skips `trapFocus: false`.
  Closing a background surface keeps focus in the foreground surface. Focus returns to a connected
  opener only when it stays inside any retained foreground overlay.
  Focus return runs after rendering, including disposal of teleported children, and preserves a
  subsequent explicit focus move.

### `CanFrame` — the network frame

Every site renders `CanFrame` from one `src/components/Frame.vue`. It replaces `SiteHeader`,
`AppShell` and can-efb's `AppRail`.

Since 27.6.0: the content bar opens a nav group (an item with children and no href) as a menu.

Since 27.7.0:

- `layout="map"` takes `rail` (default false): an icon rail under the bar from 768px, the drawer below 768px. The bar shows no site nav links when `rail` is set.
- `layout="rail"` is deprecated. Use `layout="map"` with `rail`.
- The map root carries `.frame-map` or `.frame-map-rail`. Both set `--frame-top` (the bar height), `--rail-current` and `--tabbar-height` for fixed-position pages. With `rail`, `--rail-current` is `--map-rail-width` from 768px and 0 below; otherwise 0.
- `frame.css` adds `--frame-bar-height` (3.5rem plus the 1px border) and `--map-rail-width` (3.5rem). The map vars are set on the frame root and on `:root` while a map frame is on the page.
- With `rail`, in-flow content in `<main>` is already offset by the rail. Fixed or absolute content adds `--rail-current`. Never both.
- Pages are full-width; use the frame gutter, no max-width container. The frame has no max-width cap: content, tool and map bars, the tool `<main>` and `SiteFooter` all use `.page-gutter` (`px-4 sm:px-6 lg:px-8`, in `components.css`, so a utility overrides it). A site that upgrades drops its own `mx-auto max-w-*` page containers and uses `.page-gutter`. The content `<main>` adds no gutter; a page there puts `.page-gutter` on its own sections.
- `NotFound` is the network's 404 page, rendered inside the frame. The site sets HTTP 404. Strings come from `NOT_FOUND_UI` (four locales), overridable through `messages.notFound.*`. Links: this site's `homeHref`, the radar and the docs via `siteUrl`, minus the current site. Slots: `backdrop`, `actions`.
- `sitePages.ts`: efb `/settings`, exam `/training`, portal `/super/points`; controller lists reservations before rules.

- `layout`: `content` (top bar, own nav, full `SiteFooter`), `tool` (top bar, sidebar below it,
  compact footer), `map` (56px bar, full-bleed, no footer, optional icon rail with `rail`), and
  the deprecated `rail` (side rail, bottom tabs under 768px).
- Five parts, in this order, in every layout: brand and `NetworkMenu`, ⌘K, the `notifications`
  slot, `ThemeLangControls`, `AccountMenu`.
- `NetworkMenu` groups the network by audience (`src/networkLinks.ts`): Public, Flying, Controlling, Management, Developers. The trigger names the current page's entry.
- `AccountMenu` shows the same links on every site (`accountLinks`): Pilot panel, Account, then the `profileMenu` slot, then Sign out.
- `secondary`, `workspaces`, `activeWorkspace` and `profileItems` are accepted and ignored since 27.5.0. `buildWorkspaces` and `WORKSPACE_SITE_KEYS` stay exported until every site has dropped them.
- The frame renders `<main id="main-content">`. A site does not render its own.
  The skip link targets it; every layout's `<main>` carries `.focus-ring`, so keyboard focus
  draws base.css's 2px `--color-can` outline inset by 2px, and mouse focus draws none.
- ⌘K lists the site's own nav, then other sites' `pages` (`sitePages.ts`), grouped by site.
  `palette.ts` filters by `visibleSites` plus each page's `minRating` and `signedIn`. This is
  presentation only; access stays with each site and can-api.
- The matcher ranks name, section and href first, then other-locale titles, keywords and the
  site name.
- `navLeaves` in `nav.ts` is the one flattener shared by the palette, `frameLinks` and `railTabs`.
- `AccountMenu` posts to the site's own `POST /api/v1/auth/signout`, which every site serves and
  forwards to can-api. That path and `/api/v1/notifications/*` are the endpoints can-ui knows.
  `afterSignOut` is `reload` on public sites and `web` (can-web `/`) on gated ones.
- `signOut` returns `Promise<boolean>`. On a failed request it does not navigate, and
  `AccountMenu` shows the chrome key `signOutFailed` inline. Sites translate `signOutFailed` with
  the other chrome keys.
- `rail` state is `<html data-rail>`, written before paint by `RailScript.astro` and read by
  `rail.ts`. `frame.css` holds `--rail-*`, `--tabbar-height`, `.app-rail` and `.tab-bar`, with
  can-efb's names and values. Its rules are unlayered. The rail does not offset page content; the
  site uses `--rail-current`. The storage key stays `efb.rail`.
- On phones the rail layout shows the tab bar: up to three nav items, then ⌘K, then "Me".
  `railTabs` flattens groups for the phone only and picks the leaves (`NavItem` or `NavChild`)
  flagged `phoneTab`, or the first three internal leaves. "Me" opens a bottom sheet (via
  `useOverlay`) with the remaining leaves, then `NetworkMenu`, the
  `notifications` slot, `ThemeLangControls` and `AccountMenu`, so the frame carries all five parts
  without a settings page. can-efb's settings page may keep its own controls. With the bell on,
  the Me tab carries the unread badge and the sheet's first row opens the notification list.
- `CanFrame` computes `isPhone` only after mount, and ignores ⌘K when `event.defaultPrevented`.
- `FrameSearchButton` and `FrameSidebar` are `CanFrame` internals, not exported from the barrel.
- `@jianyuelab-org/can-ui/frame` (`frameEntry.ts`) exports the frame's pure half with no Vue in
  its import graph, for middleware and endpoints: `FrameLayout`, `FrameUser`, `NoAccessReason`,
  `AfterSignOut`, `SIGN_OUT_PATH`, `signOut`, `signOutDestination`, `RailState`, `RailSetting`,
  `RAIL_STORAGE_KEY`, `initialRail`, `effectiveRail`, `currentRail`, `setRail`, `frameLinks`,
  `reachableSites`, `railTabs`. `frameEntry.test.ts` checks the graph.
- `NoAccess` renders inside the frame. The site sets HTTP 403. It lists reachable sites from
  `visibleSites`; slot `next-steps` holds site guidance.
- `check:pages` also rejects `*.test.*` files anywhere in the supplied pages tree, including
  TypeScript endpoint tests. Tests live outside `src/pages`.
- Each site runs `check:pages` (`bin/check-pages.ts`) in CI. It fails when a `sitePages.ts` entry
  has no route in that site's `src/pages`. Catch-all routes do not count. can-docs has no check.

27.2.0 removed `SiteHeader`, `AppShell`, `siteHeader.ts` and `headerNetworkSites`.

`buildWorkspaces` in `src/nav.ts` is deprecated; `CanFrame` no longer renders its output.

`.focus-ring` (`src/styles/base.css`) draws the focus outline inside the element. Chrome controls
inside a clipping or scrolling container carry it.

`.field-focus` (`src/styles/base.css`) goes on a bar holding a bare text input, such as ⌘K's
search row. While the input has `:focus-visible` the bar draws a 2px `--color-can` line along its
bottom edge and the input draws no outline.

### Notifications

- `CanFrame` `notifications` (default `false`) renders `NotificationBell` in part 3 when `user` is
  set. Slot content overrides it. One `useNotifications` state per frame.
- Placement: bar layouts between ⌘K and `ThemeLangControls`, panel `bottom-end`. Rail desktop: a
  row after ⌘K, panel `right-start`. Rail phone: badge on the Me tab; the sheet's first row swaps
  the sheet to the list, with a back button.
- Requests are same-origin with `credentials: "include"`: `GET /api/v1/notifications/unread`,
  `GET /api/v1/notifications?before=&limit=20`, `PATCH /api/v1/notifications/{member|broadcast}/{id}`,
  `POST /api/v1/notifications/read-all`. Each site forwards them to can-api.
- Count: on mount, on becoming visible, every 60 s while visible; none while hidden. Three
  consecutive failures → 5 min. No error badge. 401 or 404 on the count or the list hides the
  bell until reload, so a site without the proxy entries shows no bell.
- Opening the panel marks nothing read. A click marks the row read, then navigates: same site by
  path, other sites by `siteUrl` with `origins`. An unknown `site` renders an unlinked row.
- Mark all read: `markAllRead(upTo)` sends `POST read-all` with `{ "upTo": <createdAt of the newest
loaded row> }`, and no body when nothing is loaded. Locally only rows with `createdAt <= upTo`
  become read; newer rows stay unread and the count is what remains of them. The next poll
  corrects the count.
- Text: `renderNotification(item, locale)`. can-ui carries `NOTIFICATION_MESSAGES` (26 kinds ×
  four locales) and the bell's strings (`NOTIFICATION_UI`, read as `notifications.*`), as
  `sites.ts` carries site names. Sites add no translations. A site may override `notifications.*`
  through `messages`. Unknown locale → zh-cn; unknown kind → `notifications.generic`.
- Template syntax: `{name}` is a param; `[…]` is dropped unless every placeholder inside has a
  value. `redemption.cancelled` puts the refund in such a segment: no `points`, no refund clause.
  Ratings render as codes (`RATING_SHORT`).
- `amount` renders signed (`+500`, `-500`) through `Intl.NumberFormat` with `signDisplay:
"exceptZero"`. `points.adjusted` uses it.
- `NOTIFICATION_KINDS` copies can-api's `notify` constants. `notificationMessages.test.ts` fails
  when a kind lacks a message in any locale or a placeholder names a param the kind lacks. A new
  kind lands in can-api and here in the same release.
- Badge: none at 0, `99+` at 99 (can-api caps the count at 99). The markup is one internal
  component, `NotificationBadge.vue` (`corner` and `pill`), used by the bell, the rail and the Me
  sheet. It is not exported. Its fill is `--color-badge` (`#dc2626`, 4.83:1 against white in both
  themes; `--color-danger` is too light in dark mode).
- A row click marks the row read locally and sends the PATCH with `keepalive`; the anchor
  then navigates by itself, so a site's client router still handles same-site links. `notificationLabel` and `notificationAnnouncement` give the bell's accessible name and
  live-region text to `NotificationBell` and `CanFrame`.
- `Popover` placements: `bottom-start`, `bottom-end`, `top-start`, `top-end`, `right-start`.
  `right-start` flips left when the right has no room and aligns bottom edges near the viewport
  bottom (`popoverPosition.ts`). A ResizeObserver on the open panel re-places it when its content
  resizes. The rail bell passes `offset` 21 so the panel clears the rail border.
- `/frame?bell=on|empty|off` shows the bell with fixtures, via `NOTIFICATION_FETCH_KEY`.

### `sites.ts` — the network's map of itself, and the one place strings live

`NetworkMenu` and `SiteFooter` are the second thing lifted here for the reason `ThemeLangControls`
was, and the drift had already happened by the time they were. "Which sites exist and how do I link
to one" was written down independently in can-web, can-controller, can-portal and can-efb, and
**not written down at all** in can-exam, can-dev and can-radar. Measured rather than assumed: the
exam centre linked to one other site, the radar — the most public page on the network — linked to
none, and the section switcher offered three destinations out of nine. Getting from the radar to the
flight bag required knowing a hostname.

Both copies of the footer also carried the same broken link — `https://github.com/Cerulean Aviation
Network/`, a URL with two spaces in it, left by the AirwaySN rename and shipped on every page of two
sites, because nothing type-checks a string that happens to be a URL. It is one constant now.

**This module carries strings, and that is a deliberate exception to the i18n rule.** Everywhere else
the site owns the dictionary and can-ui only knows how to read one. These strings name can-ui's
_peers_: "在线雷达" is not a phrase the radar gets to write differently from the way the exam centre
writes it, the same way `LANGUAGES` carries each language's endonym instead of asking seven sites to
spell 日本語. Pushed out, it is nine names × four locales × seven sites — 252 strings kept in step by
memory, where the first one to drift is the one nobody notices. What a site says about **itself**
still belongs to the site.

Two things it deliberately does not do. `minRating` is **a hint for drawing a menu, not a guard** —
the listed sites check their own sessions and can-api checks every route; its only job is to keep a
link out of a menu when following it would certainly 403. And a **missing** rating hides more rather
than less, with an explicit `typeof` check, because `undefined >= 8` being false is luck rather than
intent. `src/sites.test.ts` pins both, along with every locale having every label and every icon
naming a real path — none of which throws when wrong, which is why they are tested.

`siteUrl` (and `visibleSites`/`buildWorkspaces`, which call it) take an optional `origins:
SiteOrigins` — a dev/staging override, since a site running on a dev box already reads its own
env-configured origin and needs a way to hand it to another site's link. It never decides which
sites show, only where a shown one points; the registry origin is still the default.

`CanFrame`, `NetworkMenu`, `SiteFooter`, `AccountMenu` and `NoAccess` all take the same optional
`origins` prop and pass it straight through to whichever of the above they call, so a dev box's
links point at other sites' dev origins instead of production.

### Still not here

**`AppRail`** is `CanFrame layout="map"` with `rail` now (`layout="rail"` is deprecated).

**Toasts.** Feedback comes in four kinds and this system covers three; there is no transient
"completion" surface yet. `AlertBox` occupies the space in the meantime.

## The brand assets

`src/assets/logo/` holds the identity: twelve files, being two orientations (`H` horizontal, `V`
vertical) × two wordmark inks (`B` black, `W` white) × three wordmarks (`C` Chinese, `CE` Chinese
over English, `E` English). **They are kept verbatim, names untouched** — they are a brand
deliverable and those names are what people say to each other about them.

Three things about them are load-bearing:

**The black/white pair differ only in the wordmark's fill.** The mark itself is the same two brand
blues in both. That is why `<Logo>` exists rather than an `<img>` at each site: the call site
should never pick, because the choice has exactly one right answer at any moment and gets it wrong
the first time somebody adds dark mode. The component reads the theme.

**The mark is inlined and the lockups are files, and the split is measured.** The mark is four
paths, ~1.4 KB — cheap enough to inline, which buys `currentColor` and a first-paint render with
no second request. A wordmark is CJK converted to outlines: 5.9 KB for Chinese, **18.7 KB** for
Chinese + English, in one path. Inlining that puts a picture of some text into every page's
JavaScript. `LogoMark` is the mark; `Logo` is the lockup.

**`adaptive/` is generated, not authored.** Six files derived from the `-B-` originals with the
wordmark's `fill` swapped to `currentColor` and the mark's two blues left alone. They exist for the
case where the whole lockup has to take an arbitrary colour — over a photograph, in single-colour
print — and they only work **inlined**: an external SVG in an `<img>` cannot inherit
`currentColor`, and a CSS `mask-image` would flatten the two-tone mark to one colour. Regenerate
them from the originals rather than editing them.

> **Brand colour.** The UI brand is the logo's sky blue: `--color-can` is `#47b5fa` in dark and `#1a73b5` in light. `src/tokens.test.ts` checks AA contrast on every page surface.
> Text on `bg-can` uses `--color-on-can` (`text-on-can`): white in light, #0b0f14 in dark.

**A question of naming.** These components dropped the `Base` prefix (`BaseButton` → `Button`).
Inside a site's own `components/ui/` the prefix disambiguated a design-system button from a page
component; imported from `can-ui` the package name already does that job.

## Versions

`vXX.YY.ZZ`. `XX` is the year, rolling over in September: September 2026 to August 2027 is `27`.
`YY` counts from 1; `0` is reserved for pre-release. `ZZ` is the patch. Tags are `v27.1.0`.
Every site pins the exact version.

Publishing a release runs `.github/workflows/bump-consumers.yml`. It waits until the version is on
GitHub Packages, then opens `chore: bump can-ui to <version>` (branch `chore/can-ui-<version>`) in
each of the nine site repos (can-docs included), with the exact pin and an updated `bun.lock`.
The workflow uses its automatic `GITHUB_TOKEN` with `packages: read` for the registry wait and
lockfile update. The can-ui package must grant Actions read access to `JianyueLab-Org/can-ui`.
The update uses Bun **1.4.2** and `bun install --lockfile-only --ignore-scripts`; it installs no
dependencies and runs no lifecycle scripts.

### Consumer bump App configuration

Configure these Actions values on `JianyueLab-Org/can-ui` before enabling consumer bumps:

- Repository variable `CAN_UI_BUMP_APP_ID`: the GitHub App's numeric ID.
- Repository secret `CAN_UI_BUMP_APP_PRIVATE_KEY`: that App's PEM private key.

The App needs repository **Contents: Read and write** and **Pull requests: Read and write**.
**Metadata: Read-only** is automatic. It needs no Packages, Workflows or organization permissions.
The App must allow installation on both organizations. Install it with selected-repository access:

- `JianyueLab-Org`: `can-web`, `can-dev`, `can-exam`, `can-radar`, `can-efb`, `can-controller`,
  `can-portal`, `can-database`, `can-docs`.

Every consumer is in `JianyueLab-Org`; the App needs no access to `JianyueLab`.

Each matrix job mints an installation token scoped to its one target repository and explicitly
requests only Contents write and Pull requests write. Checkout does not persist credentials.
Only checkout, the existing-PR lookup and branch/PR creation receive the App token; package
resolution receives only the read-only workflow token. The App action revokes its token after
the job. Target repositories need no bump secrets or workflows.

The workflow's matrix is the consumer list; add a new consumer there and to its organization's
selected App repositories. Missing App configuration or installations blocks bump jobs; the
workflow has no PAT fallback. This code change does not provision the App or its credentials.

## Commands

```bash
bun install
bun run dev            # gallery on :4327 — the interactive demo
bun run lint           # format:check + astro check + vue-tsc + bun test
bun run build          # what CI builds
bun test               # pure modules and isolated Vue DOM overlay regressions
bun run format         # prettier --write .
./bin/check-pages.ts <site> [pagesDir]   # what a site's check:pages runs
```

**The gate is `bun run lint` followed by `bun run build`.** Both halves of the typecheck are
needed: `astro check` diagnoses `.astro` and `.ts` and _silently ignores `.vue`_ — it reports
"0 errors" for a component containing any type error at all — so `vue-tsc` runs over
`tsconfig.vue.json` as well via `scripts/typecheck-vue.mjs`.

`bun test` covers the pure modules: `src/motion/spring.ts`, `src/sites.ts`, `src/sitePages.ts`,
`src/nav.ts`, `src/i18n.ts`, `src/palette.ts`, `src/frame.ts`,
`src/rail.ts`, `src/signOut.ts`, `src/checkPages.ts`, `src/popoverPosition.ts`,
`src/notifications.ts`, `src/notificationMessages.ts`, `src/notificationPoller.ts`, `src/notFound.ts` and
`src/composables/useNotifications.ts`. Each can be wrong with nothing on screen looking wrong.
`useOverlay` regressions mount Vue components in Happy DOM subprocesses. Their globals and Vue's
document cache do not leak into other tests. Browser checks still cover layout and native focus.
Components are also covered by the type gate, the build and the gallery.

## The gallery is part of the work

`src/pages/` is not documentation, it is the prototype. An interface like this cannot be specified
on paper: you find out whether a spring feels right by grabbing it. `/motion` in particular is
where the two spring parameters are exposed on sliders next to a CSS transition doing the same
move, because the difference between them is invisible in a screenshot and obvious in three
seconds of clicking.

Keep it working. A gallery that has drifted from the components is worse than none, because it
becomes the thing people trust instead of reading the source.

`public/logo.png` is the gallery's copy of the sites' `/logo.png`, the `SiteFooter` default. It is
not in `files` and does not ship.
