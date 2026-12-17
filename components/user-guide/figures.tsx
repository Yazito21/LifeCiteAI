"use client";

// Illustrations for the user guide. Every label is a bilingual pair chosen with t(en, zh), and every
// colour comes from the platform's CSS variables (see the .guide-figure rules in globals.css), so the
// figures follow the language toggle and the light/dark theme without any extra work.

import type { ReactNode } from "react";
import { usePlatformLanguage } from "@/components/language-provider";
import type { FigureId } from "@/lib/user-guide/types";

type T = (en: string, zh: string) => string;

function useT(): T {
  const { language } = usePlatformLanguage();
  return (en, zh) => (language === "zh" ? zh : en);
}

function Svg({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    <svg viewBox={`-4 -4 ${w + 8} ${h + 8}`} aria-hidden="true" focusable="false">
      <defs>
        <marker id="fg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L10 5L0 10z" className="fg-arrow-head" />
        </marker>
      </defs>
      {children}
    </svg>
  );
}

/* 1. The four-stage pipeline --------------------------------------------------------------- */
function PipelineFigure() {
  const t = useT();
  const stages = [
    { title: t("Collect", "收集"), lines: [t("Every prompt is sent to", "每条提示词发送给"), t("each chosen AI engine", "所选的 AI 引擎")], out: t("Stored Responses", "已保存的回答") },
    { title: t("Process", "处理"), lines: [t("Mentions and cited pages", "提取公司提及"), t("are extracted", "与被引用网页")], out: t("Evidence", "每条回答的证据") },
    { title: t("Analyse", "分析"), lines: [t("Scores, ranks and shares", "计算得分、排名"), t("are calculated", "与份额")], out: t("Daily Metrics", "每日指标") },
    { title: t("Act", "行动"), lines: [t("Trends are read, compared", "解读趋势、对比"), t("and turned into action", "并转化为行动")], out: t("Decisions", "决策") },
  ];
  return (
    <Svg w={960} h={210}>
      {stages.map((s, i) => {
        const x = 10 + i * 250;
        return (
          <g key={i}>
            <rect x={x} y={10} width={200} height={190} rx={14} className="box" />
            <circle cx={x + 100} cy={46} r={17} className="acc" />
            <text x={x + 100} y={52} className="c b acc-t">{i + 1}</text>
            <text x={x + 100} y={92} className="c b" style={{ fontSize: 18 }}>{s.title}</text>
            <text x={x + 100} y={118} className="c m s">{s.lines[0]}</text>
            <text x={x + 100} y={136} className="c m s">{s.lines[1]}</text>
            <rect x={x + 20} y={154} width={160} height={30} rx={15} className="soft" />
            <text x={x + 100} y={174} className="c s b">{s.out}</text>
            {i < 3 && <path d={`M${x + 204} 105 H${x + 246}`} className="arr" />}
          </g>
        );
      })}
    </Svg>
  );
}

/* 2. What happens to one prompt during a run ----------------------------------------------- */
function RunFlowFigure() {
  const t = useT();
  const inputs = [t("Prompt", "提示词"), t("AI engine", "AI 引擎"), t("Tracking location", "追踪地区")];
  return (
    <Svg w={960} h={290}>
      {inputs.map((label, i) => (
        <g key={i}>
          <rect x={0} y={10 + i * 62} width={190} height={46} rx={10} className="box" />
          <text x={95} y={38 + i * 62} className="c b">{label}</text>
          <path d={`M190 ${33 + i * 62} C 215 ${33 + i * 62}, 215 100, 238 100`} className="arr" />
        </g>
      ))}
      <rect x={240} y={55} width={190} height={90} rx={12} className="soft" />
      <text x={335} y={92} className="c b">{t("One request", "每条提示词")}</text>
      <text x={335} y={112} className="c b">{t("per prompt", "发出一次请求")}</text>
      <text x={335} y={132} className="c m s">{t("up to 5 at the same time", "最多同时进行 5 个")}</text>
      <path d="M430 100 H478" className="arr" />
      <polygon points="480,100 555,50 630,100 555,150" className="box" />
      <text x={555} y={105} className="c b">{t("Valid reply?", "有效回复？")}</text>
      <path d="M630 100 H700" className="arr" />
      <text x={665} y={88} className="c m s">{t("yes", "是")}</text>
      <rect x={702} y={58} width={258} height={84} rx={12} className="acc" />
      <text x={831} y={92} className="c b acc-t">{t("Saved as a valid response", "保存为有效回答")}</text>
      <text x={831} y={114} className="c s acc-t">{t("counted in every score", "计入所有得分")}</text>
      <path d="M555 150 V196" className="arr" />
      <text x={572} y={178} className="m s">{t("no", "否")}</text>
      <rect x={400} y={198} width={310} height={74} rx={12} className="box" />
      <text x={555} y={226} className="c b">{t("Retry up to 4 times", "最多重试 4 次")}</text>
      <text x={555} y={248} className="c m s">{t("then mark as failed: excluded from scores", "仍失败则标记为失败：不计入得分")}</text>
      <path d="M400 235 H335 V147" className="arr" />
    </Svg>
  );
}

/* 3. Retry schedule ------------------------------------------------------------------------ */
function RetryFigure() {
  const t = useT();
  const xs = [90, 270, 450, 630, 810];
  const waits = [t("≈ 2 s", "约 2 秒"), t("≈ 4 s", "约 4 秒"), t("≈ 6 s", "约 6 秒"), t("≈ 8 s", "约 8 秒")];
  return (
    <Svg w={960} h={215}>
      {xs.map((x, i) => (
        <g key={i}>
          <circle cx={x} cy={70} r={26} className="acc" />
          <text x={x} y={77} className="c b acc-t" style={{ fontSize: 20 }}>{i + 1}</text>
          <text x={x} y={122} className="c m s">{t(`Attempt ${i + 1}`, `第 ${i + 1} 次尝试`)}</text>
          {i < 4 && (
            <g>
              <path d={`M${x + 32} 70 H${xs[i + 1] - 32}`} className="arr" />
              <text x={(x + xs[i + 1]) / 2} y={54} className="c b s">{t("wait ", "等待")}{waits[i]}</text>
            </g>
          )}
        </g>
      ))}
      <rect x={40} y={152} width={880} height={34} rx={17} className="soft" />
      <text x={480} y={174} className="c s">{t("After about 90 seconds a single run starts no new retries", "单次运行持续约 90 秒后，不再发起新的重试")}</text>
    </Svg>
  );
}

