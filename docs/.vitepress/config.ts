import { defaultClientConditions, defaultServerConditions } from "vite";
import { defineConfig } from "vitepress";

import { API_PACKAGES, REPOSITORY } from "../scripts/api.ts";
import { readmeLink } from "../scripts/links.ts";
import { nav, sidebar } from "./navigation.ts";

/** The site is served from `https://<owner>.github.io/aixm-ts/`; set DOCS_BASE to serve it elsewhere. */
const base = process.env["DOCS_BASE"] ?? "/aixm-ts/";

/** Every package with a page under `packages/`, and in the API reference. */
const PACKAGES = API_PACKAGES.map((entry) => entry.slug);

/** The published site. Link previews need the absolute URL of their image. */
const SITE = "https://jjwtay.github.io/aixm-ts/";

export default defineConfig({
  title: "aixm-ts",
  titleTemplate: ":title · aixm-ts",
  description:
    "Typed AIXM for TypeScript: types generated from the AIXM schemas, a parser and builder, GeoJSON, and chart symbols.",
  base,
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: `${base}logo.svg` }],
    ["meta", { property: "og:image", content: `${SITE}social.png` }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
  ],
  cleanUrls: true,
  // The page about the symbols draws with the sources of the packages, so it needs no build.
  vite: {
    resolve: { conditions: ["@aixm-ts/source", ...defaultClientConditions] },
    ssr: { resolve: { conditions: ["@aixm-ts/source", ...defaultServerConditions] } },
  },
  lastUpdated: true,
  srcExclude: ["scripts/**", "tests/**", "README.md"],
  markdown: {
    theme: { light: "github-light", dark: "github-dark" },
    config: (md) => {
      // README links are relative to the package directory on GitHub.
      md.core.ruler.push("readme-links", (state) => {
        const page = typeof state.env.relativePath === "string" ? state.env.relativePath : "";
        for (const token of state.tokens) {
          for (const child of token.children ?? []) {
            const href = child.type === "link_open" ? child.attrGet("href") : null;
            if (href !== null) {
              child.attrSet(
                "href",
                readmeLink(href, page, { repository: REPOSITORY, packages: PACKAGES }),
              );
            }
          }
        }
      });
    },
  },
  themeConfig: {
    // Switched by the theme of the site itself, not that of the system.
    logo: { light: "/logo-wordmark.svg", dark: "/logo-wordmark-dark.svg", alt: "aixm-ts" },
    siteTitle: false,
    nav,
    sidebar,
    outline: { level: [2, 3] },
    search: { provider: "local" },
    socialLinks: [{ icon: "github", link: REPOSITORY }],
    editLink: {
      // Serialized into the client bundle: it cannot use variables of this module.
      pattern: ({ filePath }) => {
        const pkg = /^packages\/([^/]+)\.md$/.exec(filePath)?.[1];
        const file = pkg === undefined ? `docs/${filePath}` : `packages/${pkg}/README.md`;
        return `https://github.com/jjwtay/aixm-ts/edit/main/${file}`;
      },
      text: "Edit this page on GitHub",
    },
    footer: {
      message: "Typed AIXM for TypeScript.",
      copyright: `<a href="${REPOSITORY}">aixm-ts on GitHub</a>`,
    },
  },
});
