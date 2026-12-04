import { Skeleton } from "@heroui/react/skeleton";

// The header, the filters and a card of rows while the page's read is in flight.
export default function Loading() {
  return (
    <>
      <div className="mb-6 flex flex-col gap-2.5">
        <Skeleton className="h-3.5 w-44 rounded" />
        <Skeleton className="h-10 w-80 max-w-full rounded" />
        <Skeleton className="h-4 w-[560px] max-w-full rounded" />
      </div>
      <div className="mb-5 flex flex-wrap gap-3">
        <Skeleton className="h-11 w-60 rounded-[10px]" />
        <Skeleton className="h-11 w-40 rounded-full" />
        <Skeleton className="h-11 w-40 rounded-full" />
      </div>
      <Skeleton className="h-72 w-full rounded-card" />
    </>
  );
}
