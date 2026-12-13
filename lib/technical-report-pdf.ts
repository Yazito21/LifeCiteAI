import { readFile } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { createRequire } from "node:module";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { TechnicalReportDocument } from "@/components/report/technical-report-document";
import type { TechFixes, TechReport } from "@/lib/technical-report-types";

const FONT_CSS = [
  "https://cdn.jsdelivr.net/npm/@fontsource/manrope@5/400.css",
  "https://cdn.jsdelivr.net/npm/@fontsource/manrope@5/700.css",
  "https://cdn.jsdelivr.net/npm/@fontsource/manrope@5/800.css",
  "https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@5/400.css",
  "https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@5/700.css",
  "https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@5/800.css",
];

// Loaded at runtime: Next.js rejects a static react-dom/server import in the app-router graph.
const nodeRequire = createRequire(path.join(process.cwd(), "package.json"));
function renderMarkup(el: unknown): string {
  const mod = nodeRequire("react-dom/server") as { renderToStaticMarkup: (e: unknown) => string };
  return mod.renderToStaticMarkup(el);
}

export async function buildHtml(report: TechReport, logoUrl: string | null, origin: string, fixes: TechFixes | null = null): Promise<string> {
  const css = await readFile(path.join(process.cwd(), "components/report/technical-report.css"), "utf8");
  let body = renderMarkup(createElement(TechnicalReportDocument, { report, logoUrl, fixes }));
  // The Lifewood logo lives in public/; point it at this deployment so the browser can load it.
  // Embedded so the render never depends on the deployment being publicly reachable (preview protection).
  const logo = await readFile(path.join(process.cwd(), "public/lifewood-logo-color.png"));
  body = body.replace('src="/lifewood-logo-color.png"', `src="data:image/png;base64,${logo.toString("base64")}"`);
  const fonts = FONT_CSS.map((href) => `<link rel="stylesheet" href="${href}">`).join("");
  return `<!doctype html><html lang="${report.language === "zh" ? "zh-CN" : "en"}"><head><meta charset="utf-8">${fonts}` +
    `<style>${css}
html,body{margin:0;background:#fff}
.tr-document{max-width:none;box-shadow:none;border-radius:0;padding:0;font-family:"Manrope","Noto Sans SC",sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.tr-cover{height:255mm}
@page tr{size:A4;margin:14mm 14mm 17mm}
</style></head><body>${body}</body></html>`;
}

/** The footer has no Chinese font, so characters it cannot draw are removed instead of leaving blank gaps. */
export function latinFooter(label: string): string {
  const cleaned = label.replace(/[^\u0000-\u024f\u2010-\u2027]/g, "").replace(/\s{2,}/g, " ").replace(/^[\s·]+|[\s·]+$/g, "").replace(/(?:\s·){2,}/g, " ·").trim();
  return cleaned || "GEO Technical Audit Report";
}

export async function renderPdf(html: string, footerLabel: string): Promise<Buffer> {
  const localChrome = process.env.CHROME_EXECUTABLE_PATH;
  const browser = await puppeteer.launch(localChrome
    ? { executablePath: localChrome, args: ["--no-sandbox"], headless: true }
    : { executablePath: await chromium.executablePath(), args: chromium.args, headless: "shell" as const });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load", timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready);
    const footer = `<div style="width:100%;font-size:8px;color:#617064;padding:0 14mm;display:flex;justify-content:space-between;font-family:sans-serif"><span>${latinFooter(footerLabel).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c] as string)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
    const pdf = await page.pdf({
      preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: footer,
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

