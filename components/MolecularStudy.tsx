import type { Study } from "@/lib/studies";
import "./molecular-study.css";

export function MolecularStudy({ study, latest = false }: { study?: Study; latest?: boolean }) {
  if (!study) return null;
  const { dots } = study;
  return (
    <a className="study-line" href={study.href}>
      {dots && (
        <span className="cells" aria-hidden="true">
          {Object.entries(dots).map(([group, count]) =>
            Array.from({ length: count }, (_, i) => <i className={group} key={group + i} />)
          )}
        </span>
      )}
      <span className="finding">
        <small>{latest ? "Latest molecular study" : study.title} · {study.source}</small>
        {study.finding}
      </span>
      <span className="read">Explore the study →</span>
    </a>
  );
}
