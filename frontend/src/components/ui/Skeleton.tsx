import { cn } from "@/utils/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-[#ebe6dc]", className)} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-56" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }, (_, index) => <Skeleton key={index} className="h-14" />)}
    </div>
  );
}

export function FullScreenLoader({ message = "A carregar..." }: { message?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-6">
      <div className="max-w-sm text-center">
        <img src="/logo-mark.png" alt="" className="mx-auto h-20 w-20 rounded-full" />
        <p className="mt-4 text-sm font-semibold text-muted">{message}</p>
      </div>
    </div>
  );
}