/* 4. Mention detection in a sample answer (plain HTML) -------------------------------------- */
function MentionFigure() {
  const t = useT();
  return (
    <div>
      <p className="fg-mention-label">{t("Answer Text", "回答文本")}</p>
      <p className="fg-mention-text">
        <mark className="fg-hit">Lifewood</mark>
        {t(" is a data services company ", " 是一家数据服务公司 ")}
        <span className="fg-blank">([lifewood.com](https://lifewood.com/about))</span>
        {t(". Many buyers also compare ", "。许多买家也会把 ")}
        <mark className="fg-hit">Lifewood</mark>
        {t(" with ", " 与 ")}
        <mark className="fg-hit fg-hit-alt">Acme</mark>
        {t(".", " 作比较。")}
      </p>
      <div className="fg-legend">
        <span><i className="fg-swatch" />{t("Company mention (counted)", "公司提及（计入）")}</span>
        <span><i className="fg-swatch fg-swatch-alt" />{t("Competitor mention (counted)", "竞争对手提及（计入）")}</span>
        <span><i className="fg-swatch fg-swatch-blank" />{t("Bracketed link (blanked, ignored)", "括号中的链接（被抹去，忽略）")}</span>
      </div>
      <div className="guide-table-wrap">
        <table className="guide-table">
          <thead><tr><th>{t("Company", "公司")}</th><th>{t("Presence", "出现")}</th><th>{t("Mention Count", "提及次数")}</th></tr></thead>
          <tbody>
            <tr><td>Lifewood</td><td>1</td><td>2</td></tr>
            <tr><td>Acme</td><td>1</td><td>1</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* 5. Visibility score as a share of responses ---------------------------------------------- */
function VisibilityDotsFigure() {
  const t = useT();
  return (
    <Svg w={960} h={205}>
      {Array.from({ length: 20 }, (_, i) => {
        const cx = 34 + (i % 10) * 50;
        const cy = 44 + Math.floor(i / 10) * 56;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={20} className={i < 7 ? "acc" : "hollow"} />
            {i === 2 && <text x={cx} y={cy + 5} className="c b acc-t s">×3</text>}
          </g>
        );
      })}
      <circle cx={34} cy={158} r={8} className="acc" />
      <text x={50} y={163} className="s">{t("Mentions the company", "提及公司")}</text>
      <circle cx={250} cy={158} r={8} className="hollow" />
      <text x={266} y={163} className="s">{t("Does not mention it", "未提及公司")}</text>
      <text x={34} y={190} className="m s">{t("×3 = named three times in one response, still counted once", "×3 = 同一条回答中提到三次，仍只算一次")}</text>
      <rect x={580} y={14} width={360} height={170} rx={14} className="soft" />
      <text x={760} y={58} className="c b" style={{ fontSize: 17 }}>7 ÷ 20 × 100</text>
      <text x={760} y={124} className="c xl">35.0%</text>
      <text x={760} y={152} className="c m s">{t("visibility score (7 of 20 valid responses)", "可见度得分（20 条有效回答中的 7 条）")}</text>
    </Svg>
  );
}

/* 6. Pooled versus averaged ----------------------------------------------------------------- */
function PooledFigure() {
  const t = useT();
  const x0 = 230;
  const k = 6.6;
  const rows = [
    { y: 52, name: t("Category A", "类别 A"), sub: t("5 of 10 responses", "10 条回答中的 5 条"), v: 50, cls: "grey" },
    { y: 102, name: t("Category B", "类别 B"), sub: t("6 of 30 responses", "30 条回答中的 6 条"), v: 20, cls: "grey" },
    { y: 160, name: t("Overall (pooled)", "总体（汇总）"), sub: t("11 of 40 responses", "40 条回答中的 11 条"), v: 27.5, cls: "acc" },
  ];
  return (
    <Svg w={960} h={250}>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={x0 + v * k} x2={x0 + v * k} y1={34} y2={208} className="grid" />
          <text x={x0 + v * k} y={228} className="c m s">{v}%</text>
        </g>
      ))}
      {rows.map((r) => (
        <g key={r.y}>
          <text x={0} y={r.y + 14} className="b">{r.name}</text>
          <text x={0} y={r.y + 32} className="m s">{r.sub}</text>
          <rect x={x0} y={r.y} width={r.v * k} height={32} rx={6} className={r.cls} />
          {r.cls === "acc"
            ? <text x={x0 + r.v * k - 10} y={r.y + 21} className="e b acc-t">{r.v.toFixed(1)}%</text>
            : <text x={x0 + r.v * k + 10} y={r.y + 21} className="b">{r.v.toFixed(1)}%</text>}
        </g>
      ))}
      <line x1={x0 + 35 * k} x2={x0 + 35 * k} y1={34} y2={208} className="dash" />
      <text x={x0 + 35 * k} y={22} className="c s danger">{t("A plain average of A and B would give 35.0%", "对 A 和 B 简单取平均会得到 35.0%")}</text>
    </Svg>
  );
}

/* 7. Rank with tie-breaks -------------------------------------------------------------------------- */
function RankFigure() {
  const t = useT();
  const x0 = 240;
  const k = 26;
  const rows = [
    { name: t("Competitor A", "竞争对手 A"), n: 9, rank: 1, me: false, cites: 4 },
    { name: t("Competitor B", "竞争对手 B"), n: 7, rank: 2, me: false, cites: 5 },
    { name: t("Company", "公司"), n: 7, rank: 3, me: true, cites: 2 },
    { name: t("Competitor C", "竞争对手 C"), n: 3, rank: 4, me: false, cites: 1 },
  ];
  return (
    <Svg w={960} h={300}>
      <text x={x0} y={22} className="m s">{t("Responses naming the company (out of 20 valid)", "提及该公司的回答数（共 20 条有效回答）")}</text>
      <text x={900} y={22} className="c m s">{t("Rank", "排名")}</text>
      {rows.map((r, i) => {
        const y = 40 + i * 54;
        return (
          <g key={i}>
            {r.me && <rect x={-6} y={y - 6} width={972} height={46} rx={10} className="soft" />}
            <text x={8} y={y + 22} className="b">{r.name}</text>
            <rect x={x0} y={y} width={r.n * k} height={34} rx={6} className={r.me ? "acc" : "grey"} />
            <text x={x0 + r.n * k + 12} y={y + 22} className="b">{r.n} · {(r.n / 20 * 100).toFixed(1)}% · {r.cites} {t("citations", "次引用")}</text>
            <circle cx={900} cy={y + 17} r={18} className={r.me ? "acc" : "box"} />
            <text x={900} y={y + 23} className={"c b" + (r.me ? " acc-t" : "")}>{r.rank}</text>
          </g>
        );
      })}
      <text x={8} y={266} className="s">{t("Company and B score the same, so citations decide: B has more, so the company is rank 3, displayed as 3/4.", "公司与 B 得分相同，因此由引用次数决定：B 更多，所以公司排第 3 名，显示为 3/4。")}</text>
      <text x={8} y={286} className="m s">{t("If citations were also equal, company names in A to Z order would decide. No two companies share a rank.", "如果引用次数也相同，则按公司名称 A 到 Z 排序。不会有两家公司共享同一名次。")}</text>
    </Svg>
  );
}

