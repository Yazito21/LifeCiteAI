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
    { title: t("Collect", "收集"), lines: [t("Every prompt is sent to", "每条提示词发送给"), t("each chosen AI engine", "所选的 AI 引擎")], out: t("Stored responses", "已保存的回答") },
    { title: t("Process", "处理"), lines: [t("Mentions and cited pages", "提取公司提及"), t("are extracted", "与被引用网页")], out: t("Evidence", "每条回答的证据") },
    { title: t("Analyse", "分析"), lines: [t("Scores, ranks and shares", "计算得分、排名"), t("are calculated", "与份额")], out: t("Daily metrics", "每日指标") },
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
      <p className="fg-mention-label">{t("Answer text", "回答文本")}</p>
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
          <thead><tr><th>{t("Company", "公司")}</th><th>{t("Presence", "出现")}</th><th>{t("Mention count", "提及次数")}</th></tr></thead>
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

/* 7. Rank with ties -------------------------------------------------------------------------- */
function RankFigure() {
  const t = useT();
  const x0 = 240;
  const k = 26;
  const rows = [
    { name: t("Competitor A", "竞争对手 A"), n: 9, rank: 1, me: false },
    { name: t("Company", "公司"), n: 7, rank: 2, me: true },
    { name: t("Competitor B", "竞争对手 B"), n: 7, rank: 2, me: false },
    { name: t("Competitor C", "竞争对手 C"), n: 3, rank: 4, me: false },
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
            <text x={x0 + r.n * k + 12} y={y + 22} className="b">{r.n} · {(r.n / 20 * 100).toFixed(1)}%</text>
            <circle cx={900} cy={y + 17} r={18} className={r.me ? "acc" : "box"} />
            <text x={900} y={y + 23} className={"c b" + (r.me ? " acc-t" : "")}>{r.rank}</text>
          </g>
        );
      })}
      <text x={8} y={266} className="s">{t("Company: 1 + 1 (only A is strictly higher) = rank 2, displayed as 2/4.", "公司：1 + 1（只有 A 严格更高）= 第 2 名，显示为 2/4。")}</text>
      <text x={8} y={286} className="m s">{t("Competitor C: 1 + 3 = rank 4; rank 3 is skipped because two companies share rank 2.", "竞争对手 C：1 + 3 = 第 4 名；两家公司并列第 2，因此没有第 3 名。")}</text>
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
    { y: 82, label: t("Unique pages", "唯一页面数"), sub: "example.com/a, example.com/b", n: 2 },
    { y: 154, label: t("Unique domains", "唯一域名数"), sub: "example.com", n: 1 },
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
      <text x={640} y={48} className="b">{t("Company mean", "公司平均值")}</text>
      <text x={640} y={70} className="m s">(30 + 40 + 35) ÷ 3 = 35.0</text>
      <text x={640} y={110} className="b">{t("Competitor mean", "竞争对手平均值")}</text>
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
    { w: 25, lines: [t("AI citability", "AI 可引用性")] },
    { w: 20, lines: [t("Company authority", "公司权威性")] },
    { w: 20, lines: [t("Content E-E-A-T", "内容 E-E-A-T")] },
    { w: 15, lines: [t("Technical GEO", "技术 GEO")] },
    { w: 10, lines: [t("Structured", "结构化"), t("data", "数据")] },
    { w: 10, lines: [t("Platform", "平台"), t("visibility", "可见度")] },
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
    { title: t("Read results", "查看结果"), tabs: [
      [t("Dashboard", "仪表板"), t("Latest scores, run tracking", "最新得分、运行追踪")],
      [t("Analytics", "分析"), t("Trends and engine comparison", "趋势与引擎对比")],
      [t("Citations", "引用"), t("Pages the engines cite", "引擎引用的页面")],
      [t("Leaderboards", "排行榜"), t("You versus competitors", "公司与竞争对手对比")],
      [t("Responses", "回答"), t("The answers themselves", "引擎给出的回答")],
    ] },
    { title: t("Manage inputs", "管理输入"), tabs: [
      [t("Competitors", "竞争对手"), t("Companies you compare with", "用于比较的公司")],
      [t("Prompts", "提示词"), t("Questions put to the engines", "向引擎提出的问题")],
      [t("Settings", "设置"), t("Company, sites, engines", "公司、网站、引擎")],
    ] },
    { title: t("Produce outputs", "产出成果"), tabs: [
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
};
