/* cspell:ignore endobj endstream startxref xref */
export interface InvoicePdfLineItem {
  name: string;
  quantity: number;
  unitPriceFormatted: string;
  subtotalFormatted: string;
}

export interface InvoicePdfLogoJpeg {
  bytes: Uint8Array;
  width: number;
  height: number;
}

export interface InvoicePdfSummaryRow {
  label: string;
  value: string;
  emphasis?: "strong" | "muted";
}

export interface InvoicePdfPayload {
  code: string;
  brandName: string;
  title: string;
  issueDateText: string;
  paymentStatusLabel: string;
  clientName: string;
  clientPhone: string;
  campusName?: string | null;
  instagramHandle?: string | null;
  sessionDateText: string;
  sessionTimeText: string;
  studioRoomText: string;
  clientLabel?: string;
  sessionDetailsLabel?: string;
  itemColLabel?: string;
  qtyColLabel?: string;
  unitPriceColLabel?: string;
  subtotalColLabel?: string;
  items: InvoicePdfLineItem[];
  grandTotalLabel: string;
  grandTotalFormatted: string;
  downPaymentLabel?: string;
  downPaymentFormatted?: string;
  remainingBalanceLabel?: string;
  remainingBalanceFormatted?: string;
  summaryRows?: InvoicePdfSummaryRow[];
  paymentInstructionsTitle?: string;
  bankLines?: string[];
  footerNote?: string;
  logoJpeg?: InvoicePdfLogoJpeg | null;
}

function sanitizeCodeForFilename(code: string): string {
  const sanitized = code
    .trim()
    .replace(/[^A-Za-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return sanitized || "Booking";
}

/**
 * Generates a clean, filesystem-safe PDF filename for an invoice code.
 */
export function buildInvoicePdfFilename(code: string): string {
  return `Invoice-${sanitizeCodeForFilename(code)}.pdf`;
}

/**
 * Generates a PDF filename for an admin remaining-balance invoice.
 */
export function buildBalanceInvoiceFilename(code: string): string {
  return `Invoice-Balance-${sanitizeCodeForFilename(code)}.pdf`;
}

/**
 * Generates a PDF filename for an admin full-settlement receipt.
 */
export function buildSettlementReceiptFilename(code: string): string {
  return `Settlement-Receipt-${sanitizeCodeForFilename(code)}.pdf`;
}

/**
 * Loads an image URL in the browser and flattens it onto a white JPEG canvas for PDF embedding.
 */
export async function loadLogoAsJpeg(src: string): Promise<InvoicePdfLogoJpeg | null> {
  if (typeof window === "undefined") return null;
  try {
    const img = new window.Image();
    img.crossOrigin = "anonymous";

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Logo load failed"));
      img.src = src;
    });

    const size = 160;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    const scale = Math.min(size / (img.naturalWidth || size), size / (img.naturalHeight || size));
    const drawW = (img.naturalWidth || size) * scale;
    const drawH = (img.naturalHeight || size) * scale;
    ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const base64 = dataUrl.split(",")[1];
    if (!base64) return null;

    const binaryStr = window.atob(base64);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i += 1) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    return { bytes, width: size, height: size };
  } catch {
    return null;
  }
}

/**
 * Triggers a browser file download from generated PDF bytes.
 */
