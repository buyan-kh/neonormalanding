import Image from "next/image";

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <Image
      src="/lab/mark.svg"
      alt=""
      width={size}
      height={size}
      className="shrink-0"
      unoptimized
      loading="eager"
    />
  );
}
