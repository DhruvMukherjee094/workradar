import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="grid gap-6" aria-label="Loading WorkRadar content">
      <Skeleton className="h-11 w-56" />
      <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-56" /><Skeleton className="h-56" /></div>
      <Skeleton className="h-52" />
      <Skeleton className="h-44" />
    </div>
  );
}
