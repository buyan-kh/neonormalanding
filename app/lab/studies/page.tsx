import { Header } from "@/app/investordemo/Header";
import { MolecularStudy } from "@/components/MolecularStudy";
import { publishedStudies } from "@/lib/studies";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Molecular studies · Norma Lab",
  description: "What Neo Norma found when comparing published molecular measurements.",
};

export default function Studies() {
  return (
    <>
      <Header inLab />
      <nav className="lab-tabs" aria-label="Norma Lab">
        <a href="/lab">Optical lab</a>
        <a href="/lab/studies" aria-current="page">Molecules</a>
        <a href="/lab/training.html">Training</a>
        <a href="/lab/field.html">Scanner<span className="extra"> test</span></a>
      </nav>
      <main id="content" className="mx-auto w-[90%] max-w-[980px] border-y border-[#e0e4e6] max-[761px]:w-[calc(100%-36px)]">
        <h1 className="py-8 text-[34px] leading-tight tracking-[-.045em] md:text-[43px]">Molecular studies</h1>
        {publishedStudies.map((study) => <MolecularStudy key={study.href} study={study} />)}
        {!publishedStudies.length && <p className="pb-8">No studies published yet.</p>}
      </main>
    </>
  );
}