/* 8. Share of voice -------------------------------------------------------------------------- */
function ShareOfVoiceFigure() {
  const t = useT();
  const segs = [
    { name: t("Company", "公司"), n: 14, me: true },
    { name: t("Competitor A", "竞争对手 A"), n: 30, me: false },
    { name: t("Competitor B", "竞争对手 B"), n: 24, me: false },
    { name: t("Competitor C", "竞争对手 C"), n: 12, me: false },
  ];
  let x = 40;
  return (
    <Svg w={960} h={205}>
      <text x={40} y={28} className="m s">{t("Every mention in the scope, by company", "范围内的全部提及，按公司划分")}</text>
      {segs.map((s, i) => {
        const w = (s.n / 80) * 880;
        const x1 = x;
        x += w;
        return (
          <g key={i}>
            <rect x={x1} y={44} width={w} height={58} className={s.me ? "acc" : "grey"} />
            <text x={x1 + w / 2} y={68} className={"c b s" + (s.me ? " acc-t" : "")}>{s.name}</text>
            <text x={x1 + w / 2} y={90} className={"c b" + (s.me ? " acc-t" : "")}>{(s.n / 80 * 100).toFixed(1)}%</text>
            <text x={x1 + w / 2} y={124} className="c m s">{s.n} {t("mentions", "次提及")}</text>
          </g>
        );
      })}
      <path d="M40 142 V152 H920 V142" className="ln" />
      <text x={480} y={178} className="c b">{t("Total: 14 + 30 + 24 + 12 = 80 mentions (100%)", "合计：14 + 30 + 24 + 12 = 80 次提及（100%）")}</text>
    </Svg>
  );
}

/* 9. Average position ------------------------------------------------------------------------ */
function PositionFigure() {
  const t = useT();
  const company = t("Company", "公司");
  const a = t("Competitor A", "竞争对手 A");
  const b = t("Competitor B", "竞争对手 B");
  const rows = [
    { label: t("Response 1", "回答 1"), order: [company, a, b], pos: 1 },
    { label: t("Response 2", "回答 2"), order: [a, b, company], pos: 3 },
    { label: t("Response 3", "回答 3"), order: [b, company], pos: 2 },
  ];
  return (
    <Svg w={960} h={255}>
      <text x={160} y={22} className="m s">{t("Order in which companies are first named", "公司被首次提到的先后顺序")}</text>
      <text x={740} y={22} className="c m s">{t("Company's position", "公司的位置")}</text>
      {rows.map((r, i) => {
        const y = 40 + i * 58;
        return (
          <g key={i}>
            <text x={0} y={y + 23} className="b">{r.label}</text>
            {r.order.map((name, j) => {
              const isCompany = name === company;
              return (
                <g key={j}>
                  <rect x={160 + j * 150} y={y} width={136} height={36} rx={8} className={isCompany ? "acc" : "box"} />
                  <text x={160 + j * 150 + 68} y={y + 23} className={"c b s" + (isCompany ? " acc-t" : "")}>{j + 1}. {name}</text>
                </g>
              );
            })}
            <circle cx={740} cy={y + 18} r={19} className="acc" />
            <text x={740} y={y + 25} className="c b acc-t" style={{ fontSize: 18 }}>{r.pos}</text>
          </g>
        );
      })}
      <path d="M0 216 H960" className="grid" />
      <text x={160} y={240} className="b">{t("Average position = (1 + 3 + 2) ÷ 3 = 2.00", "平均位置 = (1 + 3 + 2) ÷ 3 = 2.00")}</text>
    </Svg>
  );
}

/* 10. Citation counting ---------------------------------------------------------------------- */
function CitationsFigure() {
  const t = useT();
  const tiles = [
    { y: 10, label: t("Occurrences", "引用次数"), sub: t("a + b (response 1) + a (response 2)", "a + b（回答 1）+ a（回答 2）"), n: 3 },
    { y: 82, label: t("Unique Pages", "唯一页面数"), sub: "example.com/a, example.com/b", n: 2 },
    { y: 154, label: t("Unique Domains", "唯一域名数"), sub: "example.com", n: 1 },
  ];
  return (
    <Svg w={960} h={230}>
      <rect x={0} y={10} width={560} height={100} rx={12} className="box" />
      <text x={16} y={34} className="b">{t("Response 1", "回答 1")}</text>
      <rect x={16} y={52} width={160} height={36} rx={8} className="soft" />
      <text x={96} y={75} className="c b s">example.com/a</text>
      <text x={190} y={75} className="m s">{t("named twice → counted once", "出现两次 → 只计一次")}</text>
      <rect x={404} y={52} width={146} height={36} rx={8} className="soft" />
      <text x={477} y={75} className="c b s">example.com/b</text>
      <rect x={0} y={122} width={560} height={100} rx={12} className="box" />
      <text x={16} y={146} className="b">{t("Response 2", "回答 2")}</text>
      <rect x={16} y={164} width={160} height={36} rx={8} className="soft" />
      <text x={96} y={187} className="c b s">example.com/a</text>
      <path d="M568 116 H612" className="arr" />
      {tiles.map((tile) => (
        <g key={tile.y}>
          <rect x={620} y={tile.y} width={340} height={64} rx={12} className="soft" />
          <text x={638} y={tile.y + 28} className="b">{tile.label}</text>
          <text x={638} y={tile.y + 48} className="m s">{tile.sub}</text>
          <text x={940} y={tile.y + 44} className="e xl">{tile.n}</text>
        </g>
      ))}
    </Svg>
  );
}

