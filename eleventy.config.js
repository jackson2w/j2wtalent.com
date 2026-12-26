// Jackson Talent Strategies (j2wtalent.com). Eleventy 3, from Will's starter kit (website-building-preferences/starter).
// Global data lives in src/_globals/: src/_data/ is a frozen copy the mockups repo reads by path (see its README).
import rss from "@11ty/eleventy-plugin-rss";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ public: "/" });          // _redirects, favicons, icons/ (_headers is generated)
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/fonts");
  eleventyConfig.addPassthroughCopy("src/js");
  eleventyConfig.addPassthroughCopy("src/img/og");                // share images stay plain JPGs at a fixed URL
  eleventyConfig.addPassthroughCopy("src/img/articles");          // article photos at a fixed URL, for the feed
  eleventyConfig.ignores.add("src/_data/**");
  // Articles: one Markdown file each in src/articles/, written there by the publisher from Will's notes. The section, its
  // menu entry and its feed link appear with the first article and not before.
  const hasArticles = existsSync("src/articles") && readdirSync("src/articles").some((f) => f.endsWith(".md"));
  eleventyConfig.addGlobalData("hasArticles", hasArticles);
  eleventyConfig.amendLibrary("md", (md) => md.set({ html: false, linkify: true, typographer: true }));
  eleventyConfig.addCollection("posts", (api) => api.getFilteredByGlob("src/articles/*.md").sort((a, b) => b.date - a.date || a.url.localeCompare(b.url)));
  eleventyConfig.addFilter("longDate", (d) => new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Chicago" }));
  const words = (html) => String(html).replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  eleventyConfig.addFilter("words", words);
  // A photo that opens an article is on the first screen: load it at once.
  eleventyConfig.addFilter("leadPhoto", (html) => String(html).replace(/^\s*<p><img /, '<p><img loading="eager" fetchpriority="high" '));
  eleventyConfig.addFilter("minutes", (html) => Math.max(1, Math.round(words(html) / 230)));
  // The items under a "References" heading, as plain text, for the citation list in the structured data
  eleventyConfig.addFilter("references", (html) => {
    const m = String(html).split(/<h2[^>]*>\s*(?:References|Sources)\s*<\/h2>/i)[1];
    if (!m) return [];
    return [...m.split(/<h2/i)[0].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => x[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim());
  });
  eleventyConfig.addFilter("absolute", (html) => String(html).replace(/(href|src)="\//g, `$1="https://j2wtalent.com/`).replace(/]]>/g, "]]&gt;"));
  eleventyConfig.addFilter("httpDate", (d) => new Date(d).toUTCString());
  eleventyConfig.addFilter("yaml", (s) => JSON.stringify(String(s ?? "")));
  // Every <img> becomes AVIF -> WebP -> JPEG <picture> at several widths, sized, lazy by default.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "jpeg"],
    widths: [320, 640, 960, 1600],
    outputDir: "./_site/img/built/", urlPath: "/img/built/",
    htmlOptions: { imgAttributes: { loading: "lazy", decoding: "async", sizes: "(min-width: 60rem) 60rem, 100vw" } },
  });
  // "/css/style.css" | fp -> "?v=<content hash>"
  eleventyConfig.addFilter("fp", (url) => url + "?v=" + createHash("sha256").update(readFileSync("src" + url)).digest("hex").slice(0, 10));
  // security.txt Expires: midnight UTC one year after the build date (RFC 9116 wants < 1 year; a deploy renews it)
  eleventyConfig.addFilter("yearFromBuild", () => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() + 1); return d.toISOString().slice(0, 10) + "T00:00:00Z"; });
  eleventyConfig.addFilter("stripTags", (s) => String(s).replace(/<[^>]+>/g, ""));
  // JSON-LD helpers: 2026-12-25 from a front matter date, a copy of an object with more keys, numbered references to nodes
  eleventyConfig.addFilter("isoDay", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("merge", (o, extra) => ({ ...o, ...extra }));
  eleventyConfig.addFilter("ldList", (nodes) => nodes.map((n, i) => ({ "@type": "ListItem", position: i + 1, item: { "@id": n["@id"] } })));
  eleventyConfig.addPlugin(rss);
  return { dir: { input: "src", includes: "_includes", data: "_globals", output: "_site" } };
}
