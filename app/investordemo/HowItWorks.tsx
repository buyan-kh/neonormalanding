"use client";

import { useEffect, useRef, useState } from "react";

const steps = [
  ["Ask","Is there a pattern in the readings?","In trial 28, an agent has 12 credits to decide whether the scanner readings follow a rule or come from random noise.","07-task"],
  ["Predict","Make a prediction","If a rule explains the readings, scanning the same plate again should give a similar number.","06-records"],
  ["Choose","Change one decision","The agent first scanned plate N01 twice. In the replay, we switch the second scan to N03 and let the agent choose what comes next.","03-work"],
  ["Run","Check the same plate three times","The agent picks plate N04. Scanner A reads 1, scanner B reads 5, then scanner A reads 1 again.","02-samples"],
  ["Verify","Check the gap","Normal scanner error explains a gap of up to one point. These readings differ by four.","04-grade"],
  ["Learn","Revise the answer","In the original run the agent held back. With the new evidence it correctly identifies random noise.","08-score"],
];

const holdAfterDrawing = 1000;

export function HowItWorks(){
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const loop = useRef<HTMLElement>(null);
  const pulse = useRef<SVGGElement>(null);
  const drawing = useRef<HTMLObjectElement>(null);
  const animations = useRef<Animation[]>([]);
  const running = useRef(false);
  const showComplete = useRef(false);
  const playing = visible && !paused;

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    function sync() { setVisible(inView && !document.hidden); }
    function preference() { setPaused(motion.matches); }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.25;
      sync();
    }, {threshold: 0.25});
    preference();
    observer.observe(loop.current!);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", preference);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", preference);
    };
  }, []);

  useEffect(() => {
    running.current = playing;
    for (const animation of animations.current) {
      // Playing a finished stroke would restart it after a pause.
      if (animation.playState === "finished") continue;
      if (playing) animation.play();
      else animation.pause();
    }
  }, [playing]);

  useEffect(() => {
    const image = drawing.current!;
    const line = pulse.current!;
    let sweep: Animation | undefined;

    function start() {
      if (sweep) return;
      const strokes = image.contentDocument?.getAnimations() ?? [];
      // Ignore decorative animations that repeat after the illustration is complete.
      const durations = strokes.map(a => Number(a.effect?.getComputedTiming().endTime));
      const drawingTime = Math.max(0, ...durations.filter(Number.isFinite));
      sweep = line.animate(
        [{transform: "rotate(0deg)"}, {transform: "rotate(60deg)"}],
        {duration: drawingTime + holdAfterDrawing, fill: "forwards"},
      );
      animations.current = [...strokes, sweep];
      for (const animation of animations.current) {
        animation.currentTime = showComplete.current && animation !== sweep ? drawingTime : 0;
        if (!running.current) animation.pause();
      }
      sweep.onfinish = () => {
        showComplete.current = false;
        setStep(i => (i + 1) % steps.length);
      };
    }

    image.addEventListener("load", start);
    image.addEventListener("error", start);
    // The first illustration can already be loaded when React hydrates the page.
    if (image.contentDocument?.documentElement.localName === "svg") start();
    return () => {
      image.removeEventListener("load", start);
      image.removeEventListener("error", start);
      if (sweep) {
        sweep.onfinish = null;
        sweep.cancel();
      }
      animations.current = [];
    };
  }, [step]);

  function choose(index: number) {
    // A manual step should still show its illustration when autoplay is paused.
    showComplete.current = paused;
    setStep((index + steps.length) % steps.length);
  }

  return <section ref={loop} id="process" className="band loop" data-playing={playing}>
    <div>
      <h2>How it works</h2>
      <div className="explain" aria-live={playing ? "off" : "polite"} key={step}>
        <small>0{step+1} / 06</small>
        <h3>{steps[step][1]}</h3><p>{steps[step][2]}</p>
      </div>
      <div className="stepNav">
        <button onClick={()=>choose(step-1)} aria-label="Previous step">←</button>
        <button onClick={()=>setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
        <button onClick={()=>choose(step+1)}>{steps[(step+1)%6][0]} →</button>
      </div>
    </div>
    <div className="cycle">
      <svg viewBox="0 0 420 336" aria-hidden="true" fill="none">
        <g transform="translate(210 168)">
          <g className="filaments">
          {Array.from({length:22},(_,i)=>
            <ellipse key={i} rx="151" ry="114" transform={`rotate(${i*8.18})`} stroke={i%3?"#88b9ef":"#548cd1"} strokeWidth=".76" opacity=".48"/>
          )}
          </g>
          {[30,90,150,210,270,330].map(angle=><path key={angle} d="M-4 -137L2 -133L-4 -129" transform={`rotate(${angle})`} stroke="#184c8b" strokeWidth="1.6"/>)}
          <circle r="133" stroke="#548cd1" strokeDasharray="1 6"/>
          <g transform={`rotate(${step*60})`}>
            <g ref={pulse}>
              <path d="M-67 -114.9 A133 133 0 0 1 0 -133" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round"/>
              <circle cy="-133" r="3.5" fill="var(--accent)" stroke="#fff"/>
            </g>
          </g>
        </g>
      </svg>
      <div className="core" key={step} aria-hidden="true">
        <object ref={drawing} type="image/svg+xml" data={`/line/${steps[step][3]}.svg`}
          className="science-spot" tabIndex={-1} />
      </div>
      {steps.map(([name],i)=>{
        const [left,top]=[[50,10],[81,30],[81,70],[50,90],[19,70],[19,30]][i];
        return <button key={name} style={{left:left+"%",top:top+"%"}} aria-pressed={i===step} onClick={()=>choose(i)}>
          <span>0{i+1}</span> {name}
        </button>;
      })}
    </div>
  </section>
}