/* 11. Leaderboard means ---------------------------------------------------------------------- */
function LeaderboardFigure() {
  const t = useT();
  const xs = [150, 315, 480];
  const y = (v: number) => 205 - v * 3;
  const company = [30, 40, 35];
  const rival = [40, 50];
  return (
    <Svg w={960} h={255}>
      {[0, 20, 40, 60].map((v) => (
        <g key={v}>
          <line x1={70} x2={560} y1={y(v)} y2={y(v)} className="grid" />
          <text x={58} y={y(v) + 4} className="e m s">{v}</text>
        </g>
      ))}
      <polyline points={company.map((v, i) => `${xs[i]},${y(v)}`).join(" ")} className="line-acc" />
      <polyline points={rival.map((v, i) => `${xs[i]},${y(v)}`).join(" ")} className="line-sun" />
      {company.map((v, i) => <circle key={"c" + i} cx={xs[i]} cy={y(v)} r={7} className="acc" />)}
      {rival.map((v, i) => <circle key={"r" + i} cx={xs[i]} cy={y(v)} r={7} className="sun" />)}
      <circle cx={xs[2]} cy={y(0)} r={7} className="hollow" />
      <text x={xs[2]} y={y(0) - 14} className="c m s">{t("no valid data", "无有效数据")}</text>
      {xs.map((x, i) => <text key={i} x={x} y={228} className="c m s">{t(`Day ${i + 1}`, `第 ${i + 1} 天`)}</text>)}
      <circle cx={90} cy={12} r={6} className="acc" />
      <text x={102} y={16} className="s">{t("Company", "公司")}</text>
      <circle cx={210} cy={12} r={6} className="sun" />
      <text x={222} y={16} className="s">{t("Competitor", "竞争对手")}</text>
      <rect x={620} y={16} width={340} height={214} rx={14} className="soft" />
      <text x={640} y={48} className="b">{t("Company Mean", "公司平均值")}</text>
      <text x={640} y={70} className="m s">(30 + 40 + 35) ÷ 3 = 35.0</text>
      <text x={640} y={110} className="b">{t("Competitor Mean", "竞争对手平均值")}</text>
      <text x={640} y={132} className="m s">(40 + 50) ÷ 2 = 45.0</text>
      <text x={640} y={150} className="m s">{t("the day with no data is skipped", "无数据的那一天被跳过")}</text>
      <text x={640} y={198} className="b">{t("45.0 > 35.0: the competitor ranks higher", "45.0 > 35.0：竞争对手排名更高")}</text>
    </Svg>
  );
}

/* 12. GEO weights ---------------------------------------------------------------------------- */
function GeoWeightsFigure() {
  const t = useT();
  const cats = [
    { w: 25, lines: [t("AI Citability", "AI 可引用性")] },
    { w: 20, lines: [t("Company Authority", "公司权威性")] },
    { w: 20, lines: [t("Content E-E-A-T", "内容 E-E-A-T")] },
    { w: 15, lines: [t("Technical GEO", "技术 GEO")] },
    { w: 10, lines: [t("Structured", "结构化"), t("Data", "数据")] },
    { w: 10, lines: [t("Platform", "平台"), t("Visibility", "可见度")] },
  ];
  let x = 40;
  return (
    <Svg w={960} h={215}>
      <text x={40} y={22} className="m s">{t("Weight of each category in the GEO score (total 100)", "各类别在 GEO 得分中的权重（合计 100）")}</text>
      {cats.map((c, i) => {
        const w = c.w * 8.8;
        const x1 = x;
        x += w;
        const solid = i % 2 === 0;
        return (
          <g key={i}>
            <rect x={x1} y={36} width={w} height={54} className={solid ? "acc" : "soft"} stroke="var(--card)" strokeWidth={3} />
            <text x={x1 + w / 2} y={70} className={"c xl" + (solid ? " acc-t" : "")} style={{ fontSize: 22 }}>{c.w}</text>
            {c.lines.map((line, j) => <text key={j} x={x1 + w / 2} y={112 + j * 17} className="c s">{line}</text>)}
          </g>
        );
      })}
      <text x={480} y={170} className="c b">GEO = Σ ({t("category score × weight", "类别得分 × 权重")}) ÷ Σ {t("weight of the categories measured", "已测量类别的权重")}</text>
      <text x={480} y={194} className="c m s">{t("A category that could not be measured has its weight redistributed, not counted as zero.", "无法测量的类别，其权重会重新分配，而不是按零分计算。")}</text>
    </Svg>
  );
}

/* 13. Workspace map -------------------------------------------------------------------------- */
function WorkspaceMapFigure() {
  const t = useT();
  const groups = [
    { title: t("Read Results", "查看结果"), tabs: [
      [t("Dashboard", "仪表板"), t("Latest scores, run tracking", "最新得分、运行追踪")],
      [t("Analytics", "分析"), t("Trends and engine comparison", "趋势与引擎对比")],
      [t("Citations", "引用"), t("Pages the engines cite", "引擎引用的页面")],
      [t("Leaderboards", "排行榜"), t("You versus competitors", "公司与竞争对手对比")],
      [t("Responses", "回答"), t("The answers themselves", "引擎给出的回答")],
    ] },
    { title: t("Manage Inputs", "管理输入"), tabs: [
      [t("Competitors", "竞争对手"), t("Companies you compare with", "用于比较的公司")],
      [t("Prompts", "提示词"), t("Questions put to the engines", "向引擎提出的问题")],
      [t("Settings", "设置"), t("Company, sites, engines", "公司、网站、引擎")],
    ] },
    { title: t("Produce Outputs", "产出成果"), tabs: [
      [t("Samples", "样本"), t("Test runs, nothing stored", "测试运行，不保存")],
      [t("Reports", "报告"), t("Downloads, notes, reports", "下载、备注、报告")],
    ] },
  ];
  return (
    <Svg w={960} h={350}>
      {groups.map((g, gi) => {
        const x = gi * 330;
        return (
          <g key={gi}>
            <rect x={x} y={0} width={300} height={316} rx={14} className="box" />
            <rect x={x} y={0} width={300} height={42} rx={14} className="acc" />
            <rect x={x} y={20} width={300} height={22} className="acc" />
            <text x={x + 150} y={27} className="c b acc-t" style={{ fontSize: 16 }}>{g.title}</text>
            {g.tabs.map(([name, desc], i) => (
              <g key={i}>
                <rect x={x + 18} y={58 + i * 52} width={264} height={44} rx={10} className="soft" />
                <text x={x + 32} y={77 + i * 52} className="b">{name}</text>
                <text x={x + 32} y={94 + i * 52} className="m s">{desc}</text>
              </g>
            ))}
          </g>
        );
      })}
      <text x={480} y={340} className="c m s">{t("Users who may manage accounts also see an Accounts tab.", "有权管理账户的用户还会看到“账户”标签页。")}</text>
    </Svg>
  );
}

