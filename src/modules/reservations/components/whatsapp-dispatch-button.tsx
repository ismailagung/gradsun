"use client";

import { MessageSquare } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/common/components/ui/button";

interface WhatsAppDispatchButtonProps {
  bookingCode: string;
  clientName: string;
  grandTotal: number;
  dpAmount?: number;
  adminPhone?: string;
  paymentStatus?: string;
}

export function WhatsAppDispatchButton({
  bookingCode,
  clientName,
  grandTotal,
  dpAmount,
  adminPhone,
  paymentStatus,
}: WhatsAppDispatchButtonProps) {
  const t = useTranslations("invoice");

  const formattedTotal = new Intl.NumberFormat("id-ID").format(grandTotal);
  const formattedDp = dpAmount ? new Intl.NumberFormat("id-ID").format(dpAmount) : "";

  const isUnpaid = paymentStatus === "UNPAID" || !paymentStatus;

  const message =
    isUnpaid && formattedDp
      ? t("whatsAppDpTemplate", {
          code: bookingCode,
          name: clientName,
          dp: formattedDp,
        })
      : t("whatsAppTemplate", {
          code: bookingCode,
          name: clientName,
          total: formattedTotal,
        });

  const handleDispatch = () => {
    let cleanPhone = (adminPhone || "6281234567890").replace(/\D/g, "");
    if (cleanPhone.startsWith("0")) {
      cleanPhone = `62${cleanPhone.slice(1)}`;
    }
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Button
      type="button"
      onClick={handleDispatch}
      className="w-full sm:w-auto h-8 gap-2 text-xs font-medium"
      size="default"
    >
      <MessageSquare className="size-3.5" />
      <span>{t("confirmViaWhatsApp")}</span>
    </Button>
  );
}
