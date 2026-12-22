"use client";

import { useState } from "react";
import { Spot } from "./Spot";

const steps = [
  ["Ask","Start with a question","Do drugs A and C work better together? We give the AI earlier results and a limited number of tests.","07-task"],
  ["Predict","Write down the prediction","If 80% of cells survive A and 70% survive C, we’d expect 56% to survive both if the drugs act independently.","06-records"],
  ["Choose","Pick the next test","Should we try a new pair or double-check an earlier result? The AI explains what it could learn from each choice.","03-work"],
  ["Run","Send the samples to the reader","The robot moves the plate into place. The scanner reads the samples twice so we can check whether the numbers agree.","02-samples"],
  ["Verify","Look for disagreement","The first reading shows 30% survival. The second shows 58%. That gap is too large to trust either reading, so the robots repeat the test.","04-grade"],
  ["Learn","Use the repeat to decide","The repeat gives 54% and 56%. Both are close to the original prediction of 56%. The AI can now move on to a different pair.","08-score"],
];

export function HowItWorks(){
  const [step,setStep]=useState(0);
  return <section id="process" className="band loop">
    <div>
      <h2>How it works</h2>
      <div className="explain" aria-live="polite" key={step}>
        <small>0{step+1} / 06</small>
        <h3>{steps[step][1]}</h3><p>{steps[step][2]}</p>
      </div>
      <div className="stepNav">
        <button onClick={()=>setStep((step+5)%6)} aria-label="Previous step">←</button>
        <button onClick={()=>setStep((step+1)%6)}>{steps[(step+1)%6][0]} →</button>
      </div>
    </div>
    <div className="cycle">
      <svg viewBox="0 0 420 336" aria-hidden="true" fill="none">
        <g transform="translate(210 168)">
          <g className="filaments">
          {Array.from({length:22},(_,i)=>
            <ellipse key={i} rx="151" ry="114" transform={`rotate(${i*8.18})`} stroke={i%3?"#7ab9bc":"#699bc9"} strokeWidth=".76" opacity=".48"/>
          )}
          </g>
          {[30,90,150,210,270,330].map(angle=><path key={angle} d="M-4 -137L2 -133L-4 -129" transform={`rotate(${angle})`} stroke="#086c62" strokeWidth="1.6"/>)}
          <circle r="133" stroke="#18857d" strokeDasharray="1 6"/>
          <circle className="pulse" r="133" stroke="#01897f" strokeWidth="2.4" strokeDasharray="61 774.66" strokeLinecap="round"/>
          <circle className="pulse" r="133" stroke="#ec7246" strokeWidth="5" strokeDasharray=".1 835.56" strokeDashoffset="-60" strokeLinecap="round"/>
          <g style={{transform:`rotate(${step*60}deg)`}} className="arc">
            <path d="M-65 -115.9 A133 133 0 0 1 65 -115.9" stroke="#006d64" strokeWidth="1.6"/>
          </g>
        </g>
      </svg>
      <div className="core" key={step}><Spot name={steps[step][3]}/></div>
      {steps.map(([name],i)=>{
        const [left,top]=[[50,10],[81,30],[81,70],[50,90],[19,70],[19,30]][i];
        return <button key={name} style={{left:left+"%",top:top+"%"}} aria-pressed={i===step} onClick={()=>setStep(i)}>
          <span>0{i+1}</span> {name}
        </button>;
      })}
    </div>
  </section>
}
