"use client";

import { useState } from "react";
import { benchmarkModels, benchmarkTasks } from "@/lib/catalog";

const tasks = ["Blood DNA", "Recurrence", "Cell response", "Clinical trials"];
const levels = ["Low", "Medium", "High", "Extra high"];
const average = tasks.length;
const mean = (ns: number[]) => ns.reduce((a,b) => a+b,0) / ns.length;
const pct = (n: number) => Math.round(n*100+1e-8)/100 + "%";
const position = (n: number) => Number(n.toFixed(3)) + "%";

// Illustration only. Each preset uses a fraction of the example token count
// and a percentage-point offset from the original illustrative task score.
// These are not measurements or claims about supported API settings.
const examples = {
  sol:      ["GPT 6.2 Sol", "#41905a", [.09,.23,.59,1], [-23,-10,-3,0]],
  astra:    ["GPT Astra 6.3", "#087b48", [.07,.21,.52,1], [-15,-7,-2,0]],
  kimi:     ["Kimi K3.1", "#7b48bd", [.12,.29,.55,1], [-12,-4,-1,0]],
  opus:     ["Opus 5.6", "#cb4821", [.11,.27,.51,1], [-21,-8,-3,0]],
  wonder:   ["Muse Wonder", "#997307", [.19,.37,.68,1], [-11,-5,-2,0]],
  argon:    ["Gemini 4", "#147bc2", [.06,.15,.4,1], [-14,-5,-1,0]],
  grok:     ["Grok 4.7", "#5d447b", [.08,.2,.48,1], [-13,-8,-4,0]],
  deepseek: ["DeepSeek V4.1", "#167c8c", [.13,.29,.56,1], [-13,-6,-1,0]],
  fable:    ["Fable 5.2", "#e65a2a", [.07,.2,.44,1], [-18,-6,-1,0]],
} as const;

const current = benchmarkModels.map(({ id, rewardIndex }) => {
  const [name,color,budget,offset] = examples[id as keyof typeof examples];
  const scores = benchmarkTasks.map(t => Number(t.frontier[rewardIndex])*100);
  const tokens = benchmarkTasks.map(t => t.reasoningTokens[rewardIndex]/1000);
  return {name,color,budget,offset,scores:[...scores,mean(scores)],tokens:[...tokens,mean(tokens)]};
});

type Selection = {name:string; column?:number};

// Space the end labels vertically, preserving their order even on small screens.
function labelPositions(ends: number[]) {
  const order = ends.map((value,i) => ({value,i})).sort((a,b) => a.value-b.value);
  const positions: number[] = [];
  const gap = 6.2;
  let previous = -gap;
  for (const [rank,{value,i}] of order.entries()) {
    const limit = 98 - gap*(ends.length-1-rank);
    positions[i] = previous = Math.min(limit, Math.max(previous+gap,value));
  }
  return positions;
}

