"use client";

import { useState, type KeyboardEvent } from "react";
import { benchmarkModels, benchmarkTasks } from "@/lib/catalog";

const tasks = ["Blood DNA", "Recurrence", "Cell response", "Clinical trials"];
const maxTokens = 150_000;
const pct = (n: number) => Math.round(n*100+1e-8)/100 + "%";
const position = (n: number) => Number(n.toFixed(3)) + "%";

// Fixed illustrations, never sampled on render. Each task retains its catalog
// point, plus three [token multiplier, score change in percentage points] pairs.
type Sample = readonly [number, number];
type Curve = readonly [Sample, Sample, Sample];
type Example = readonly [string, string, Curve, Curve, Curve, Curve];

const examples = {
  sol: ["GPT 6.2 Sol", "#41905a",
    [[.12,-19],[.46,-4],[.74,-8]],
    [[.22,-8],[.56,3],[1.68,5]],
    [[.4,-11],[1.54,2],[2.28,8]],
    [[.13,-16],[.61,-5],[1.27,0]]],
  astra: ["GPT Astra 6.3", "#087b48",
    [[.08,-13],[.49,-9],[1.86,9]],
    [[.24,6],[.65,-4],[1.4,-3]],
    [[.22,-22],[.57,-6],[1.96,4]],
    [[.48,-6],[1.66,-5],[2.48,3]]],
  kimi: ["Kimi K3.1", "#7b48bd",
    [[.24,-6],[.56,-9],[1.38,-3]],
    [[.19,-11],[.41,-1],[.72,-5]],
    [[.56,-14],[1.32,6],[1.87,6]],
    [[.31,-12],[.78,3],[1.58,-6]]],
  opus: ["Opus 5.6", "#cb4821",
    [[.17,-23],[.5,-7],[1.36,2]],
    [[.39,-14],[.68,-17],[1.62,7]],
    [[.23,-9],[1.73,8],[2.72,6]],
    [[.13,-20],[.49,5],[.8,-2]]],
  wonder: ["Muse Wonder", "#997307",
    [[.19,3],[.42,-7],[.79,-1]],
    [[.35,-6],[.62,-6],[1.66,1]],
    [[.46,-8],[1.29,-5],[1.76,-11]],
    [[.18,-17],[.59,-4],[1.71,6]]],
  argon: ["Gemini 4", "#147bc2",
    [[.08,-15],[.33,4],[.75,-4]],
    [[.2,-8],[.68,3],[1.91,9]],
    [[.35,-9],[1.42,1],[1.85,-2]],
    [[.16,-17],[.53,-14],[1.48,11]]],
  grok: ["Grok 4.7", "#5d447b",
    [[.12,-8],[.38,-1],[.72,-9]],
    [[.37,7],[.73,2],[1.67,4]],
    [[.22,-16],[.65,-6],[1.83,0]],
    [[.4,-2],[1.41,-9],[2.22,5]]],
  deepseek: ["DeepSeek V4.1", "#167c8c",
    [[.32,-10],[.61,-2],[1.75,1]],
    [[.1,-9],[.48,2],[.76,-2]],
    [[.5,4],[1.37,10],[1.76,8]],
    [[.15,-6],[.45,-11],[1.2,-4]]],
  fable: ["Fable 5.2", "#e65a2a",
    [[.19,-13],[.54,-1],[1.78,7]],
    [[.26,-13],[.62,-2],[1.8,-5]],
    [[.14,-18],[1.65,11],[2.78,9]],
    [[.1,-16],[.3,-5],[.64,-9]]],
} as const satisfies Record<string, Example>;

const models = benchmarkModels.map(({id, rewardIndex}) => {
  const [name, color, ...curves] = examples[id as keyof typeof examples];
  return {name, color, rewardIndex, curves};
});

const lines = models.flatMap(({name, color, rewardIndex, curves}, model) =>
  benchmarkTasks.map((task, taskIndex) => {
    const base = Number(task.frontier[rewardIndex]) * 100;
    const samples: Sample[] = [[1, 0], ...curves[taskIndex]];
    const points = samples.map(([multiplier, delta]) => ({
      score: (base + delta) * 0.9,
      tokens: Math.round(task.reasoningTokens[rewardIndex] * multiplier),
    })).sort((a, b) => a.tokens - b.tokens);
    return {name, color, model, task: taskIndex, points};
  })
);

const pointCount = lines[0].points.length;
const y = (score: number) => 100 - score;
const tokenText = (tokens: number) => tokens.toLocaleString("en-US") + " tokens";
type Point = {line: number; index: number};