/* 14. Search versus answer ------------------------------------------------------------------- */
function SearchVsAnswerFigure() {
  const t = useT();
  return (
    <Svg w={960} h={330}>
      {/* left: traditional search */}
      <rect x={10} y={10} width={450} height={310} rx={14} className="box" />
      <text x={235} y={42} className="c b" style={{ fontSize: 17 }}>{t("Traditional Search", "传统搜索")}</text>
      <rect x={40} y={58} width={390} height={30} rx={15} className="soft" />
      <text x={235} y={78} className="c s">{t("“best project management software”", "“最好的项目管理软件”")}</text>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={40} y={102 + i * 31} width={390} height={25} rx={6} className="box" />
          <text x={52} y={119 + i * 31} className="s b">{i + 1}</text>
          <rect x={72} y={110 + i * 31} width={150 + ((i * 37) % 90)} height={8} rx={4} className="grey" />
        </g>
      ))}
      <text x={235} y={278} className="c s b">{t("A ranked list of links", "一份按排名排列的链接列表")}</text>
      <text x={235} y={298} className="c m s">{t("The reader chooses a page and clicks", "读者自行挑选网页并点击")}</text>

      {/* right: answer engine */}
      <rect x={500} y={10} width={450} height={310} rx={14} className="box" />
      <text x={725} y={42} className="c b" style={{ fontSize: 17 }}>{t("AI Answer Engine", "AI 回答引擎")}</text>
      <rect x={530} y={58} width={390} height={30} rx={15} className="soft" />
      <text x={725} y={78} className="c s">{t("“best project management software”", "“最好的项目管理软件”")}</text>
      <rect x={530} y={102} width={390} height={116} rx={10} className="box" />
      <rect x={546} y={116} width={300} height={7} rx={3.5} className="grey" />
      <rect x={546} y={132} width={250} height={7} rx={3.5} className="grey" />
      <rect x={546} y={152} width={108} height={24} rx={12} className="acc" />
      <text x={600} y={168} className="c s b acc-t">{t("Your company", "您的公司")}</text>
      <rect x={664} y={156} width={174} height={7} rx={3.5} className="grey" />
      <rect x={546} y={186} width={330} height={7} rx={3.5} className="grey" />
      <rect x={546} y={200} width={200} height={7} rx={3.5} className="grey" />
      <text x={546} y={240} className="s m">{t("Sources", "来源")}</text>
      {[t("Website", "官网"), t("Directory", "目录平台"), t("News", "新闻")].map((label, i) => (
        <g key={i}>
          <rect x={604 + i * 92} y={226} width={82} height={20} rx={10} className="soft" />
          <text x={645 + i * 92} y={240} className="c s">{label}</text>
        </g>
      ))}
      <text x={725} y={278} className="c s b">{t("One written answer that names a few companies", "一段直接点名少数公司的文字回答")}</text>
      <text x={725} y={298} className="c m s">{t("The reader often stops reading here", "读者往往读到这里就不再继续")}</text>
    </Svg>
  );
}

/* 15. The four levels of AI visibility ------------------------------------------------------- */
function VisibilityLadderFigure() {
  const t = useT();
  const steps = [
    { name: t("Found", "被发现"), line: [t("The engine can reach", "引擎能够抓取"), t("and read your pages", "并读取您的网页")], gauge: t("Precondition", "前提条件"), tool: t("Website Audit", "网站审计") },
    { name: t("Understood", "被理解"), line: [t("The engine describes", "引擎对公司的描述"), t("the company correctly", "准确无误")], gauge: t("Precondition", "前提条件"), tool: t("Read the responses", "阅读回答原文") },
    { name: t("Mentioned", "被提及"), line: [t("The company is named", "公司在回答文本中"), t("in the answer text", "被点名")], gauge: t("Measured", "可衡量"), tool: t("Visibility score · Share of voice · Position", "可见度得分 · 声量份额 · 位置") },
    { name: t("Cited", "被引用"), line: [t("Your pages are listed", "您的网页被列为"), t("as a source", "答案来源")], gauge: t("Measured", "可衡量"), tool: t("Citations", "引用") },
  ];
  return (
    <Svg w={960} h={360}>
      {steps.map((st, i) => {
        const x = 20 + i * 235;
        const h = 90 + i * 40;
        const top = 230 - h + 40;
        const measured = i >= 2;
        return (
          <g key={i}>
            <rect x={x} y={top} width={215} height={h} rx={12} className={measured ? "acc" : "soft"} />
            <text x={x + 107} y={top + 32} className={"c b" + (measured ? " acc-t" : "")} style={{ fontSize: 19 }}>{i + 1}. {st.name}</text>
            <text x={x + 107} y={top + 56} className={"c s" + (measured ? " acc-t" : " m")}>{st.line[0]}</text>
            <text x={x + 107} y={top + 73} className={"c s" + (measured ? " acc-t" : " m")}>{st.line[1]}</text>
            <rect x={x} y={285} width={215} height={62} rx={10} className="box" />
            <text x={x + 107} y={306} className="c s b">{st.gauge}</text>
            <text x={x + 107} y={326} className="c m s">{st.tool.split(" · ")[0]}</text>
            {st.tool.includes(" · ") && <text x={x + 107} y={341} className="c m s">{st.tool.split(" · ").slice(1).join(" · ")}</text>}
          </g>
        );
      })}
      <path d="M40 22 H920" className="arr" />
      <text x={480} y={14} className="c m s">{t("Each level depends on the one before it", "每一层都依赖于前一层")}</text>
    </Svg>
  );
}