export function Benchmarks() {
  const [reasoning,setReasoning] = useState(true);
  const [task,setTask] = useState(average);
  const [log,setLog] = useState(true);
  const [picked,setPicked] = useState<Selection|null>(null);
  const [hover,setHover] = useState<Selection|null>(null);
  const [sort,setSort] = useState(levels.length-1);
  const [ascending,setAscending] = useState(false);

  const columns = reasoning ? levels : [...tasks,"Average"];
  const models = reasoning ? current.map(row => ({
    ...row,
    scores: row.offset.map(delta => Math.max(0,row.scores[task]+delta)),
    tokens: row.budget.map(factor => row.tokens[task]*factor),
  })) : current;
  const rows = [...models].sort((a,b) => (a.scores[sort]-b.scores[sort])*(ascending?1:-1));
  const selection = hover ?? picked;
  const focus = selection?.name;
  const selected = models.find(row => row.name===focus);
  const col = selection?.column;
  const ticks = reasoning ? (log ? [2,4,8,16,32,64,96] : [0,15,30,45,60,75,90]) : [30,40,50,60,70,80,90];
  const scale = (n:number) => log ? Math.log(n) : n;
  const x = (n:number) => 100*(scale(n)-scale(ticks[0]))/(scale(ticks[ticks.length-1])-scale(ticks[0]));
  const y = (n:number) => 100*(1-n/80);
  const indices = reasoning || task<0 ? [0,1,2,3] : [task];
  const labelY = labelPositions(models.map(row => y(row.scores[levels.length-1])));
  const tokenColumn = reasoning ? sort : task<0 ? average : task;
  const tokenHeading = tokenColumn===average ? "Avg." : columns[tokenColumn];

  function clear() { setPicked(null); setHover(null); }
  function changeView(linked:boolean, filter:number) {
    setReasoning(linked);
    setTask(filter);
    setSort(linked ? levels.length-1 : filter<0 ? average : filter);
    setAscending(false);
    clear();
  }
  function toggle(name:string,column?:number) {
    setPicked(picked?.name===name && picked.column===column ? null : {name,column});
  }
  function describe(row:typeof models[number],j:number) {
    return [row.name,columns[j],pct(row.scores[j]),Math.round(row.tokens[j]*1000).toLocaleString("en-US")+" tokens"].join(" · ");
  }

  return <section className="band bench" id="benchmarks">
    <div className="heading"><h2>Evaluations</h2><small>Simulated examples</small></div>
    <figure data-picture="" aria-labelledby="evaluation-caption">
      <figcaption id="evaluation-caption">
        {reasoning ? "Each line connects one model’s scores from low to extra high reasoning." : "Each dot shows a model’s score on a task or across all four tasks."}
        {" "}Scores and token counts are illustrative, not measured.
      </figcaption>
      <div className="toolbar">
        <div className="toggle" role="group" aria-label="Compare by">
          <button aria-pressed={reasoning} onClick={()=>changeView(true,task<0?average:task)}>Reasoning levels</button>
          <button aria-pressed={!reasoning} onClick={()=>changeView(false,reasoning?-1:task)}>Task scores</button>
        </div>
        <select aria-label="Chart task" value={task} onChange={e=>changeView(reasoning,Number(e.target.value))}>
          {!reasoning && <option value={-1}>All tasks</option>}
          <option value={average}>Task average</option>
          {tasks.map((t,i)=><option key={t} value={i}>{t}</option>)}
        </select>
        <div className="toggle scale" role="group" aria-label="Token scale">
          <small>Scale</small>
          <button aria-pressed={log} onClick={()=>setLog(true)}>Log</button>
          <button aria-pressed={!log} onClick={()=>setLog(false)}>Linear</button>
        </div>
      </div>
      <div className="plotHead metric">
        <span>Score (%)</span>
        <span>{models.length} models · {models.length*indices.length} points</span>
      </div>
      <div className={reasoning?"plot linked":"plot scatter"} key={[reasoning,task,log].join("-")}>
        {[0,20,40,60,80].map(n=><div key={n} className="horizontal" style={{top:position(y(n))}}><span>{n}</span></div>)}
        {ticks.map(n=><div key={n} className="vertical" style={{left:position(x(n))}}><span>{n}k</span></div>)}
        {models.map((row,i)=>{
          const points = indices.map(j=>({j,left:x(row.tokens[j]),t:y(row.scores[j])}));
          const last = points[points.length-1];
          const active = focus===row.name;
          const modelEvents = {
            onClick:()=>{setHover(null);toggle(row.name)},
            onMouseEnter:()=>setHover({name:row.name}),
            onMouseLeave:()=>setHover(null),
            onFocus:()=>setHover({name:row.name}),
            onBlur:()=>setHover(null),
          };
          return <div className="series" key={row.name} style={{color:row.color,opacity:focus && !active ? .17 : 1,zIndex:active?2:1}}>
            {reasoning && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={points.map(pt=>pt.left.toFixed(4)+","+pt.t.toFixed(4)).join(" ")} fill="none" stroke="currentColor" strokeWidth={active?2.5:1.4} vectorEffect="non-scaling-stroke"/>
              <line x1={last.left.toFixed(4)} y1={last.t.toFixed(4)} x2="100" y2={labelY[i].toFixed(4)} stroke="currentColor" strokeDasharray="2 3" opacity=".6" vectorEffect="non-scaling-stroke"/>
            </svg>}
            {points.map(({left,t,j})=><button key={j} className="point" aria-label={describe(row,j)}
              aria-pressed={picked?.name===row.name&&picked.column===j}
              style={{left:position(left),top:position(t),animationDelay:i*30+j*70+"ms"}}
              onMouseEnter={()=>setHover({name:row.name,column:j})} onMouseLeave={()=>setHover(null)}
              onFocus={()=>setHover({name:row.name,column:j})} onBlur={()=>setHover(null)}
              onClick={()=>{setHover(null);toggle(row.name,j)}}>
                {active&&col===j&&<span className="pointTip" style={{[left>65?"right":"left"]:12,[t<30?"top":"bottom"]:0}}>
                  {row.name}<br/>{columns[j]} · {pct(row.scores[j])}
                </span>}
            </button>)}
            {reasoning && <button className="plotLabel" style={{top:position(labelY[i])}}
              aria-pressed={picked?.name===row.name} {...modelEvents}>
              {row.name} <b>{pct(row.scores[last.j])}</b>
            </button>}
          </div>;
        })}
      </div>
      <div className="metric bottom">Reasoning tokens</div>
      <div className="pointReadout" aria-live="polite">
        {selected ? col!==undefined ? describe(selected,col) : selected.name+" · "+indices.map(j=>columns[j]+" "+pct(selected.scores[j])).join(" · ") :
          reasoning ? "Low → Medium → High → Extra high. Select a model to follow its line." : "Select a point to see its score and token count."}
        {picked && <button className="clearPick" onClick={clear}>Clear</button>}
      </div>
      <div className="table-scroll allScores">
        <table aria-label={reasoning?"Simulated scores by reasoning level":"Illustrative scores by task"}>
          <thead><tr><th>#</th><th>Model</th>{columns.map((name,j)=><th key={name} aria-sort={sort===j?(ascending?"ascending":"descending"):"none"}>
            <button onClick={()=>{setAscending(sort===j?!ascending:false);setSort(j)}}>{name} {sort===j?(ascending?"↑":"↓"):""}</button></th>)}
            <th>{tokenHeading} tokens</th></tr></thead>
          <tbody>{rows.map((row,i)=><tr key={row.name} onMouseEnter={()=>setHover({name:row.name})} onMouseLeave={()=>setHover(null)} className={focus===row.name?"focused":""}>
            <td>{i+1}</td><td><button aria-pressed={picked?.name===row.name} onClick={()=>toggle(row.name)}><i style={{background:row.color}}/>{row.name}</button></td>
            {row.scores.map((v,j)=><td key={j}>{pct(v)}</td>)}<td>{row.tokens[tokenColumn].toFixed(1)}k</td>
          </tr>)}</tbody>
        </table>
      </div>
    </figure>
  </section>;
}
