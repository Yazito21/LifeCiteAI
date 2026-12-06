"use client";

import Link from "next/link";
import { ArrowRight, Info, Lightbulb, TriangleAlert } from "lucide-react";
import { usePlatformLanguage } from "@/components/language-provider";
import type { Block, L } from "@/lib/user-guide/types";
import { Inline } from "./inline";
import { FIGURES } from "./figures";

export function useText() {
  const { language } = usePlatformLanguage();
  return (value: L) => value[language];
}

const CALLOUT = {
  note: { icon: Info, label: { en: "Note", zh: "说明" }, cls: "guide-callout-note" },
  tip: { icon: Lightbulb, label: { en: "Tip", zh: "提示" }, cls: "guide-callout-tip" },
  warning: { icon: TriangleAlert, label: { en: "Important", zh: "注意" }, cls: "guide-callout-warning" },
} as const;

export function Blocks({ blocks }: { blocks: Block[] }) {
  const text = useText();
  let figureNo = 0;
  return <>{blocks.map((block, index) => {
    switch (block.t) {
      case "h2":
        return <h2 key={index} id={block.id} className="guide-h2">{text(block.text)}<a href={"#" + block.id} className="guide-anchor" aria-label="Link to this section">#</a></h2>;
      case "h3":
        return <h3 key={index} className="guide-h3">{text(block.text)}</h3>;
      case "p":
        return <p key={index} className="guide-p"><Inline text={text(block.text)} /></p>;
      case "ul":
        return <ul key={index} className="guide-list">{block.items.map((item, i) => <li key={i}><Inline text={text(item)} /></li>)}</ul>;
      case "ol":
        return <ol key={index} className="guide-list guide-list-ordered">{block.items.map((item, i) => <li key={i}><Inline text={text(item)} /></li>)}</ol>;
      case "callout": {
        const spec = CALLOUT[block.kind];
        const Icon = spec.icon;
        return <aside key={index} className={"guide-callout " + spec.cls}>
          <Icon size={18} className="guide-callout-icon" aria-hidden="true" />
          <div><p className="guide-callout-title">{block.title ? text(block.title) : text(spec.label)}</p><p className="guide-callout-body"><Inline text={text(block.text)} /></p></div>
        </aside>;
      }
      case "formula":
        return <figure key={index} className="guide-formula">
          <figcaption>{text(block.name)}</figcaption>
          <pre data-no-translate="true">{block.expr}</pre>
          {block.where && <ul>{block.where.map((item, i) => <li key={i}><Inline text={text(item)} /></li>)}</ul>}
        </figure>;
      case "example":
        return <div key={index} className="guide-example">
          <p className="guide-example-title">{text(block.title)}</p>
          {block.lines.map((line, i) => <p key={i}><Inline text={text(line)} /></p>)}
        </div>;
      case "table":
        return <div key={index} className="guide-table-wrap"><table className="guide-table">
          <thead><tr>{block.head.map((cell, i) => <th key={i}>{text(cell)}</th>)}</tr></thead>
          <tbody>{block.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}><Inline text={text(cell)} /></td>)}</tr>)}</tbody>
        </table></div>;
      case "pipeline":
        return <ol key={index} className="guide-pipeline">{block.steps.map((step, i) => <li key={i}>
          <span className="guide-pipeline-n">{i + 1}</span>
          <div>
            <p className="guide-pipeline-title">{step.href ? <Link href={step.href} className="guide-link">{text(step.title)}</Link> : text(step.title)}</p>
            <p className="guide-pipeline-text"><Inline text={text(step.text)} /></p>
          </div>
        </li>)}</ol>;
      case "cards":
        return <div key={index} className="guide-cards">{block.items.map((item, i) => <Link key={i} href={item.href} className="guide-card">
          <span className="guide-card-title">{text(item.title)}</span>
          <span className="guide-card-text">{text(item.text)}</span>
          <span className="guide-card-go"><ArrowRight size={15} aria-hidden="true" /></span>
        </Link>)}</div>;
      case "terms":
        return <dl key={index} className="guide-terms">{block.items.map((item) => <div key={item.id} id={item.id} className="guide-term">
          <dt>{text(item.term)}</dt>
          <dd><Inline text={text(item.def)} />{item.how && <span className="guide-term-how"><strong>{text({ en: "How it is obtained: ", zh: "获取方式：" })}</strong><Inline text={text(item.how)} /></span>}</dd>
        </div>)}</dl>;
      case "figure": {
        const Figure = FIGURES[block.id];
        figureNo += 1;
        return <figure key={index} className="guide-figure">
          <div className="guide-figure-body"><Figure /></div>
          <figcaption><strong>{text({ en: "Figure ", zh: "图 " })}{figureNo}.</strong> {text(block.caption)}</figcaption>
        </figure>;
      }
      case "faq":
        return <div key={index} className="guide-faq">{block.items.map((item, i) => <details key={i}>
          <summary>{text(item.q)}</summary>
          <p><Inline text={text(item.a)} /></p>
        </details>)}</div>;
    }
  })}</>;
}
