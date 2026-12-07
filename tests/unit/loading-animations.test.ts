import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf-8");
}

describe("Route Loading Animations & Instant Navigation Feedback (TDD)", () => {
  it("provides a global NavigationProgress bar wired in RootLayout using design tokens", () => {
    const progressPath = path.join(ROOT, "src/common/components/shared/navigation-progress.tsx");
    expect(fs.existsSync(progressPath)).toBe(true);

    const progressContent = readRepoFile("src/common/components/shared/navigation-progress.tsx");
    expect(progressContent).toContain("usePathname");
    expect(progressContent).toContain("bg-primary");
    expect(progressContent).toContain("fixed top-0");

    const layoutContent = readRepoFile("src/app/layout.tsx");
    expect(layoutContent).toContain("NavigationProgress");
  });

  it("provides streaming loading.tsx skeletons for Home, Packages, Gallery, Track Order, and Admin routes", () => {
    const routeLoadingEntries = [
      { routeFile: "src/app/loading.tsx", componentName: "HomeLoadingSkeleton" },
      { routeFile: "src/app/packages/loading.tsx", componentName: "PackagesLoadingSkeleton" },
      { routeFile: "src/app/gallery/loading.tsx", componentName: "GalleryLoadingSkeleton" },
      { routeFile: "src/app/track-order/loading.tsx", componentName: "TrackOrderLoadingSkeleton" },
      { routeFile: "src/app/admin/loading.tsx", componentName: "AdminLoadingSkeleton" },
    ];

    const sharedSkeletonPath = path.join(
      ROOT,
      "src/common/components/shared/page-loading-skeleton.tsx",
    );
    expect(fs.existsSync(sharedSkeletonPath)).toBe(true);

    const sharedSkeletonContent = readRepoFile(
      "src/common/components/shared/page-loading-skeleton.tsx",
    );
    expect(sharedSkeletonContent).toContain("Skeleton");

    for (const entry of routeLoadingEntries) {
      const fullPath = path.join(ROOT, entry.routeFile);
      expect(fs.existsSync(fullPath)).toBe(true);
      expect(readRepoFile(entry.routeFile)).toContain(entry.componentName);
      expect(sharedSkeletonContent).toContain(`export function ${entry.componentName}`);
    }
  });

  it("enables optimizePackageImports in next.config.ts and Turbopack dev script in package.json", () => {
    const nextConfigContent = readRepoFile("next.config.ts");
    expect(nextConfigContent).toContain("optimizePackageImports");
    expect(nextConfigContent).toContain("lucide-react");

    const pkg = JSON.parse(readRepoFile("package.json")) as {
      scripts?: Record<string, string>;
    };
    expect(pkg.scripts?.dev).toContain("--turbopack");
  });
});
