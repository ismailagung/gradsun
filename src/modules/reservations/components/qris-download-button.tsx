"use client";

import { cn } from "cn";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/common/components/ui/button";
import { downloadQrisImage } from "../services/qris-download";

interface QrisDownloadButtonProps {
  qrisImageUrl: string;
  bookingCode?: string;
  label: string;
  className?: string;
}

/**
 * Renders a compact download trigger for an active QRIS payment barcode on client invoices.
 */
export function QrisDownloadButton({
  qrisImageUrl,
  bookingCode,
  label,
  className,
}: QrisDownloadButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (isDownloading || !qrisImageUrl) {
      return;
    }

    setIsDownloading(true);
    try {
      await downloadQrisImage(qrisImageUrl, bookingCode);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isDownloading}
      onClick={handleDownload}
      className={cn("h-8 gap-1.5 text-xs print:hidden", className)}
    >
      {isDownloading ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Download className="size-3.5" />
      )}
      <span>{label}</span>
    </Button>
  );
}
