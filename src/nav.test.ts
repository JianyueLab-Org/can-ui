import { describe, expect, test } from "bun:test";
import { isCurrentPath, navLeaves, type NavItem } from "./nav";

describe("isCurrentPath", () => {
  test("the root only lights on the root", () => {
    expect(isCurrentPath("/", "/")).toBe(true);
    expect(isCurrentPath("/", "/route")).toBe(false);
  });

  test("a child route lights its parent; a sibling sharing a prefix does not", () => {
    expect(isCurrentPath("/route", "/route")).toBe(true);
    expect(isCurrentPath("/route", "/route/expand")).toBe(true);
    expect(isCurrentPath("/route", "/routes")).toBe(false);
  });

  test("a trailing slash is the opt-out from prefix matching", () => {
    expect(isCurrentPath("/pilots/", "/pilots")).toBe(true);
    expect(isCurrentPath("/pilots/", "/pilots/")).toBe(true);
    expect(isCurrentPath("/pilots/", "/pilots/flights")).toBe(false);
  });

  test("absolute, empty and placeholder links never light", () => {
    expect(isCurrentPath("https://ceruleanavi.net", "/")).toBe(false);
    expect(isCurrentPath("#", "/")).toBe(false);
    expect(isCurrentPath("", "/")).toBe(false);
    expect(isCurrentPath(undefined, "/")).toBe(false);
  });
});

describe("navLeaves", () => {
  const nav: NavItem[] = [
    { name: "A", href: "/a", icon: "home", phoneTab: true },
    { name: "Ph", href: "#", icon: "home" },
    { name: "Empty", icon: "home" },
    {
      name: "G",
      icon: "paperAirplane",
      children: [
        { name: "C1", href: "/c1", phoneTab: true },
        { name: "C2", href: "#", icon: "map" },
        { name: "C3", href: "/c3", icon: "map" },
      ],
    },
    { name: "Z", href: "/z", icon: "users" },
  ];

  test("walks items then children in order, dropping # and hrefless", () => {
    expect(navLeaves(nav)).toEqual([
      { name: "A", href: "/a", icon: "home", phoneTab: true },
      {
        name: "C1",
        href: "/c1",
        icon: "paperAirplane",
        phoneTab: true,
        group: "G",
      },
      { name: "C3", href: "/c3", icon: "map", phoneTab: false, group: "G" },
      { name: "Z", href: "/z", icon: "users", phoneTab: false },
    ]);
  });

  test("an empty nav", () => {
    expect(navLeaves([])).toEqual([]);
  });
});
