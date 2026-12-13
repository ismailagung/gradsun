import { prisma } from "@/infrastructure/prisma/client";
import type { GetFinancialRecapInput } from "../schemas/financial-recap.schema";

export interface FinanceReservationRecord {
  id: string;
  code: string;
  clientName: string;
  clientPhone: string;
  campusName: string | null;
  packageTitle: string;
  downPaymentPercent: number;
  packagePrice: number;
  addonsTotal: number;
  grandTotal: number;
  status: string;
  paymentStatus: string;
  sessionDate: Date;
  createdAt: Date;
}

export interface IFinanceRepository {
  listReservationsInRange(
    params: Pick<GetFinancialRecapInput, "startDate" | "endDate" | "dateBasis">,
  ): Promise<FinanceReservationRecord[]>;
}

export class FinanceRepository implements IFinanceRepository {
  async listReservationsInRange(
    params: Pick<GetFinancialRecapInput, "startDate" | "endDate" | "dateBasis">,
  ): Promise<FinanceReservationRecord[]> {
    const start = new Date(`${params.startDate}T00:00:00.000Z`);
    const end = new Date(`${params.endDate}T23:59:59.999Z`);
    const dateField = params.dateBasis === "createdAt" ? "createdAt" : "sessionDate";

    const rows = await prisma.reservation.findMany({
      where: {
        [dateField]: {
          gte: start,
          lte: end,
        },
      },
      include: {
        package: {
          select: {
            title: true,
            downPaymentPercent: true,
          },
        },
      },
      orderBy: [{ [dateField]: "asc" }, { createdAt: "asc" }],
    });

    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      clientName: row.clientName,
      clientPhone: row.clientPhone,
      campusName: row.campusName,
      packageTitle: row.package.title,
      downPaymentPercent: row.package.downPaymentPercent,
      packagePrice: row.packagePrice,
      addonsTotal: row.addonsTotal,
      grandTotal: row.grandTotal,
      status: row.status,
      paymentStatus: row.paymentStatus,
      sessionDate: row.sessionDate,
      createdAt: row.createdAt,
    }));
  }
}
