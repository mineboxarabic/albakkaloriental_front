import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-[1180px] px-4 py-5 pb-16 sm:px-6 sm:py-8">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <Skeleton className="mt-5 h-12 w-full rounded-xl" />
      <div className="mt-4 flex flex-col gap-px overflow-hidden rounded-xl border">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[72px] w-full rounded-none" />
        ))}
      </div>
    </main>
  );
}
