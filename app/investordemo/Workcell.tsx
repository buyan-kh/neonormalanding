export function Workcell() {
  return (
    <section className="band wetlab" id="wetlab">
      <div>
        <small>Simulated wet lab</small>
        <h2>Inside the robotic lab</h2>
        <p>A robot checks the label on a plate and slides it under eight tips. They fill 48 small cups, one row at a time.</p>
        <p>The scanner reads the plate twice. In this example, both readings match, so the gripper moves the plate into storage.</p>
      </div>
      <iframe title="Robots load, fill, scan and store a sample plate" src="/wetlab/index.html" loading="lazy" />
    </section>
  );
}
