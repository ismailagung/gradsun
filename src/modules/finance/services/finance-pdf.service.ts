/* cspell:ignore endobj endstream startxref xref iljt WMQGDOBCU */
import type { InvoicePdfLogoJpeg } from "@/modules/reservations/services/invoice-pdf.service";
import type {
  FinancialRecapPackageBreakdown,
  FinancialRecapSummary,
  FinancialRecapTransactionItem,
} from "../use-cases/get-financial-recap.use-case";

export { loadLogoAsJpeg } from "@/modules/reservations/services/invoice-pdf.service";

export interface FinancialRecapPdfPayload {
  brandName: string;
  reportTitle: string;
  periodLabel: string;
  dateBasisLabel: string;
  generatedAtText: string;
  summary: FinancialRecapSummary;
  packageBreakdown: FinancialRecapPackageBreakdown[];
  transactions: FinancialRecapTransactionItem[];
  labels: {
    period: string;
    dateBasis: string;
    generatedAt: string;
    totalOrders: string;
    grossTotal: string;
    collectedTotal: string;
    outstandingTotal: string;
    packageBreakdownTitle: string;
    transactionsTitle: string;
    colCode: string;
    colClient: string;
    colPackage: string;
    colDate: string;
    colStatus: string;
    colPaid: string;
    colRemaining: string;
    colTotal: string;
    colOrders: string;
    footerNote: string;
    pageOf: string;
  };
  logoJpeg?: InvoicePdfLogoJpeg | null;
}

function normalizePdfText(value: string): string {
  return value
    .replaceAll("—", "-")
    .replaceAll("–", "-")
    .replaceAll("•", "*")
    .replace(/[^\x20-\x7E]/g, " ");
}

function escapePdfLiteral(value: string): string {
  return normalizePdfText(value)
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)");
}

function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  const normalized = normalizePdfText(text);
  let units = 0;
  for (const ch of normalized) {
    if ("iljtIfr.,:; '|!".includes(ch)) {
      units += 0.3;
    } else if ("WMQGDOBCU".includes(ch)) {
      units += 0.74;
    } else if (ch >= "A" && ch <= "Z") {
      units += 0.65;
    } else if (ch === " ") {
      units += 0.28;
    } else {
      units += 0.54;
    }
  }
  return units * fontSize * (bold ? 1.06 : 1.0);
}

