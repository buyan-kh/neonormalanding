import Image from "next/image";

export function Spot({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="science-spot">
      <Image src={`/line/${name}.svg`} alt="" unoptimized fill />
    </span>
  );
}