/* 16. How an answer engine builds an answer -------------------------------------------------- */
function AnswerAnatomyFigure() {
  const t = useT();
  return (
    <Svg w={960} h={300}>
      <rect x={10} y={100} width={170} height={100} rx={12} className="soft" />
      <text x={95} y={138} className="c b">{t("The question", "问题")}</text>
      <text x={95} y={160} className="c m s">{t("A prompt typed by", "由真实用户")}</text>
      <text x={95} y={177} className="c m s">{t("a real customer", "输入的提示词")}</text>
      <path d="M184 150 H250" className="arr" />

      <rect x={254} y={14} width={300} height={272} rx={14} className="box" />
      <text x={404} y={42} className="c b" style={{ fontSize: 16 }}>{t("The Answer Engine", "回答引擎")}</text>
      <rect x={276} y={58} width={256} height={92} rx={10} className="soft" />
      <text x={404} y={86} className="c b s">{t("Learned Knowledge", "已学到的知识")}</text>
      <text x={404} y={106} className="c m s">{t("Patterns absorbed while the", "语言模型在训练期间")}</text>
      <text x={404} y={122} className="c m s">{t("language model was trained", "所吸收的规律")}</text>
      <rect x={276} y={162} width={256} height={92} rx={10} className="soft" />
      <text x={404} y={190} className="c b s">{t("Live Web Search", "实时网络搜索")}</text>
      <text x={404} y={210} className="c m s">{t("Pages found and read at the", "提问当下查找并读取的")}</text>
      <text x={404} y={226} className="c m s">{t("moment the question is asked", "网页")}</text>
      <text x={404} y={274} className="c m s">{t("Combined into one written answer", "合并为一段文字回答")}</text>
      <path d="M558 150 H624" className="arr" />

      <rect x={628} y={14} width={322} height={272} rx={14} className="box" />
      <text x={789} y={42} className="c b" style={{ fontSize: 16 }}>{t("What the Reader Sees", "读者看到的内容")}</text>
      <rect x={648} y={58} width={282} height={116} rx={10} className="soft" />
      <rect x={664} y={74} width={230} height={7} rx={3.5} className="grey" />
      <rect x={664} y={92} width={92} height={22} rx={11} className="acc" />
      <text x={710} y={107} className="c s b acc-t">{t("Mention", "提及")}</text>
      <rect x={766} y={96} width={128} height={7} rx={3.5} className="grey" />
      <rect x={664} y={126} width={250} height={7} rx={3.5} className="grey" />
      <rect x={664} y={142} width={180} height={7} rx={3.5} className="grey" />
      <rect x={648} y={190} width={282} height={84} rx={10} className="soft" />
      <text x={789} y={214} className="c b s">{t("Citations", "引用")}</text>
      {[t("Page A", "网页 A"), t("Page B", "网页 B"), t("Page C", "网页 C")].map((label, i) => (
        <g key={i}>
          <rect x={664 + i * 90} y={228} width={80} height={22} rx={11} className="box" />
          <text x={704 + i * 90} y={243} className="c s">{label}</text>
        </g>
      ))}
      <text x={789} y={266} className="c m s">{t("Pages the answer relied on", "答案所依据的网页")}</text>
    </Svg>
  );
}

/* 17. SEO, AEO and GEO ----------------------------------------------------------------------- */
function SeoAeoGeoFigure() {
  const t = useT();
  return (
    <Svg w={960} h={400}>
      <circle cx={430} cy={150} r={118} className="grey" style={{ fillOpacity: 0.55 }} />
      <circle cx={550} cy={150} r={118} className="acc" style={{ fillOpacity: 0.35 }} />
      <circle cx={490} cy={255} r={118} className="sun" style={{ fillOpacity: 0.45 }} />
      <text x={385} y={128} className="c b" style={{ fontSize: 22 }}>SEO</text>
      <text x={595} y={128} className="c b" style={{ fontSize: 22 }}>AEO</text>
      <text x={490} y={335} className="c b" style={{ fontSize: 22 }}>GEO</text>
      <text x={490} y={160} className="c b s">{t("Clear, credible,", "清晰、可信、")}</text>
      <text x={490} y={176} className="c b s">{t("well-structured", "结构良好的")}</text>
      <text x={490} y={192} className="c b s">{t("content", "内容")}</text>

      <text x={30} y={86} className="b" style={{ fontSize: 16 }}>{t("Search Engine Optimisation", "搜索引擎优化")}</text>
      <text x={30} y={110} className="m s">{t("Goal: rank high in the list of links.", "目标：在链接列表中排名靠前。")}</text>
      <text x={30} y={128} className="m s">{t("Measured by rankings and clicks.", "以排名和点击量衡量。")}</text>

      <text x={690} y={86} className="b" style={{ fontSize: 16 }}>{t("Answer Engine Optimisation", "答案引擎优化")}</text>
      <text x={690} y={110} className="m s">{t("Goal: be the information an engine", "目标：成为引擎在用户提问时")}</text>
      <text x={690} y={128} className="m s">{t("picks when a person asks a question.", "所选取的信息。")}</text>

      <text x={690} y={300} className="b" style={{ fontSize: 16 }}>{t("Generative Engine Optimisation", "生成式引擎优化")}</text>
      <text x={690} y={324} className="m s">{t("Goal: improve the content, evidence and", "目标：优化内容、证据和信号，")}</text>
      <text x={690} y={342} className="m s">{t("signals that help AI understand and cite you.", "帮助 AI 理解并引用您。")}</text>
    </Svg>
  );
}

