import { Skeleton } from "@heroui/react/skeleton";

// The header, the controls, the totals and two cards while the page's read is in flight.
export default function Loading() {
  return (
    <>
      <div className="mb-6 flex flex-col gap-2.5">
        <Skeleton className="h-3.5 w-44 rounded" />
        <Skeleton className="h-10 w-80 max-w-full rounded" />
        <Skeleton className="h-4 w-[560px] max-w-full rounded" />
      </div>
      <div className="mb-6 flex flex-wrap gap-3">
        <Skeleton className="h-11 w-60 rounded-control" />
        <Skeleton className="h-11 w-80 max-w-full rounded-full" />
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="h-28 rounded-card" />
      </div>
      <Skeleton className="mb-4 h-72 w-full rounded-card" />
      <Skeleton className="h-72 w-full rounded-card" />
    </>
  );
}
