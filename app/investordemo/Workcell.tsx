export function Workcell() {
  return (
    <section className="band lab-preview" aria-labelledby="robot-heading">
      <div>
        <small>Norma Lab · Simulated trial 28</small>
        <h2 id="robot-heading">One plate, three readings</h2>
        <p>The robot moves the same plate between two scanners. Their readings should differ by at most one point. Watch what happens on the second pass.</p>
        <a href="/lab?mode=Council&task=Noise%20discrimination&block=28&alternate=1">Replay all 5 scans in Norma Lab →</a>
      </div>
      <iframe title="Norma Lab robot replay of three scans of plate N04" src="/lab/preview.html" loading="lazy" />
    </section>
  );
}