/* 18. The framework: one setup stage and five pillars ---------------------------------------- */
function FivePillarsFigure() {
  const t = useT();
  const pillars = [
    { n: 1, name: t("Website", "网站"), goal: [t("Easy to crawl,", "易于抓取、"), t("understand and cite", "理解和引用")], tool: t("Technical Audit", "技术审计") },
    { n: 2, name: t("Knowledge", "知识"), goal: [t("Fill gaps with", "用有价值的资源"), t("useful resources", "填补知识空白")], tool: t("Prompts · Citations", "提示词 · 引用") },
    { n: 3, name: t("Branding", "品牌"), goal: [t("Strengthen authority", "在全网强化"), t("across the web", "品牌权威")], tool: t("Competitors · Citations", "竞争对手 · 引用") },
    { n: 4, name: t("Community", "社群"), goal: [t("Join relevant", "参与相关的"), t("conversations", "行业对话")], tool: t("Done outside the platform", "在平台之外进行") },
    { n: 5, name: t("Monitoring", "监测"), goal: [t("Measure visibility,", "衡量可见度，"), t("guide next actions", "指导下一步行动")], tool: t("Dashboard · Reports", "仪表板 · 报告") },
  ];
  return (
    <Svg w={960} h={380}>
      <rect x={10} y={8} width={940} height={74} rx={12} className="acc" />
      <text x={480} y={36} className="c b acc-t" style={{ fontSize: 16 }}>{t("Stage 0 · Setup: build a reliable starting point", "阶段 0 · 准备：建立可靠的起点")}</text>
      <text x={480} y={60} className="c s acc-t">{t("Verified brand profile · service categories · tracking prompts · competitor list · baseline measurement", "已核实的品牌档案 · 服务类别 · 追踪提示词 · 竞争对手清单 · 基线衡量")}</text>
      {pillars.map((p, i) => {
        const x = 10 + i * 190;
        return (
          <g key={i}>
            <rect x={x} y={104} width={176} height={200} rx={12} className="box" />
            <circle cx={x + 88} cy={134} r={16} className={i % 2 === 0 ? "acc" : "sun"} />
            <text x={x + 88} y={140} className={"c b" + (i % 2 === 0 ? " acc-t" : "")}>{p.n}</text>
            <text x={x + 88} y={176} className="c b" style={{ fontSize: 18 }}>{p.name}</text>
            <text x={x + 88} y={204} className="c m s">{p.goal[0]}</text>
            <text x={x + 88} y={221} className="c m s">{p.goal[1]}</text>
            <rect x={x + 10} y={246} width={156} height={44} rx={10} className="soft" />
            <text x={x + 88} y={264} className="c s b">{t("In the Platform", "平台中的位置")}</text>
            <text x={x + 88} y={281} className="c m s" style={{ fontSize: 11 }}>{p.tool}</text>
          </g>
        );
      })}
      <path d="M850 308 V338 H100 V312" className="arr" />
      <text x={475} y={362} className="c m s">{t("Monitoring feeds what it learns back into every pillar: the work is a continuous cycle, not a fixed sequence.", "监测所获的发现会反馈到每个支柱：工作是持续的循环，而不是固定的顺序。")}</text>
    </Svg>
  );
}

/* 19. The improvement cycle ------------------------------------------------------------------ */
function ImprovementCycleFigure() {
  const t = useT();
  const nodes = [
    { title: t("Measure", "衡量"), lines: [t("Run tracking and", "运行追踪，"), t("read the Dashboard", "查看仪表板")] },
    { title: t("Diagnose", "诊断"), lines: [t("Find where and why using", "借助分析、引用、"), t("Analytics, Citations, Audit", "排行榜和审计找出原因")] },
    { title: t("Act", "行动"), lines: [t("Improve the website, content", "改进网站、内容"), t("and presence across the web", "与全网形象")] },
    { title: t("Re-measure", "再衡量"), lines: [t("Compare the same", "用相同的周期、"), t("period and engines", "引擎做对比")] },
  ];
  return (
    <Svg w={960} h={250}>
      {nodes.map((n, i) => {
        const x = 10 + i * 240;
        return (
          <g key={i}>
            <rect x={x} y={20} width={210} height={130} rx={14} className={i % 2 === 0 ? "soft" : "box"} />
            <circle cx={x + 105} cy={46} r={15} className="acc" />
            <text x={x + 105} y={51} className="c b acc-t">{i + 1}</text>
            <text x={x + 105} y={86} className="c b" style={{ fontSize: 18 }}>{n.title}</text>
            <text x={x + 105} y={110} className="c m s">{n.lines[0]}</text>
            <text x={x + 105} y={127} className="c m s">{n.lines[1]}</text>
            {i < 3 && <path d={`M${x + 214} 85 H${x + 236}`} className="arr" />}
          </g>
        );
      })}
      <path d="M865 156 V208 H115 V160" className="arr" />
      <text x={490} y={232} className="c m s">{t("Changes take time to appear in AI answers, so judge a trend over weeks, not a single day.", "改动需要时间才会体现在 AI 回答中，请按数周的趋势而不是单日来判断。")}</text>
    </Svg>
  );
}

/* 20. The framework infographic -------------------------------------------------------------- */
function FrameworkImageFigure() {
  const { language } = usePlatformLanguage();
  const zh = language === "zh";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={zh ? "/aeo-geo-framework-zh.webp" : "/aeo-geo-framework-en.webp"} width={2560} height={1440} loading="lazy"
      alt={zh ? "AEO 与 GEO 框架：一个准备阶段和五大支柱" : "The AEO and GEO framework: one setup stage and five pillars"} data-no-translate="true" />
  );
}

