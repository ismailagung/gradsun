import { Loader2 } from "lucide-react";
import { Skeleton } from "@/common/components/ui/skeleton";

const HOME_CARDS = ["home-card-1", "home-card-2", "home-card-3"] as const;
const GALLERY_TILES = [
  "gallery-tile-1",
  "gallery-tile-2",
  "gallery-tile-3",
  "gallery-tile-4",
  "gallery-tile-5",
  "gallery-tile-6",
] as const;
const PACKAGE_CARDS = ["pkg-card-1", "pkg-card-2", "pkg-card-3"] as const;
const ADMIN_STATS = ["stat-1", "stat-2", "stat-3", "stat-4"] as const;
const ADMIN_ROWS = ["row-1", "row-2", "row-3", "row-4", "row-5"] as const;

function RouteSpinnerIndicator() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center py-2">
      <div className="inline-flex size-8 items-center justify-center rounded-full border border-border/60 bg-background/90 shadow-xs">
        <Loader2 className="size-4 animate-spin text-primary" />
      </div>
    </div>
  );
}

/**
 * Streaming skeleton for the landing page while server sections resolve.
 */
export function HomeLoadingSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-12 pb-16">
      <section className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <Skeleton className="h-6 w-40 rounded-full" />
            <Skeleton className="h-12 w-full max-w-xl" />
            <Skeleton className="h-12 w-4/5 max-w-lg" />
            <Skeleton className="h-5 w-full max-w-md" />
            <div className="flex gap-3 pt-2">
              <Skeleton className="h-11 w-40 rounded-full" />
              <Skeleton className="h-11 w-36 rounded-full" />
            </div>
          </div>
          <div className="lg:col-span-6">
            <Skeleton className="aspect-4/3 w-full rounded-3xl" />
          </div>
        </div>
      </section>

      <RouteSpinnerIndicator />

      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOME_CARDS.map((key) => (
            <div key={key} className="space-y-3 rounded-2xl border border-border/50 p-4">
              <Skeleton className="aspect-4/3 w-full rounded-xl" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/**
 * Streaming skeleton for the packages & reservation stepper page.
 */
export function PackagesLoadingSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <Skeleton className="h-6 w-36 rounded-full" />
        <Skeleton className="h-10 w-72 sm:w-96" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>

      <RouteSpinnerIndicator />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {PACKAGE_CARDS.map((key) => (
          <div key={key} className="space-y-4 rounded-2xl border border-border/60 p-5">
            <Skeleton className="aspect-4/3 w-full rounded-xl" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-5 w-1/3" />
            <div className="space-y-2 pt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-10 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Streaming skeleton for the curated portfolio gallery page.
 */
export function GalleryLoadingSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="space-y-3">
        <Skeleton className="h-6 w-40 rounded-full" />
        <Skeleton className="h-10 w-64 sm:w-80" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
        <RouteSpinnerIndicator />
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {GALLERY_TILES.map((key) => (
          <Skeleton key={key} className="aspect-4/3 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

/**
 * Streaming skeleton for the order tracker lookup page.
 */
export function TrackOrderLoadingSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="space-y-3 text-center">
        <Skeleton className="mx-auto h-6 w-36 rounded-full" />
        <Skeleton className="mx-auto h-9 w-64 sm:w-80" />
        <Skeleton className="mx-auto h-4 w-full max-w-md" />
      </div>

      <RouteSpinnerIndicator />

      <div className="space-y-4 rounded-2xl border border-border/60 p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <Skeleton className="h-10 w-full rounded-lg sm:w-44" />
      </div>
    </div>
  );
}

/**
 * Streaming skeleton rendered inside AdminShell across all admin dashboard sub-routes.
 */
export function AdminLoadingSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48 sm:w-64" />
          <Skeleton className="h-4 w-64 sm:w-96" />
        </div>
        <RouteSpinnerIndicator />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {ADMIN_STATS.map((key) => (
          <div key={key} className="space-y-2 rounded-xl border border-border/60 p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-20" />
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-xl border border-border/60 p-4">
        <Skeleton className="h-8 w-full max-w-sm" />
        {ADMIN_ROWS.map((key) => (
          <Skeleton key={key} className="h-11 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}
