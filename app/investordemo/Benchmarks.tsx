"use client";

import { useState, type KeyboardEvent } from "react";
import { benchmarkModels, benchmarkTasks } from "@/lib/catalog";

const tasks = ["Blood DNA", "Recurrence", "Cell response", "Clinical trials"];
const pct = (n: number) => Math.round(n*100+1e-8)/100 + "%";
const position = (n: number) => Number(n.toFixed(3)) + "%";

// Illustration only. Scores and token counts do not come from Norma Lab runs.
// Each curve has three [token multiplier, change in percentage points] pairs.
type Sample = readonly [number, number];
type Curve = readonly [Sample, Sample, Sample];
type Example = readonly [string, string, Curve, Curve, Curve, Curve];

const examples = {
  sol: ["GPT 6.2 Sol", "#41905a",
    [[.12,-19],[.46,-4],[.74,-8]],
    [[.22,-8],[.56,3],[1.68,5]],
    [[.4,-11],[1.54,2],[2.28,8]],
    [[.13,-16],[.61,-5],[1.27,0]]],
  astra: ["GPT-6.3 Astra", "#125fbd",
    [[.08,-13],[.49,-9],[1.86,9]],
    [[.24,-12],[.65,2],[1.4,6]],
    [[.22,-12],[.57,-3],[1.96,5]],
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

// Page-specific sample scores, kept separate from the shared catalog.
const simulatedBase: Partial<Record<string, readonly [number, number, number, number]>> = {
  astra: [87, 82, 91, 85],
};

const models = benchmarkModels.map(({id, rewardIndex}) => {
  const [name, color, ...curves] = examples[id as keyof typeof examples];
  return {id, name, color, rewardIndex, curves};
});

const lines = models.flatMap(({id, name, color, rewardIndex, curves}, model) =>
  benchmarkTasks.map((task, taskIndex) => {
    const base = simulatedBase[id]?.[taskIndex] ?? Number(task.frontier[rewardIndex]) * 100;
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

// Give adjacent names enough space without moving any of the score points.
// Pool overlapping labels around their mean, preserving the endpoint order.
function placeLabels(ends: number[]) {
  const gap = 6.1; // percent of the plot height
  const order = ends.map((_, i) => i).sort((a,b) => ends[a] - ends[b]);
  const blocks: {sum:number; count:number}[] = [];
  for (const [rank, i] of order.entries()) {
    const block = {sum:ends[i] - rank * gap, count:1};
    while (blocks.length) {
      const prev = blocks[blocks.length - 1];
      if (prev.sum / prev.count <= block.sum / block.count) break;
      block.sum += prev.sum;
      block.count += prev.count;
      blocks.pop();
    }
    blocks.push(block);
  }
  const positions: number[] = [];
  let rank = 0;
  for (const {sum,count} of blocks) {
    const base = Math.max(3, Math.min(97 - (ends.length - 1) * gap, sum / count));
    for (let j = 0; j < count; j++, rank++) positions[order[rank]] = base + rank * gap;
  }
  return positions;
}

const groups = tasks.map((name, task) => {
  const indices = lines.flatMap((line, i) => line.task === task ? [i] : []);
  const labels = placeLabels(indices.map(i => y(lines[i].points[pointCount - 1].score)));
  return {name, indices, labels};
});
const x = (index:number) => 100 * index / (pointCount - 1);

export function Benchmarks() {
  const [model, setModel] = useState<number | null>(null);
  const [task, setTask] = useState<number | null>(null);
  const [pinned, setPinned] = useState<Point | null>(null);
  const [hover, setHover] = useState<Point | null>(null);
  const active = hover ?? pinned;
  const selected = active && lines[active.line];
  const sample = active && selected?.points[active.index];
  const matches = (line: typeof lines[number]) =>
    (model === null || model === line.model) && (task === null || task === line.task);
  const available = groups.flatMap(group => group.indices).filter(i => matches(lines[i]));
  const cursor = active ?? {line: available[0], index: 0};

  function clearPoint() {
    setPinned(null);
    setHover(null);
  }
  function reset() {
    clearPoint();
    setModel(null);
    setTask(null);
  }
  function navigate(event: KeyboardEvent<HTMLButtonElement>, point: Point) {
    const {key, currentTarget} = event;
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key)) return;
    event.preventDefault();
    const step = Number(key === "ArrowDown") - Number(key === "ArrowUp");
    const lineIndex = (available.indexOf(point.line) + step + available.length) % available.length;
    const index = (point.index + Number(key === "ArrowRight") - Number(key === "ArrowLeft") + pointCount) % pointCount;
    currentTarget.closest(".plot")?.querySelector<HTMLButtonElement>(
      '[data-point="' + available[lineIndex] + '-' + index + '"]'
    )?.focus({preventScroll:true});
  }

  return <section className="band bench" id="benchmarks" onKeyDown={e => {
    if (e.key === "Escape") reset();
  }}>
    <div className="heading"><h2>Evaluations</h2><small>Simulated scores and tokens</small></div>
    <figure data-picture="" aria-labelledby="evaluation-caption">
      <figcaption id="evaluation-caption">
        Each line shows one model on one task. The four points show increasing amounts of reasoning, measured in tokens.
      </figcaption>
      <div className="plotHead metric">
        <span>Score (%)</span>
        <span className="readout">{selected && sample
          ? <><strong>{selected.name}</strong> · {tasks[selected.task]} · {pct(sample.score)} · {tokenText(sample.tokens)}</>
          : <>{models.length} models · {tasks.length} tasks · {lines.length * pointCount} points</>}</span>
      </div>
      <div className="plot" role="group" aria-label="Simulated scores by task. Use left and right arrows for points, up and down for lines."
        onClick={event => {if (event.target === event.currentTarget) clearPoint();}}>
        {[0,20,40,60,80,100].map(n =>
          <div key={n} className="horizontal" style={{top:position(y(n))}}><span>{n}</span></div>)}
        {groups.map((group, t) => <div className="taskGroup" data-labels={t === (task ?? tasks.length - 1)} key={t} role="group" aria-label={group.name}>
          <button className="taskName" aria-pressed={task === t}
            onClick={() => {clearPoint(); setTask(task === t ? null : t);}}>{group.name}</button>
          <div className="tracks">
            {group.indices.map((i, row) => {
              const line = lines[i];
              const enabled = matches(line);
              const highlighted = active ? active.line === i : enabled;
              const focused = highlighted && (active || model !== null || task !== null);
              const last = line.points[pointCount - 1];
              return <div key={i} className="series" data-muted={!highlighted} data-focused={!!focused}
                style={{color:line.color}}>
                <svg className="curve" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <polyline points={line.points.map((p,j) => x(j).toFixed(4)+","+y(p.score).toFixed(4)).join(" ")}
                    fill="none" stroke="currentColor" strokeWidth={focused ? 2.4 : 1.35} vectorEffect="non-scaling-stroke"/>
                </svg>
                <svg className="leader" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <line x1="0" x2="100" y1={y(last.score).toFixed(4)} y2={group.labels[row].toFixed(4)}
                    stroke="currentColor" vectorEffect="non-scaling-stroke"/>
                </svg>
                <button className="modelName" style={{top:position(group.labels[row])}}
                  aria-pressed={model === line.model}
                  onClick={() => {clearPoint(); setModel(model === line.model ? null : line.model);}}>
                  <span>{line.name}</span>
                </button>
                {line.points.map(({score, tokens}, j) => {
                  const pressed = pinned?.line === i && pinned.index === j;
                  const point = {line:i, index:j};
                  return <button key={tokens} className="point" data-point={i+"-"+j} disabled={!enabled}
                    tabIndex={cursor.line === i && cursor.index === j ? 0 : -1}
                    aria-label={[line.name,group.name,pct(score),tokenText(tokens)].join(" · ")}
                    aria-pressed={pressed} style={{left:position(x(j)),top:position(y(score))}}
                    onPointerEnter={e => {if (e.pointerType === "mouse") setHover(point);}}
                    onPointerLeave={() => setHover(null)}
                    onFocus={e => {if (e.currentTarget.matches(":focus-visible")) setHover(point);}}
                    onBlur={() => setHover(null)}
                    onKeyDown={e => navigate(e, point)}
                    onClick={() => {setHover(null); setPinned(pressed ? null : point);}}/>
                })}
              </div>;
            })}
          </div>
        </div>)}
      </div>
      <div className="chartHelp">
        <span>Select a model or task to highlight it. Tap a point for its score and token count.</span>
        <button disabled={model === null && task === null && !pinned} onClick={reset}>Reset</button>
      </div>
    </figure>
  </section>;
}
