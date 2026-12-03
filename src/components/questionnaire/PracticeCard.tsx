import Image from "next/image";

export function PracticeCard({ practice }: { practice: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-sb-line bg-sb-white p-5">
      <Image src="/brand/motifs/icon-loop.svg" alt="" width={32} height={32} />
      <p className="m-0 leading-7">{practice}</p>
    </div>
  );
}