export function Benchmarks() {
  const [log, setLog] = useState(false);
  const [model, setModel] = useState<number | null>(null);
  const [task, setTask] = useState<number | null>(null);
  const [pinned, setPinned] = useState<Point | null>(null);
  const [hover, setHover] = useState<Point | null>(null);
  const active = hover ?? pinned;
  const ticks = log ? [2,5,10,20,50,90,150] : [0,25,50,75,100,125,150];
  const x = (tokens: number) => log
    ? 100 * Math.log(tokens / 2000) / Math.log(maxTokens / 2000)
    : 100 * tokens / maxTokens;
  const matches = (line: typeof lines[number]) =>
    (model === null || model === line.model) && (task === null || task === line.task);
  const available = lines.map((_, i) => i).filter(i => matches(lines[i]));
  const cursor = active ?? {line: available[0], index: 0};

  function clearPoint() {
    setPinned(null);
    setHover(null);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, point: Point) {
    const {key, currentTarget} = event;
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key)) return;
    event.preventDefault();
    const step = Number(key === "ArrowDown") - Number(key === "ArrowUp");
    const lineIndex = (available.indexOf(point.line) + step + available.length) % available.length;
    const index = (point.index + Number(key === "ArrowRight") - Number(key === "ArrowLeft") + pointCount) % pointCount;
    currentTarget.closest(".plot")?.querySelectorAll("button")[available[lineIndex] * pointCount + index].focus({preventScroll:true});
  }

  return <section className="band bench" id="benchmarks" onKeyDown={e => {
    if (e.key === "Escape") { clearPoint(); setModel(null); setTask(null); }
  }}>
    <div className="heading"><h2>Evaluations</h2><small>Simulated scores and tokens</small></div>
    <figure data-picture="" aria-labelledby="evaluation-caption">
      <figcaption id="evaluation-caption">
        Each line shows one model on one task. Color identifies the model and shape identifies the task.
      </figcaption>
      <div className="toolbar">
        <div className="taskKey" role="group" aria-label="Highlight a task">
          {tasks.map((name, i) => <button key={name} aria-pressed={task === i}
            onClick={() => {clearPoint(); setTask(task === i ? null : i);}}>
            <i className="symbol" data-task={i} aria-hidden="true"/>{name}
          </button>)}
        </div>
        <div className="toggle scale" role="group" aria-label="Token scale">
          <small>Scale</small>
          <button aria-pressed={log} onClick={() => setLog(true)}>Log</button>
          <button aria-pressed={!log} onClick={() => setLog(false)}>Linear</button>
        </div>
      </div>
      <div className="plotHead metric">
        <span>Score (%)</span>
        <span>{models.length} models · {lines.length} lines · {lines.length * pointCount} points</span>
      </div>
      <div className="plot" role="group" aria-label="Simulated scores by token count. Use left and right arrows for points, up and down for lines."
        onClick={event => {if (event.target === event.currentTarget) clearPoint();}}>
        {[0,20,40,60,80,100].map(n =>
          <div key={n} className="horizontal" style={{top:position(y(n))}}><span>{n}</span></div>)}
        {ticks.map(n => <div key={n} className="vertical" style={{left:position(x(n*1000))}}><span>{n === 0 ? "0" : n+"k"}</span></div>)}
        {lines.map((line, i) => {
          const enabled = matches(line);
          const highlighted = active ? active.line === i : enabled;
          const focused = highlighted && (active || model !== null || task !== null);
          return <div key={i} className="series" data-task={line.task}
            data-muted={!highlighted} data-focused={!!focused}
            style={{color:line.color}}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={line.points.map(p => x(p.tokens).toFixed(4)+","+y(p.score).toFixed(4)).join(" ")}
                fill="none" stroke="currentColor" strokeWidth={focused ? 2.4 : 1.35} vectorEffect="non-scaling-stroke"/>
            </svg>
            {line.points.map(({score, tokens}, j) => {
              const selected = active?.line === i && active.index === j;
              const pressed = pinned?.line === i && pinned.index === j;
              const point = {line:i, index:j};
              const left = x(tokens);
              const top = y(score);
              return <button key={tokens} className="point" disabled={!enabled}
                tabIndex={cursor.line === i && cursor.index === j ? 0 : -1}
                aria-label={[line.name,tasks[line.task],pct(score),tokenText(tokens)].join(" · ")}
                aria-pressed={pressed} style={{left:position(left),top:position(top)}}
                onPointerEnter={e => {if (e.pointerType === "mouse") setHover(point);}}
                onPointerLeave={() => setHover(null)}
                onFocus={e => {if (e.currentTarget.matches(":focus-visible")) setHover(point);}}
                onBlur={() => setHover(null)}
                onKeyDown={e => navigate(e, point)}
                onClick={() => {setHover(null); setPinned(pressed ? null : point);}}>
                <i className="symbol" data-task={line.task} aria-hidden="true"/>
                {selected && <span className="pointTip" aria-hidden="true"
                  style={{[left>50?"right":"left"]:14,[top<35?"top":"bottom"]:0}}>
                  <strong>{line.name}</strong> · {tasks[line.task]}
                  <span>{pct(score)}</span>
                  {tokenText(tokens)}
                </span>}
              </button>;
            })}
          </div>;
        })}
      </div>
      <div className="metric bottom">Reasoning tokens</div>
      <div className="modelKey" role="group" aria-label="Highlight a model">
        {models.map(({name,color}, i) => <button key={name} aria-pressed={model === i}
          onClick={() => {clearPoint(); setModel(model === i ? null : i);}}>
          <i style={{backgroundColor:color}} aria-hidden="true"/>{name}
        </button>)}
      </div>
      <div className="chartHelp">
        <span>Select a model or task to highlight its lines. Tap a point for details.</span>
        <button disabled={model === null && task === null && !pinned}
          onClick={() => {clearPoint(); setModel(null); setTask(null);}}>Reset</button>
      </div>
    </figure>
  </section>;
}
