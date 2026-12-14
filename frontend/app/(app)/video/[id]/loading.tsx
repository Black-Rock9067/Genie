import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading video">
      <Skeleton className="h-9 w-2/3" />
      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4"><Skeleton className="aspect-video w-full rounded-xl" /><Skeleton className="h-44 w-full rounded-xl" /></div>
        <div className="space-y-4"><Skeleton className="h-11 w-full" /><Skeleton className="h-96 w-full rounded-xl" /></div>
      </div>
    </div>
  );
}
