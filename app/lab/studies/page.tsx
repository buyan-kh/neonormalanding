import Link from "next/link";
import { Logo } from "@/components/Logo";
import { MolecularStudy } from "@/components/MolecularStudy";
import { publishedStudies } from "@/lib/studies";

export const metadata = {
  title: "Molecular studies · Norma Lab",
  description: "What Neo Norma found when comparing published molecular measurements.",
};

export default function Studies() {
  return (
    <div className="mx-auto w-[90%] max-w-[980px]">
      <header className="flex items-center justify-between border-b border-[#e0e4e6] py-6">
        <Link href="/" className="flex items-center gap-1.5 text-[22px] font-medium tracking-[-.04em]">
          <Logo size={30} />Neo Norma
        </Link>
        <a className="text-sm hover:underline" href="/lab">Norma Lab →</a>
      </header>
      <main id="content" className="border-b border-[#e0e4e6]">
        <h1 className="py-8 text-[34px] leading-tight tracking-[-.045em] md:text-[43px]">Molecular studies</h1>
        {publishedStudies.map((study) => <MolecularStudy key={study.href} study={study} />)}
        {!publishedStudies.length && <p className="pb-8">No studies published yet.</p>}
      </main>
    </div>
  );
}