/* 21. Where the eight engines get their answers ---------------------------------------------- */
function EngineSpectrumFigure() {
  const t = useT();
  const chip = (x: number, y: number, w: number, label: string, solid = false) => (
    <g key={label}>
      <rect x={x} y={y} width={w} height={26} rx={13} className={solid ? "acc" : "box"} />
      <text x={x + w / 2} y={y + 18} className={"c s b" + (solid ? " acc-t" : "")}>{label}</text>
    </g>
  );
  return (
    <Svg w={960} h={372}>
      <path d="M40 22 H920" className="arr" />
      <text x={480} y={14} className="c m s">{t("Increasing reliance on live web search", "对实时网络搜索的依赖逐渐增强")}</text>

      <rect x={10} y={40} width={280} height={320} rx={14} className="soft" />
      <text x={150} y={72} className="c b" style={{ fontSize: 17 }}>{t("Stored knowledge only", "仅凭已存储的知识")}</text>
      <text x={150} y={96} className="c m s">{t("No search tool is provided.", "不提供搜索工具。")}</text>
      <text x={150} y={113} className="c m s">{t("The answer rests on what the model", "回答完全依据模型在训练中")}</text>
      <text x={150} y={130} className="c m s">{t("learned during training.", "所学到的内容。")}</text>
      {chip(75, 152, 150, "DeepSeek", true)}
      <rect x={30} y={290} width={240} height={52} rx={10} className="box" />
      <text x={150} y={312} className="c s b">{t("Source list recorded?", "是否记录来源列表？")}</text>
      <text x={150} y={330} className="c m s">{t("No", "否")}</text>

      <rect x={310} y={40} width={400} height={320} rx={14} className="box" />
      <text x={510} y={72} className="c b" style={{ fontSize: 17 }}>{t("Stored knowledge plus live web search", "已存储的知识加实时网络搜索")}</text>
      <text x={510} y={96} className="c m s">{t("A search tool is provided and the engine is", "引擎获得搜索工具，并被要求使用它；")}</text>
      <text x={510} y={113} className="c m s">{t("asked to use it; the engine decides how.", "具体如何搜索由引擎自行决定。")}</text>
      {chip(340, 138, 110, "ChatGPT")}{chip(460, 138, 110, "Gemini")}{chip(580, 138, 110, "Claude")}
      {chip(340, 174, 110, t("Doubao", "豆包"))}{chip(460, 174, 110, t("Qwen", "通义千问"))}{chip(580, 174, 110, "Kimi")}
      <rect x={330} y={290} width={360} height={52} rx={10} className="soft" />
      <text x={510} y={312} className="c s b">{t("Source list recorded?", "是否记录来源列表？")}</text>
      <text x={510} y={330} className="c m s">{t("Yes, except Kimi, which returns none", "是，Kimi 除外（不返回来源）")}</text>

      <rect x={730} y={40} width={220} height={320} rx={14} className="soft" />
      <text x={840} y={72} className="c b" style={{ fontSize: 17 }}>{t("Search-led", "以搜索为主导")}</text>
      <text x={840} y={96} className="c m s">{t("Search is built into the", "搜索内置于引擎本身，")}</text>
      <text x={840} y={113} className="c m s">{t("engine; answers are composed", "回答由检索到的")}</text>
      <text x={840} y={130} className="c m s">{t("from the pages retrieved.", "网页组合而成。")}</text>
      {chip(775, 152, 130, "Perplexity", true)}
      <rect x={750} y={290} width={180} height={52} rx={10} className="box" />
      <text x={840} y={312} className="c s b">{t("Source list recorded?", "是否记录来源列表？")}</text>
      <text x={840} y={330} className="c m s">{t("Yes", "是")}</text>
    </Svg>
  );
}

/* 22. One request, one answer ---------------------------------------------------------------- */
function EngineRequestFigure() {
  const t = useT();
  return (
    <Svg w={960} h={330}>
      <rect x={10} y={20} width={210} height={290} rx={14} className="box" />
      <text x={115} y={48} className="c b" style={{ fontSize: 16 }}>{t("What the platform sends", "平台发送的内容")}</text>
      {[
        [t("Your prompt", "您的提示词"), t("exactly as written", "按原文发送")],
        [t("Standing instruction", "固定指令"), t("impartial, uses sources", "中立，并使用来源")],
        [t("Location signal", "地区信息"), t("where supported", "在支持的引擎中")],
      ].map((row, i) => (
        <g key={i}>
          <rect x={26} y={66 + i * 76} width={178} height={62} rx={10} className="soft" />
          <text x={115} y={92 + i * 76} className="c b s">{row[0]}</text>
          <text x={115} y={112 + i * 76} className="c m s">{row[1]}</text>
        </g>
      ))}
      <path d="M224 165 H266" className="arr" />

      <rect x={270} y={20} width={420} height={290} rx={14} className="box" />
      <text x={480} y={48} className="c b" style={{ fontSize: 16 }}>{t("Inside the answer engine", "回答引擎内部")}</text>
      <text x={480} y={66} className="c m s">{t("A fresh request: no chat history, no account memory", "全新的请求：没有聊天记录，也没有账户记忆")}</text>
      <rect x={290} y={86} width={380} height={86} rx={10} className="soft" />
      <text x={480} y={112} className="c b s">{t("Live web search (when the engine searches)", "实时网络搜索（当引擎进行搜索时）")}</text>
      <text x={480} y={132} className="c m s">{t("Pages are found and read at the moment of the question", "在提问当下查找并读取网页")}</text>
      <text x={480} y={150} className="c m s">{t("The sources used can be listed with the answer", "所用来源可随回答一并列出")}</text>
      <rect x={290} y={184} width={380} height={86} rx={10} className="soft" />
      <text x={480} y={210} className="c b s">{t("Stored knowledge (always available)", "已存储的知识（始终可用）")}</text>
      <text x={480} y={230} className="c m s">{t("What the model learned in training", "模型在训练中所学到的内容")}</text>
      <text x={480} y={248} className="c m s">{t("Broad, but fixed at a point in time", "范围广，但停留在某个时间点")}</text>
      <text x={480} y={296} className="c s b">{t("The two are combined into one written answer", "两者合并为一段文字回答")}</text>
      <path d="M694 165 H736" className="arr" />

      <rect x={740} y={20} width={210} height={290} rx={14} className="box" />
      <text x={845} y={48} className="c b" style={{ fontSize: 16 }}>{t("What the platform stores", "平台保存的内容")}</text>
      {[
        [t("The answer text", "回答文本"), t("mentions are found here", "提及从中识别")],
        [t("Sources", "来源"), t("cited and consulted pages", "被引用和被查阅的网页")],
        [t("Model and settings", "模型与设置"), t("for every response", "随每条回答保存")],
      ].map((row, i) => (
        <g key={i}>
          <rect x={756} y={66 + i * 76} width={178} height={62} rx={10} className="soft" />
          <text x={845} y={92 + i * 76} className="c b s">{row[0]}</text>
          <text x={845} y={112 + i * 76} className="c m s">{row[1]}</text>
        </g>
      ))}
    </Svg>
  );
}

export const FIGURES: Record<FigureId, () => ReactNode> = {
  pipeline: PipelineFigure,
  "run-flow": RunFlowFigure,
  retry: RetryFigure,
  mention: MentionFigure,
  "visibility-dots": VisibilityDotsFigure,
  pooled: PooledFigure,
  rank: RankFigure,
  "share-of-voice": ShareOfVoiceFigure,
  position: PositionFigure,
  citations: CitationsFigure,
  leaderboard: LeaderboardFigure,
  "geo-weights": GeoWeightsFigure,
  "workspace-map": WorkspaceMapFigure,
  "search-vs-answer": SearchVsAnswerFigure,
  "visibility-ladder": VisibilityLadderFigure,
  "answer-anatomy": AnswerAnatomyFigure,
  "seo-aeo-geo": SeoAeoGeoFigure,
  "five-pillars": FivePillarsFigure,
  "improvement-cycle": ImprovementCycleFigure,
  "framework-image": FrameworkImageFigure,
  "engine-spectrum": EngineSpectrumFigure,
  "engine-request": EngineRequestFigure,
};
