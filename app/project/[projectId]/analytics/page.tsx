"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { useParams } from "next/navigation";
import { ProjectShell } from "@/components/project-shell";
import { MetricChart } from "@/components/metric-chart";
import { supabase } from "@/lib/supabase";
import { DownloadReportButton } from "@/components/download-report-button";
import { meanByDate } from "@/lib/page-reports";
import { trackingLocationLabel } from "@/lib/tracking-locations";
import { MIN_TRACKING_DATE, malaysiaDateString, reportingDateRange, REPORTING_PERIODS } from "@/lib/reporting-date";
type Row={metric_date:string;category:string;llm_provider:string;visibility_score:number|null;visibility_rank:number|null;share_of_voice_score:number|null;share_of_voice_rank:number|null;average_position:number|null;average_position_rank:number|null};
const LLMS=["chatgpt","gemini","perplexity","claude","deepseek","doubao","kimi","qwen"],labels:Record<string,string>={chatgpt:"ChatGPT",gemini:"Gemini",perplexity:"Perplexity",claude:"Claude",deepseek:"DeepSeek",doubao:"Doubao",kimi:"Kimi",qwen:"Qwen"};
export default function AnalyticsPage(){
 const {projectId}=useParams<{projectId:string}>();
 const categorySelectionInitialized=useRef(false);
 const selectionProjectId=useRef(projectId);
 if(selectionProjectId.current!==projectId){selectionProjectId.current=projectId;categorySelectionInitialized.current=false;}const [rows,setRows]=useState<Row[]>([]),[categories,setCategories]=useState<string[]>([]),[selectedCategories,setSelectedCategories]=useState<string[]>([]),[selectedLlms,setSelectedLlms]=useState<string[]>(["chatgpt"]),[period,setPeriod]=useState("Last 7 Days"),[customStart,setCustomStart]=useState(""),[customEnd,setCustomEnd]=useState(malaysiaDateString()),[loading,setLoading]=useState(true),[error,setError]=useState(""),[projectName,setProjectName]=useState("Project"),[trackingMarket,setTrackingMarket]=useState("MY");
 const {start,end}=useMemo(()=>reportingDateRange(period,customStart,customEnd),[period,customStart,customEnd]);
 useEffect(()=>{(async()=>{setLoading(true);const {data:p}=await supabase.from("projects").select("company_name,categories,tracking_market").eq("id",projectId).single();setProjectName(p?.company_name||"Project");setTrackingMarket(p?.tracking_market??"MY");const t=p?.categories??[];const location=p?.tracking_market??"MY";const dataLocation=location;setCategories(t);if(!categorySelectionInitialized.current){setSelectedCategories(t);categorySelectionInitialized.current=true;}else{setSelectedCategories(v=>v.filter(category=>t.includes(category)));}const {data,error}=await supabase.from("visibility_daily").select("metric_date,category,llm_provider,visibility_score,visibility_rank,share_of_voice_score,share_of_voice_rank,average_position,average_position_rank").eq("project_id",projectId).eq("tracking_location",dataLocation).neq("llm_provider","Overall").gte("metric_date",start).lte("metric_date",end).order("metric_date");if(error)setError(error.message);setRows(data??[]);setLoading(false)})()},[projectId,start,end]);
 const chartDateRange=useMemo(()=>{
  const trackedDates=rows.map(r=>r.metric_date).sort();
  const firstTrackedDate=trackedDates[0];
  const requestedStart=period==="All Time"?(firstTrackedDate??start):start;
  return {start:firstTrackedDate&&firstTrackedDate>requestedStart?firstTrackedDate:requestedStart,end};
 },[rows,period,start,end]);
 const filtered=rows.filter(r=>selectedCategories.includes(r.category)&&selectedLlms.includes(r.llm_provider));
 const aggregate=(key:keyof Row)=>meanByDate(filtered,key);
 return <ProjectShell>
  <div className="ops-page">
    <header className="page-heading">
     <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-[min(100%,18rem)] flex-1">
      <p className="page-eyebrow">Analytics</p>
      <h1 className="page-title mt-1">Detailed analytics</h1>
      <p className="page-description mt-2">Use these filters to choose the reporting period, categories and AI answer engines included in the analysis. The charts update to show averages across the selected categories and engines. Results are grouped into visibility, share of voice and average position, followed by a comparison of the latest values for each engine. A missing data point means no result was recorded for that date.</p>
     </div>
     <DownloadReportButton disabled={loading} build={async()=>{
       const {buildAnalyticsReport}=await import("@/lib/page-reports");
       return buildAnalyticsReport({projectName,locationLabel:trackingLocationLabel(trackingMarket),period,start,end,allCategories:categories,selectedCategories,engines:LLMS.map(id=>({id,label:labels[id]})),selectedEngineIds:selectedLlms,filtered,rows});
     }}/></div>
    </header>

    <section className="mt-8 ops-filter-panel">
      <div className="ops-filter-row">
        <span className="ops-filter-label">Period</span>
        {REPORTING_PERIODS.map((p)=> <button key={p} onClick={()=>setPeriod(p)} className={`ops-filter-btn ${period===p?"is-active":""}`}>{p}</button>)}
        {period==="Custom"&&<><label className="sr-only" htmlFor="analytics-start">Start date</label><input id="analytics-start" type="date" value={customStart} min={MIN_TRACKING_DATE} max={customEnd} onChange={e=>setCustomStart(e.target.value)} className="platform-input max-w-[180px] text-xs"/><span className="text-xs font-semibold text-[var(--muted-foreground)]">to</span><label className="sr-only" htmlFor="analytics-end">End date</label><input id="analytics-end" type="date" value={customEnd} min={customStart||MIN_TRACKING_DATE} onChange={e=>setCustomEnd(e.target.value)} className="platform-input max-w-[180px] text-xs"/></>}
      </div>
      <div className="ops-filter-row">
        <span className="ops-filter-label">Categories</span>
        {categories.length ? categories.map(t=>
          <button key={t} onClick={()=>setSelectedCategories(v=>v.includes(t)?v.filter(x=>x!==t):[...v,t])} className={`ops-filter-pill ${selectedCategories.includes(t)?"is-active":""}`}>{t}</button>
        ) : <span className="text-xs text-[var(--muted-foreground)]">No categories configured.</span>}
      </div>
      <div className="ops-filter-row">
        <span className="ops-filter-label">Engines</span>
        {LLMS.map(l=>
          <button key={l} onClick={()=>setSelectedLlms(v=>v.includes(l)?v.filter(x=>x!==l):[...v,l])} className={`ops-filter-pill ${selectedLlms.includes(l)?"is-active":""}`}>{labels[l]}</button>
        )}
      </div>
    </section>

    {error&&<div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

    {loading
      ? <div className="mt-6 grid gap-5 md:grid-cols-2">{[1,2,3,4,5,6].map(x=><div key={x} className="h-72 animate-pulse rounded-2xl bg-white"/>)}</div>
      : <>
          <section className="mt-8">
            <h3 className="text-xl font-semibold tracking-tight">Mean Visibility</h3>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Shows how frequently the company appears in AI responses, averaged across the selected categories and answer engines. The visibility score measures the share of valid responses that mention the company, while the rank shows its position relative to competitors.</p>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <MetricChart data={aggregate("visibility_score")} title="Mean Visibility Score" description="The average share of valid AI responses that mention the company on each day. A higher score indicates greater visibility. Hover over a data point to view its exact value." format="percent" dateRange={chartDateRange}/>
              <MetricChart data={aggregate("visibility_rank")} title="Mean Visibility Rank" description="The average position of the company relative to competitors on each day. Rank 1 is the highest position and appears at the top of the chart." invert valueDecimals={1} dateRange={chartDateRange}/>
            </div>
          </section>

          <section className="mt-8">
            <h3 className="text-xl font-semibold tracking-tight">Mean Share of Voice</h3>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Shows the company’s share of all eligible company mentions in AI responses, averaged across the selected categories and answer engines.</p>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <MetricChart data={aggregate("share_of_voice_score")} title="Mean Share of Voice" description="The company’s share of mentions compared with the total mentions attributed to the company and eligible competitors. A higher share indicates a larger presence in AI-generated answers. Hover over a data point to view its exact value." format="percent" dateRange={chartDateRange}/>
              <MetricChart data={aggregate("share_of_voice_rank")} title="Mean Share of Voice Rank" description="Shows how the company’s share of voice ranks against competitors on each day. Rank 1 is the highest position and indicates the strongest share of voice." invert valueDecimals={1} dateRange={chartDateRange}/>
            </div>
          </section>

          <section className="mt-8">
            <h3 className="text-xl font-semibold tracking-tight">Mean Average</h3>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Shows how early the company appears in AI responses, averaged across the selected categories and answer engines. A lower average position means the company is mentioned closer to the beginning of an answer.</p>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <MetricChart data={aggregate("average_position")} title="Mean Average Position" description="The company’s average position in the list of companies mentioned in AI responses. Position 1 is the first mention. Lower values indicate better placement." invert valueDecimals={1} dateRange={chartDateRange}/>
              <MetricChart data={aggregate("average_position_rank")} title="Mean Average Position Rank" description="Shows how the company’s average position compares with competitors on each day. Rank 1 is the highest position and represents the strongest result." invert valueDecimals={1} dateRange={chartDateRange}/>
            </div>
          </section>
        </>
    }

    <section className="mt-8 platform-card overflow-hidden">
      <div className="platform-card-header">
        <h3 className="text-lg font-semibold">Visibility Analytics</h3>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Compare the company’s visibility across the selected AI answer engines. Each card displays the latest overall visibility score recorded for that engine and the date of the result.</p>
      </div>
      <div className="p-5">
        <h3 className="text-sm font-semibold">Latest values by engine</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {LLMS.filter(l=>selectedLlms.includes(l)).map(l=>{
            const rs=rows.filter(r=>r.llm_provider===l&&r.category==="Overall"&&r.visibility_score!=null).sort((a,b)=>b.metric_date.localeCompare(a.metric_date));
            const latest=rs[0];
            const latestDate=latest?.metric_date;
            const score=latest?.visibility_score;
            return <div key={l} className="rounded-xl border border-[var(--line)] bg-[var(--muted)] p-4">
              <div className="text-xs font-bold text-[#66736c]">{labels[l]}</div>
              <div className="mt-2 text-2xl font-semibold">{score!=null?score.toFixed(1)+"%":"N/A"}</div>
              <div className="text-xs text-[#66736c]">overall visibility score</div>
              <div className="mt-1 text-[10px] text-[#66736c]">{latestDate??"No data"}</div>
            </div>
          })}
        </div>
      </div>
    </section>
  </div>
 </ProjectShell>}
