"use client";

import { useState, type KeyboardEvent } from "react";
import { benchmarkModels, benchmarkTasks } from "@/lib/catalog";

const tasks = ["Blood DNA", "Recurrence", "Cell response", "Clinical trials"];
const levels = ["Low", "Medium", "High", "Extra high"];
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

const models = benchmarkModels.map(({id, rewardIndex}) => {
  const [name, color, budget, offset] = examples[id as keyof typeof examples];
  return {name, color, rewardIndex, budget, offset};
});

// Reduce each simulated result after applying the reasoning-level offset.
// Keep the original task fixtures and token budgets unchanged.
const lines = models.flatMap(({name, color, rewardIndex, budget, offset}, model) =>
  benchmarkTasks.map((task, taskIndex) => {
    const base = Number(task.frontier[rewardIndex]) * 100;
    const points = levels.map((level, i) => ({
      level,
      score: Math.max(0, base + offset[i]) * 0.9,
      tokens: Math.round(task.reasoningTokens[rewardIndex] * budget[i]),
    }));
    return {name, color, model, task: taskIndex, points};
  })
);

const y = (score: number) => 100 * (1 - score / 75);
const tokenText = (tokens: number) => tokens.toLocaleString("en-US") + " tokens";
type Point = {line: number; level: number};

export function Benchmarks() {
  const [log, setLog] = useState(true);
  const [model, setModel] = useState<number | null>(null);
  const [task, setTask] = useState<number | null>(null);
  const [pinned, setPinned] = useState<Point | null>(null);
  const [hover, setHover] = useState<Point | null>(null);
  const active = hover ?? pinned;
  const ticks = log ? [2,4,8,16,32,64,96] : [0,15,30,45,60,75,90];
  const x = (tokens: number) => log
    ? 100 * Math.log(tokens / 2000) / Math.log(48)
    : 100 * tokens / 90000;
  const matches = (line: typeof lines[number]) =>
    (model === null || model === line.model) && (task === null || task === line.task);
  const available = lines.map((_, i) => i).filter(i => matches(lines[i]));
  const cursor = active ?? {line: available[0], level: 0};

  function clearPoint() {
    setPinned(null);
    setHover(null);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, point: Point) {
    const {key, currentTarget} = event;
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key)) return;
    event.preventDefault();
    const step = Number(key === "ArrowDown") - Number(key === "ArrowUp");
    const index = (available.indexOf(point.line) + step + available.length) % available.length;
    const level = (point.level + Number(key === "ArrowRight") - Number(key === "ArrowLeft") + levels.length) % levels.length;
    currentTarget.closest(".plot")?.querySelectorAll("button")[available[index] * levels.length + level].focus({preventScroll:true});
  }

  return <section className="band bench" id="benchmarks" onKeyDown={e => {
    if (e.key === "Escape") { clearPoint(); setModel(null); setTask(null); }
  }}>
    <div className="heading"><h2>Evaluations</h2><small>Simulated scores and tokens</small></div>
    <figure data-picture="" aria-labelledby="evaluation-caption">
      <figcaption id="evaluation-caption">
        Each line follows one model on one task as reasoning increases from low to medium, high and extra high.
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
        <span>{models.length} models · {lines.length} lines · {lines.length * levels.length} points</span>
      </div>
      <div className="plot" role="group" aria-label="Simulated task scores by reasoning tokens. Use left and right arrows for reasoning levels, up and down for lines."
        onClick={event => {if (event.target === event.currentTarget) clearPoint();}}>
        {[0,10,20,30,40,50,60,70].map(n =>
          <div key={n} className="horizontal" style={{top:position(y(n))}}><span>{n}</span></div>)}
        {ticks.map(n => <div key={n} className="vertical" style={{left:position(x(n*1000))}}><span>{n}k</span></div>)}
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
            {line.points.map(({score, tokens, level}, j) => {
              const selected = active?.line === i && active.level === j;
              const pressed = pinned?.line === i && pinned.level === j;
              const point = {line:i, level:j};
              const left = x(tokens);
              const top = y(score);
              return <button key={level} className="point" disabled={!enabled}
                tabIndex={cursor.line === i && cursor.level === j ? 0 : -1}
                aria-label={[line.name,tasks[line.task],level,pct(score),tokenText(tokens)].join(" · ")}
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
                  <span>{level} · {pct(score)}</span>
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
