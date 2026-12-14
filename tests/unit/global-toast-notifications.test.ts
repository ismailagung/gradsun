import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf-8");
}

describe("Global Top-Right Action Toast Notifications (TDD)", () => {
  it("exposes shadcn-style Sonner Toaster fixed at top-right and mounts it in RootLayout", () => {
    const sonnerPath = path.join(ROOT, "src/common/components/ui/sonner.tsx");
    expect(fs.existsSync(sonnerPath)).toBe(true);

    const sonnerSource = readSource("src/common/components/ui/sonner.tsx");
    expect(sonnerSource).toContain('from "sonner"');
    expect(sonnerSource).toContain('position="top-right"');

    const layoutSource = readSource("src/app/layout.tsx");
    expect(layoutSource).toContain("Toaster");
    expect(layoutSource).toContain("<Toaster />");
  });

  it("emits sonner toast.success and toast.error across every client action handler", () => {
    const actionComponents = [
      "src/modules/reservations/components/admin-bookings-manager.tsx",
      "src/modules/reservations/components/admin-customers-manager.tsx",
      "src/modules/reservations/components/packages-booking-flow.tsx",
      "src/modules/reservations/components/payment-proof-upload.tsx",
      "src/modules/schedules/components/admin-calendar-manager.tsx",
      "src/modules/schedules/components/manual-booking-dialog.tsx",
      "src/modules/packages/components/admin-packages-manager.tsx",
      "src/modules/galleries/components/admin-galleries-manager.tsx",
      "src/modules/galleries/components/proofing-grid.tsx",
      "src/modules/testimonials/components/admin-testimonials-manager.tsx",
      "src/modules/testimonials/components/testimonial-submission-form.tsx",
      "src/modules/settings/components/general-settings-manager.tsx",
      "src/modules/content/components/cms-home-editor.tsx",
      "src/modules/content/components/cms-gallery-editor.tsx",
      "src/modules/content/components/cms-packages-editor.tsx",
      "src/modules/content/components/image-uploader-field.tsx",
      "src/modules/auth/components/password-management-form.tsx",
      "src/common/components/login-form.tsx",
    ];

    for (const file of actionComponents) {
      const content = readSource(file);
      expect(content, `${file} should import toast from sonner`).toContain('from "sonner"');
      expect(content, `${file} should emit toast.success`).toContain("toast.success");
      expect(content, `${file} should emit toast.error`).toContain("toast.error");
    }
  });

  it("has matching en-US and id-ID translation keys for new toast messages", () => {
    const enMessages = JSON.parse(readSource("messages/en-US.json")) as Record<
      string,
      Record<string, string>
    >;
    const idMessages = JSON.parse(readSource("messages/id-ID.json")) as Record<
      string,
      Record<string, string>
    >;

    const expectedKeys: [string, string][] = [
      ["adminCms", "saveSuccess"],
      ["adminCms", "msgUploadSuccess"],
      ["adminPackages", "saveSuccess"],
      ["adminPackages", "deleteSuccess"],
      ["adminPackages", "actionError"],
      ["adminCalendar", "manualCreatedSuccess"],
      ["packagesPage", "bookingSuccess"],
      ["gallery", "selectionError"],
      ["adminGalleries", "uploadSuccess"],
      ["adminGalleries", "uploadError"],
      ["adminBookings", "actionFailedError"],
      ["auth", "loginSuccess"],
    ];

    for (const [namespace, key] of expectedKeys) {
      expect(enMessages[namespace]?.[key], `Missing en-US ${namespace}.${key}`).toBeTruthy();
      expect(idMessages[namespace]?.[key], `Missing id-ID ${namespace}.${key}`).toBeTruthy();
    }
  });
});
