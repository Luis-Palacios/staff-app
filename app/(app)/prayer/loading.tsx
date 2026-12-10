import { Skeleton } from "@heroui/react/skeleton";

// The header, the tabs and a few rows while the first read is in flight.
export default function Loading() {
  return (
    <>
      <div className="mb-6 flex flex-col gap-2.5">
        <Skeleton className="h-3.5 w-44 rounded" />
        <Skeleton className="h-10 w-60 max-w-full rounded" />
        <Skeleton className="h-4 w-[520px] max-w-full rounded" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-[42px] w-[480px] max-w-full rounded-[10px]" />
        <div className="flex flex-col gap-px overflow-hidden rounded-card border border-border">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-[88px] w-full rounded-none" />
          ))}
        </div>
      </div>
    </>
  );
}