function truncateToFit(value: string, maxChars: number): string {
  const clean = normalizePdfText(value).trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 3))}...`;
}

function formatIdr(amount: number): string {
  return `IDR ${amount.toLocaleString("id-ID")}`;
}

/**
 * Builds an invoice-themed multi-page A4 PDF 1.4 Financial Recap document with embedded studio logo.
 */
export function buildFinancialRecapPdfBytes(
  payload: FinancialRecapPdfPayload,
): Uint8Array<ArrayBuffer> {
  const pageWidth = 595;
  const pageHeight = 842;
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  const rightEdge = pageWidth - margin;
  const bottomLimit = 64;

  const hasLogo = Boolean(
    payload.logoJpeg &&
      payload.logoJpeg.bytes.length > 0 &&
      payload.logoJpeg.width > 0 &&
      payload.logoJpeg.height > 0,
  );

  const pagesOps: string[][] = [];
  let ops: string[] = [];
  let cursorY = pageHeight - 44;

  const startNewPage = () => {
    if (ops.length > 0) {
      pagesOps.push(ops);
    }
    ops = [];
    cursorY = pageHeight - 44;
  };

  const text = (
    x: number,
    y: number,
    value: string,
    opts: { size?: number; bold?: boolean; gray?: number } = {},
  ) => {
    const size = opts.size ?? 9;
    const font = opts.bold ? "F2" : "F1";
    const gray = opts.gray ?? 0.1;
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
    const size = opts.size ?? 9;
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

  const strokeBox = (x: number, y: number, w: number, h: number, gray = 0.82, weight = 0.75) => {
    ops.push(
      `q ${gray.toFixed(2)} G ${weight} w ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S Q`,
    );
  };

  // --- PAGE 1 LETTERHEAD HEADER (Matches Invoice Theme) ---
  const logoSize = 44;
  const headerTextX = hasLogo ? margin + logoSize + 12 : margin;

  if (hasLogo && payload.logoJpeg) {
    const logoY = cursorY - logoSize + 4;
    ops.push(
      `q ${logoSize.toFixed(1)} 0 0 ${logoSize.toFixed(1)} ${margin.toFixed(1)} ${logoY.toFixed(1)} cm /Im1 Do Q`,
    );
  }

  text(headerTextX, cursorY - 10, payload.brandName.toUpperCase(), {
    size: 11,
    bold: true,
    gray: 0.25,
  });
  text(headerTextX, cursorY - 29, payload.reportTitle, {
    size: 17,
    bold: true,
    gray: 0.05,
  });

  rightText(rightEdge, cursorY - 10, `${payload.labels.period}: ${payload.periodLabel}`, {
    size: 9,
    bold: true,
    gray: 0.15,
  });
  rightText(rightEdge, cursorY - 23, `${payload.labels.dateBasis}: ${payload.dateBasisLabel}`, {
    size: 8.5,
    gray: 0.42,
  });
  rightText(rightEdge, cursorY - 35, `${payload.labels.generatedAt}: ${payload.generatedAtText}`, {
    size: 8.5,
    gray: 0.45,
  });

  cursorY -= 54;
  line(margin, cursorY, rightEdge, cursorY, 0.78, 1.0);
  cursorY -= 16;

  // --- 4-CARD SUMMARY KPI STRIP ---
  const kpiGap = 8;
  const kpiWidth = (contentWidth - kpiGap * 3) / 4;
  const kpiHeight = 46;
  const kpis = [
    { label: payload.labels.totalOrders, value: String(payload.summary.totalOrders) },
    { label: payload.labels.grossTotal, value: formatIdr(payload.summary.grossTotal) },
    { label: payload.labels.collectedTotal, value: formatIdr(payload.summary.collectedTotal) },
    { label: payload.labels.outstandingTotal, value: formatIdr(payload.summary.outstandingTotal) },
  ];

  kpis.forEach((kpi, index) => {
    const boxX = margin + index * (kpiWidth + kpiGap);
    const boxY = cursorY - kpiHeight;
    fillBox(boxX, boxY, kpiWidth, kpiHeight, index === 2 ? 0.93 : 0.97);
    strokeBox(boxX, boxY, kpiWidth, kpiHeight, 0.84, 0.75);
    text(boxX + 8, boxY + kpiHeight - 15, truncateToFit(kpi.label, 22), {
      size: 7.5,
      gray: 0.42,
    });
    text(boxX + 8, boxY + 12, truncateToFit(kpi.value, 19), {
      size: 10,
      bold: true,
      gray: 0.08,
    });
  });

  cursorY -= kpiHeight + 18;

  // --- PACKAGE BREAKDOWN TABLE ---
  if (payload.packageBreakdown.length > 0) {
    text(margin, cursorY, payload.labels.packageBreakdownTitle.toUpperCase(), {
      size: 8.5,
      bold: true,
      gray: 0.28,
    });
    cursorY -= 10;

    fillBox(margin, cursorY - 18, contentWidth, 18, 0.94);
    line(margin, cursorY, rightEdge, cursorY, 0.8, 0.75);
    line(margin, cursorY - 18, rightEdge, cursorY - 18, 0.8, 0.75);
    text(margin + 8, cursorY - 12, payload.labels.colPackage, { size: 8, bold: true, gray: 0.2 });
    rightText(margin + 245, cursorY - 12, payload.labels.colOrders, {
      size: 8,
      bold: true,
      gray: 0.2,
    });
    rightText(margin + 355, cursorY - 12, payload.labels.colPaid, {
      size: 8,
      bold: true,
      gray: 0.2,
    });
    rightText(rightEdge - 8, cursorY - 12, payload.labels.colTotal, {
      size: 8,
      bold: true,
      gray: 0.2,
    });
    cursorY -= 18;

    for (const pkg of payload.packageBreakdown.slice(0, 6)) {
      cursorY -= 18;
      text(margin + 8, cursorY + 5, truncateToFit(pkg.packageTitle, 32), {
        size: 8.5,
        gray: 0.12,
      });
      rightText(margin + 245, cursorY + 5, String(pkg.orderCount), { size: 8.5, gray: 0.2 });
      rightText(margin + 355, cursorY + 5, formatIdr(pkg.collectedTotal), {
        size: 8.5,
        bold: true,
        gray: 0.12,
      });
      rightText(rightEdge - 8, cursorY + 5, formatIdr(pkg.grossTotal), {
        size: 8.5,
        gray: 0.25,
      });
      line(margin, cursorY, rightEdge, cursorY, 0.9, 0.5);
    }

    cursorY -= 18;
  }

  // --- TRANSACTIONS TABLE ---
  const drawTransactionsHeader = () => {
    text(margin, cursorY, payload.labels.transactionsTitle.toUpperCase(), {
      size: 8.5,
      bold: true,
      gray: 0.28,
    });
    cursorY -= 10;

    fillBox(margin, cursorY - 20, contentWidth, 20, 0.93);
    line(margin, cursorY, rightEdge, cursorY, 0.78, 0.8);
    line(margin, cursorY - 20, rightEdge, cursorY - 20, 0.78, 0.8);

    text(margin + 6, cursorY - 13, payload.labels.colCode, { size: 7.5, bold: true, gray: 0.2 });
    text(margin + 82, cursorY - 13, payload.labels.colClient, { size: 7.5, bold: true, gray: 0.2 });
    text(margin + 178, cursorY - 13, payload.labels.colPackage, {
      size: 7.5,
      bold: true,
      gray: 0.2,
    });
    text(margin + 268, cursorY - 13, payload.labels.colDate, { size: 7.5, bold: true, gray: 0.2 });
    text(margin + 324, cursorY - 13, payload.labels.colStatus, {
      size: 7.5,
      bold: true,
      gray: 0.2,
    });
    rightText(margin + 440, cursorY - 13, payload.labels.colPaid, {
      size: 7.5,
      bold: true,
      gray: 0.2,
    });
    rightText(rightEdge - 6, cursorY - 13, payload.labels.colTotal, {
      size: 7.5,
      bold: true,
      gray: 0.2,
    });

    cursorY -= 20;
  };

  if (cursorY < bottomLimit + 50) {
    startNewPage();
  }
  drawTransactionsHeader();

  for (const tx of payload.transactions) {
    if (cursorY - 19 < bottomLimit) {
      startNewPage();
      text(margin, cursorY - 6, `${payload.brandName.toUpperCase()} - ${payload.reportTitle}`, {
        size: 9,
        bold: true,
        gray: 0.35,
      });
      rightText(rightEdge, cursorY - 6, payload.periodLabel, { size: 8.5, gray: 0.4 });
      cursorY -= 22;
      drawTransactionsHeader();
    }

    cursorY -= 19;
    text(margin + 6, cursorY + 6, truncateToFit(tx.code, 14), {
      size: 7.5,
      bold: true,
      gray: 0.15,
    });
    text(margin + 82, cursorY + 6, truncateToFit(tx.clientName, 17), { size: 8, gray: 0.12 });
    text(margin + 178, cursorY + 6, truncateToFit(tx.packageTitle, 16), { size: 7.5, gray: 0.28 });
    text(margin + 268, cursorY + 6, tx.sessionDate, { size: 7.5, gray: 0.3 });
    text(margin + 324, cursorY + 6, truncateToFit(tx.paymentStatusLabel, 12), {
      size: 7.5,
      gray: 0.25,
    });
    rightText(margin + 440, cursorY + 6, formatIdr(tx.paidAmount), {
      size: 7.5,
      bold: true,
      gray: 0.12,
    });
    rightText(rightEdge - 6, cursorY + 6, formatIdr(tx.grandTotal), { size: 7.5, gray: 0.25 });
    line(margin, cursorY, rightEdge, cursorY, 0.91, 0.5);
  }

  pagesOps.push(ops);

  // Add footer with page numbers to every page
  const totalPages = pagesOps.length;
  for (let i = 0; i < totalPages; i++) {
    const pageOps = pagesOps[i];
    const pageLabel = payload.labels.pageOf
      .replace("{page}", String(i + 1))
      .replace("{total}", String(totalPages));
    pageOps.push(`q 0.85 G 0.75 w ${margin.toFixed(1)} 46.0 m ${rightEdge.toFixed(1)} 46.0 l S Q`);
    pageOps.push(
      `BT 0.45 g /F1 8 Tf 1 0 0 1 ${margin.toFixed(1)} 32.0 Tm (${escapePdfLiteral(payload.labels.footerNote)}) Tj ET`,
    );
    const pageWidthEst = estimateTextWidth(pageLabel, 8, false);
    pageOps.push(
      `BT 0.45 g /F1 8 Tf 1 0 0 1 ${(rightEdge - pageWidthEst).toFixed(1)} 32.0 Tm (${escapePdfLiteral(pageLabel)}) Tj ET`,
    );
  }

  // --- Assemble PDF 1.4 Binary ---
  const objects: (Uint8Array | string)[] = [];
  const addObject = (body: Uint8Array | string): number => {
    objects.push(body);
    return objects.length;
  };

  const catalogObj = addObject(""); // 1
  const pagesObj = addObject(""); // 2
  const fontRegularObj = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"); // 3
  const fontBoldObj = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"); // 4

  let logoObjId: number | null = null;
  if (hasLogo && payload.logoJpeg) {
    const logoBytes = payload.logoJpeg.bytes;
    const header = `<< /Type /XObject /Subtype /Image /Width ${payload.logoJpeg.width} /Height ${payload.logoJpeg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoBytes.length} >>\nstream\n`;
    const footer = "\nendstream";
    const encoder = new TextEncoder();
    const headBytes = encoder.encode(header);
    const footBytes = encoder.encode(footer);
    const combined = new Uint8Array(headBytes.length + logoBytes.length + footBytes.length);
    combined.set(headBytes, 0);
    combined.set(logoBytes, headBytes.length);
    combined.set(footBytes, headBytes.length + logoBytes.length);
    logoObjId = addObject(combined);
  }

  const pageObjIds: number[] = [];
  for (let i = 0; i < pagesOps.length; i++) {
    const streamBody = pagesOps[i].join("\n");
    const contentObj = addObject(
      `<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream`,
    );
    const xObjectEntry = i === 0 && logoObjId ? ` /XObject << /Im1 ${logoObjId} 0 R >>` : "";
    const pageObj = addObject(
      `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontRegularObj} 0 R /F2 ${fontBoldObj} 0 R >>${xObjectEntry} >> /Contents ${contentObj} 0 R >>`,
    );
    pageObjIds.push(pageObj);
  }

  objects[catalogObj - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] =
    `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>`;

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [encoder.encode("%PDF-1.4\n")];
  const offsets: number[] = [0];
  let currentOffset = chunks[0].length;

  for (let i = 0; i < objects.length; i++) {
    offsets.push(currentOffset);
    const prefix = encoder.encode(`${i + 1} 0 obj\n`);
    const body =
      typeof objects[i] === "string"
        ? encoder.encode(objects[i] as string)
        : (objects[i] as Uint8Array);
    const suffix = encoder.encode("\nendobj\n");
    chunks.push(prefix, body, suffix);
    currentOffset += prefix.length + body.length + suffix.length;
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root ${catalogObj} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(encoder.encode(xref + trailer));

  const totalBytes = chunks.reduce((sum, c) => sum + c.length, 0);
  const result = new ArrayBuffer(totalBytes);
  const view = new Uint8Array(result);
  let pos = 0;
  for (const chunk of chunks) {
    view.set(chunk, pos);
    pos += chunk.length;
  }

  return view;
}

export function downloadFinancialRecapPdf(
  payload: FinancialRecapPdfPayload,
  filename: string,
): void {
  const bytes = buildFinancialRecapPdfBytes(payload);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