export function triggerPdfDownload(bytes: Uint8Array<ArrayBuffer>, filename: string): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([bytes], { type: "application/pdf" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

function normalizePdfText(input: string): string {
  return input
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function escapePdfLiteral(input: string): string {
  return normalizePdfText(input).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  const factor = bold ? 0.54 : 0.5;
  return normalizePdfText(text).length * fontSize * factor;
}

function wrapText(text: string, maxChars: number): string[] {
  const cleaned = normalizePdfText(text).trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const words = cleaned.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Builds a deterministic A4 PDF 1.4 document representing the booking invoice,
 * optionally embedding the studio logo (JPEG XObject) and CMS booking terms.
 */
export function buildInvoicePdfBytes(payload: InvoicePdfPayload): Uint8Array<ArrayBuffer> {
  const pageWidth = 595;
  const pageHeight = 842;
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  const rightEdge = pageWidth - margin;

  const ops: string[] = [];

  const text = (
    x: number,
    y: number,
    value: string,
    opts: { size?: number; bold?: boolean; gray?: number } = {},
  ) => {
    const size = opts.size ?? 10;
    const font = opts.bold ? "F2" : "F1";
    const gray = opts.gray ?? 0.08;
    ops.push(
      `BT ${gray.toFixed(2)} g /${font} ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${escapePdfLiteral(value)}) Tj ET`,
    );
  };

  const rightText = (
    rightX: number,
    y: number,
    value: string,
    opts: { size?: number; bold?: boolean; gray?: number } = {},
  ) => {
    const size = opts.size ?? 10;
    const width = estimateTextWidth(value, size, opts.bold);
    text(Math.max(margin, rightX - width), y, value, opts);
  };

  const line = (x1: number, y1: number, x2: number, y2: number, gray = 0.85, weight = 0.75) => {
    ops.push(
      `q ${gray.toFixed(2)} G ${weight} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S Q`,
    );
  };

  const fillBox = (x: number, y: number, w: number, h: number, gray = 0.96) => {
    ops.push(
      `q ${gray.toFixed(2)} g ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f Q`,
    );
  };

  const hasLogo = Boolean(
    payload.logoJpeg &&
      payload.logoJpeg.bytes.length > 0 &&
      payload.logoJpeg.width > 0 &&
      payload.logoJpeg.height > 0,
  );

  const headerTopY = pageHeight - 48;
  const logoSize = 46;
  const headerTextX = hasLogo ? margin + logoSize + 12 : margin;

  if (hasLogo && payload.logoJpeg) {
    const logoY = headerTopY - logoSize + 4;
    ops.push(
      `q ${logoSize.toFixed(1)} 0 0 ${logoSize.toFixed(1)} ${margin.toFixed(1)} ${logoY.toFixed(1)} cm /Im1 Do Q`,
    );
  }

  // Letterhead Header
  text(headerTextX, headerTopY - 10, payload.brandName.toUpperCase(), {
    size: 11,
    bold: true,
    gray: 0.25,
  });
  rightText(rightEdge, headerTopY - 10, payload.paymentStatusLabel.toUpperCase(), {
    size: 9,
    bold: true,
    gray: 0.15,
  });

  text(headerTextX, headerTopY - 33, payload.title, { size: 20, bold: true, gray: 0.05 });
  rightText(rightEdge, headerTopY - 26, payload.code, { size: 11, bold: true, gray: 0.1 });
  rightText(rightEdge, headerTopY - 40, payload.issueDateText, { size: 8.5, gray: 0.45 });

  let cursorY = headerTopY - 54;
  line(margin, cursorY, rightEdge, cursorY, 0.82, 1);

  // Metadata Columns
  cursorY -= 22;
  const colRightX = margin + contentWidth * 0.52;
  let leftY = cursorY;
  let rightY = cursorY;

  text(margin, leftY, (payload.clientLabel ?? "CLIENT").toUpperCase(), {
    size: 8,
    bold: true,
    gray: 0.45,
  });
  leftY -= 14;
  text(margin, leftY, payload.clientName, { size: 11, bold: true });
  leftY -= 14;
  text(margin, leftY, payload.clientPhone, { size: 9, gray: 0.35 });
  if (payload.campusName) {
    leftY -= 13;
    text(margin, leftY, payload.campusName, { size: 9, gray: 0.35 });
  }
  if (payload.instagramHandle) {
    leftY -= 13;
    text(margin, leftY, payload.instagramHandle, { size: 9, gray: 0.35 });
  }

  text(colRightX, rightY, (payload.sessionDetailsLabel ?? "SESSION DETAILS").toUpperCase(), {
    size: 8,
    bold: true,
    gray: 0.45,
  });
  rightY -= 14;
  text(colRightX, rightY, payload.sessionDateText, { size: 9.5, gray: 0.25 });
  rightY -= 13;
  text(colRightX, rightY, payload.sessionTimeText, { size: 9.5, gray: 0.25 });
  rightY -= 13;
  text(colRightX, rightY, payload.studioRoomText, { size: 9.5, gray: 0.25 });

  cursorY = Math.min(leftY, rightY) - 22;

  // Table Header
  fillBox(margin, cursorY - 6, contentWidth, 22, 0.95);
  line(margin, cursorY + 16, rightEdge, cursorY + 16, 0.84, 0.75);
  line(margin, cursorY - 6, rightEdge, cursorY - 6, 0.84, 0.75);

  const qtyRightX = margin + contentWidth * 0.56;
  const unitRightX = margin + contentWidth * 0.78;

  text(margin + 8, cursorY + 2, (payload.itemColLabel ?? "ITEM").toUpperCase(), {
    size: 8.5,
    bold: true,
    gray: 0.25,
  });
  rightText(qtyRightX, cursorY + 2, (payload.qtyColLabel ?? "QTY").toUpperCase(), {
    size: 8.5,
    bold: true,
    gray: 0.25,
  });
  rightText(unitRightX, cursorY + 2, (payload.unitPriceColLabel ?? "UNIT PRICE").toUpperCase(), {
    size: 8.5,
    bold: true,
    gray: 0.25,
  });
  rightText(rightEdge - 8, cursorY + 2, (payload.subtotalColLabel ?? "SUBTOTAL").toUpperCase(), {
    size: 8.5,
    bold: true,
    gray: 0.25,
  });
  cursorY -= 22;

  for (const item of payload.items) {
    const wrappedName = wrapText(item.name, 42);
    text(margin + 8, cursorY, wrappedName[0] ?? item.name, { size: 9.5 });
    rightText(qtyRightX, cursorY, String(item.quantity), { size: 9.5, gray: 0.25 });
    rightText(unitRightX, cursorY, item.unitPriceFormatted, { size: 9.5, gray: 0.25 });
    rightText(rightEdge - 8, cursorY, item.subtotalFormatted, { size: 9.5, bold: true });

    for (let i = 1; i < wrappedName.length; i += 1) {
      cursorY -= 12;
      text(margin + 8, cursorY, wrappedName[i] ?? "", { size: 9, gray: 0.35 });
    }

    cursorY -= 9;
    line(margin, cursorY, rightEdge, cursorY, 0.91, 0.5);
    cursorY -= 13;
  }

  // Totals
  fillBox(margin, cursorY - 6, contentWidth, 24, 0.96);
  text(margin + 8, cursorY + 2, payload.grandTotalLabel, { size: 10.5, bold: true });
  rightText(rightEdge - 8, cursorY + 2, payload.grandTotalFormatted, { size: 11, bold: true });
  cursorY -= 20;

  if (payload.summaryRows && payload.summaryRows.length > 0) {
    for (const row of payload.summaryRows) {
      const isStrong = row.emphasis === "strong";
      if (isStrong) {
        fillBox(margin, cursorY - 5, contentWidth, 20, 0.95);
      }
      text(margin + 8, cursorY, row.label, {
        size: isStrong ? 9.5 : 9,
        bold: isStrong,
        gray: isStrong ? 0.1 : 0.3,
      });
      rightText(rightEdge - 8, cursorY, row.value, {
        size: isStrong ? 10 : 9,
        bold: isStrong,
        gray: isStrong ? 0.08 : 0.25,
      });
      cursorY -= isStrong ? 20 : 15;
    }
  } else {
    if (payload.downPaymentLabel && payload.downPaymentFormatted) {
      text(margin + 8, cursorY, payload.downPaymentLabel, { size: 9.5, bold: true, gray: 0.15 });
      rightText(rightEdge - 8, cursorY, payload.downPaymentFormatted, {
        size: 10,
        bold: true,
        gray: 0.1,
      });
      cursorY -= 15;
    }

    if (payload.remainingBalanceLabel && payload.remainingBalanceFormatted) {
      text(margin + 8, cursorY, payload.remainingBalanceLabel, { size: 9, gray: 0.4 });
      rightText(rightEdge - 8, cursorY, payload.remainingBalanceFormatted, {
        size: 9,
        gray: 0.4,
      });
      cursorY -= 18;
    }
  }

  // Payment Instructions Box (when provided)
  const bankLines = payload.bankLines ?? [];
  if (payload.paymentInstructionsTitle && bankLines.length > 0) {
    cursorY -= 6;
    line(margin, cursorY, rightEdge, cursorY, 0.85, 0.75);
    cursorY -= 16;
    text(margin, cursorY, payload.paymentInstructionsTitle.toUpperCase(), {
      size: 8.5,
      bold: true,
      gray: 0.4,
    });
    cursorY -= 14;
    for (const bankLine of bankLines) {
      for (const wrapped of wrapText(bankLine, 84)) {
        text(margin, cursorY, wrapped, { size: 9.5, gray: 0.2 });
        cursorY -= 12.5;
      }
    }
  }

  if (payload.footerNote) {
    cursorY -= 8;
    line(margin, cursorY, rightEdge, cursorY, 0.88, 0.5);
    cursorY -= 16;
    for (const wrapped of wrapText(payload.footerNote, 88)) {
      text(margin, cursorY, wrapped, { size: 9, gray: 0.3 });
      cursorY -= 12;
    }
  }

  // Footer
  text(margin, 40, `${payload.brandName} • ${payload.code}`, { size: 8.5, gray: 0.55 });

  const streamContent = ops.join("\n");
  const encoder = new TextEncoder();
  const streamBytes = encoder.encode(streamContent);

  const pageResources = hasLogo
    ? "<< /Font << /F1 4 0 R /F2 5 0 R >> /XObject << /Im1 7 0 R >> >>"
    : "<< /Font << /F1 4 0 R /F2 5 0 R >> >>";

  const binaryObjects: Uint8Array[] = [
    encoder.encode(["1 0 obj", "<< /Type /Catalog /Pages 2 0 R >>", "endobj", ""].join("\n")),
    encoder.encode(
      ["2 0 obj", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "endobj", ""].join("\n"),
    ),
    encoder.encode(
      [
        "3 0 obj",
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources ${pageResources} /Contents 6 0 R >>`,
        "endobj",
        "",
      ].join("\n"),
    ),
    encoder.encode(
      ["4 0 obj", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", "endobj", ""].join(
        "\n",
      ),
    ),
    encoder.encode(
      ["5 0 obj", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>", "endobj", ""].join(
        "\n",
      ),
    ),
    encoder.encode(
      [
        "6 0 obj",
        `<< /Length ${streamBytes.length} >>`,
        "stream",
        streamContent,
        "endstream",
        "endobj",
        "",
      ].join("\n"),
    ),
  ];

  if (hasLogo && payload.logoJpeg) {
    const imgPrefix = encoder.encode(
      [
        "7 0 obj",
        `<< /Type /XObject /Subtype /Image /Width ${payload.logoJpeg.width} /Height ${payload.logoJpeg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${payload.logoJpeg.bytes.length} >>`,
        "stream",
        "",
      ].join("\n"),
    );
    const imgSuffix = encoder.encode(["", "endstream", "endobj", ""].join("\n"));
    const combinedImg = new Uint8Array(
      imgPrefix.length + payload.logoJpeg.bytes.length + imgSuffix.length,
    );
    combinedImg.set(imgPrefix, 0);
    combinedImg.set(payload.logoJpeg.bytes, imgPrefix.length);
    combinedImg.set(imgSuffix, imgPrefix.length + payload.logoJpeg.bytes.length);
    binaryObjects.push(combinedImg);
  }

  const headerBytes = encoder.encode("%PDF-1.4\n");
  const chunks: Uint8Array[] = [headerBytes];
  const offsets: number[] = [0];
  let byteOffset = headerBytes.length;

  for (const objBytes of binaryObjects) {
    offsets.push(byteOffset);
    chunks.push(objBytes);
    byteOffset += objBytes.length;
  }

  const xrefStart = byteOffset;
  const xrefLines = [`xref\n0 ${binaryObjects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i < offsets.length; i += 1) {
    const padded = String(offsets[i] ?? 0).padStart(10, "0");
    xrefLines.push(`${padded} 00000 n \n`);
  }
  xrefLines.push(
    [
      "trailer",
      `<< /Size ${binaryObjects.length + 1} /Root 1 0 R >>`,
      "startxref",
      String(xrefStart),
      "%%EOF",
      "",
    ].join("\n"),
  );

  chunks.push(encoder.encode(xrefLines.join("")));

  const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
  const buffer = new ArrayBuffer(totalLength);
  const result = new Uint8Array(buffer);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }

  return result;
}
