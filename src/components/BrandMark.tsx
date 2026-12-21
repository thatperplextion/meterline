/** Meterline logo mark: four scale bars on a signal tile. */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`grid h-8 w-8 shrink-0 grid-cols-4 items-end gap-[2px] rounded-[2px] bg-signal p-[5px] ${className}`}
      aria-hidden="true"
    >
      <span className="block h-[7px] w-full bg-ink" />
      <span className="block h-[17px] w-full bg-ink" />
      <span className="block h-[4px] w-full bg-ink" />
      <span className="block h-[12px] w-full bg-ink" />
    </span>
  );
}
