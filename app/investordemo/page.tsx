import { Benchmarks } from "./Benchmarks";
import { MolecularStudy } from "@/components/MolecularStudy";
import { publishedStudies } from "@/lib/studies";
import { Workcell } from "./Workcell";
import { Campus } from "./Campus";
import { Stack, Trace } from "./Diagrams";
import type { Metadata } from "next";

import { Header } from "./Header";
import { CONTACT_EMAIL, CALENDLY_URL } from "@/lib/contact";
import { Logo } from "@/components/Logo";
import { HowItWorks } from "./HowItWorks";
import "./investordemo.css";
import "./motion.css";
import "./lab.css";

export const metadata: Metadata = {
  title: "Neo Norma | Investor Demo",
  description: "Verifiable scientific environments for AI training and evaluation.",
  robots: { index: false, follow: false },
};

const examples = [
  {
    name: "Experiment selection",
    question: "Which strategy made the most of its scan budget?",
    result: "Each scan cost 2 or 3 credits out of 12. Solo chose scans for the information they could give. Council added extra checks. Solo solved 266 of 280 cases and Council solved 242.",
    link: "Compare all 5 strategies",
    href: "/lab#results",
  },
  {
    name: "Noise detection",
    question: "Can one different scan change the answer?",
    result: "In trial 28, the Council program was unsure. We changed its second scan and let it choose the rest. This time it correctly identified random noise.",
    link: "Replay both versions of trial 28",
    href: "/lab?mode=Council&task=Noise%20discrimination&block=28",
  },
  {
    name: "Model training",
    question: "Do past mistakes help a model learn?",
    result: "A separate simulation uses tiles instead of plates. On new tiles, the model that learned from past mistakes made smaller errors than the model that tried random changes in 29 of 32 cases.",
    link: "Compare prediction errors",
    href: "/lab/training.html#study",
  },
  {
    name: "Scanner diagnosis",
    question: "Can four scans reveal a reversed setting?",
    result: "In the scanner simulation, programs choose from 24 tiles. Across 32,768 simulated scanners, choosing tiles based on earlier readings gave 99.3% correct diagnoses. Random choices reached 96.6%.",
    link: "Compare 4 scanning strategies",
    href: "/lab/field.html#study",
  },
];

export default function InvestorDemo() {
  return (
    <div className="investor-demo">
      <Header />
      <main id="content" className="wrap">
        <section className="campus">
          <Campus />
          <div className="statement">
            <h1>Training AI to do<br />real science.</h1>
            <p>We train AI to choose the next experiment and learn from the results.</p>
            <div className="actions">
              <a href="#benchmarks">Evaluations</a>
              <a href="/lab">Explore the lab</a>
            </div>
          </div>
        </section>

        <Workcell />
        <MolecularStudy study={publishedStudies[0]} latest />
        <Benchmarks />
        <HowItWorks />
        <section id="examples" className="examples">
          <div className="row-heading">
            <h2>Example tests</h2>
            <small>Recorded runs in Norma Lab</small>
          </div>
          <div className="test-grid">
            {examples.map(({name, question, result, link, href}, i) => (
              <details key={name}>
                <summary>
                  <Trace index={i} />
                  <span><small>{name}</small>{question}</span>
                </summary>
                <p>{result}</p>
                <a href={href}>{link} →</a>
              </details>
            ))}
          </div>
        </section>
        <section className="spread" id="vision">
          <Stack />
          <div>
            <h2>Is the new version worth using?</h2>
            <p>An AI flags six predictions out of 30 for review. An update changes which six it picks. To see which version catches more mistakes, we check the predictions only one version flagged.</p>
            <p>We tried a rule that lets us stop checking sooner. Across 4,096 simulations with more unfamiliar cases, we used <strong>46% fewer checks</strong> to decide whether to switch.</p>
            <p>We approved 45 fewer harmful updates, but we also turned down 57 more useful ones.</p>
            <details>
              <summary>How we tested the decision</summary>
              <p>We tested 8,192 proposed changes in all. The figures above come from the harder half, where unfamiliar cases became more common. We counted a change as helpful if it would catch more serious errors on future predictions.</p>
              <p>Each check revealed whether one prediction was wrong. The average fell from 273 checks per decision to 148. Of 1,629 changes the new rule approved, 139 made things worse (8.53%). It kept 1,490 of the 2,074 useful changes (71.84%).</p>
              <p>With the original rule, we caught slightly more errors overall. We haven’t tested the new rule on real lab results.</p>
            </details>
          </div>
        </section>
        <div id="brief">
          <details className="brief">
            <summary>Investor brief</summary>
        <section className="section"><div className="section-heading"><span className="label">01 / Business model</span><h2>How we could fund the research</h2></div>
          <p className="footnote">We’re exploring whether AI teams would pay to test how their models choose experiments. We’re still building the tests.</p></section>

        <section className="section"><div className="section-heading"><span className="label">02 / Market</span><h2>A big market.<br />A focused start.</h2></div><div className="market-grid"><div><span className="label">BROADER MARKET / 2025</span><strong>$37B</strong><p>Estimated spending by businesses on generative AI in 2025. <a href="https://menlovc.com/perspective/2025-the-state-of-generative-AI-in-the-enterprise/">Menlo Ventures ↗</a></p></div><div><span className="label">RESEARCH QUESTION</span><p>How much of that demand extends to evaluating scientific decisions? We don’t know yet.</p></div></div></section>

        <section className="section roadmap"><div className="section-heading"><span className="label">03 / What comes next</span><h2>More science.<br />Harder problems.</h2></div><div className="roadmap-grid"><div><span className="label">NOW</span><p>Tests that software can score automatically.</p></div><div><span className="label">NEXT</span><p>Longer problems and more partners with real data.</p></div><div><span className="label">LONG TERM</span><p>A library of tests covering many areas of science.</p></div></div></section>
          </details>
        </div>
        <section className="reach" id="contact">
          <h2>Get in touch</h2>
          <div><h3>Research collaborations</h3><p>Have a scientific problem with an answer we can check?</p>
            <div className="actions"><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></div></div>
          <div><h3>AI teams</h3><p>Discuss how to test your model on scientific decisions.</p>
            <div className="actions"><a href={CALENDLY_URL}>Schedule a call</a></div></div>
        </section>
      </main>
      <footer className="footer">
        <div className="wrap footer-inner">
          <a className="brand" href="#content"><Logo size={21}/>Neo Norma</a>
          <a href="#examples">Tests</a><a href="#process">How it works</a>
          <a href="#benchmarks">Evaluations</a><a href="#contact">Contact</a>
          <span>© 2026 Neo Norma</span>
        </div>
        <div className="signal" aria-hidden="true">{Array.from({length:240},(_,i)=>
          <i key={i} style={{height:Math.round(22+35*(1+Math.sin(i*23.2)*Math.cos(i*.08)))+"%",animationDelay:-(i%17)*.14+"s"}}/>
        )}</div>
      </footer>
    </div>
  );
}
