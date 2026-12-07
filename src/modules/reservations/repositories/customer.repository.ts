import { prisma } from "@/infrastructure/prisma/client";

export interface CustomerAggregation {
  id: string;
  name: string;
  phone: string;
  instagram: string | null;
  lastLocation: string | null;
  totalOrders: number;
  totalSpent: number;
  lastSessionDate?: Date | null;
}

export interface ICustomerRepository {
  findAllCustomers(filter?: { search?: string; location?: string }): Promise<CustomerAggregation[]>;
}

export function toCustomerDirectoryId(clientPhone: string, clientName: string): string {
  const normalizedPhone = clientPhone.replace(/\D/g, "") || clientName.toLowerCase();
  return `cust-${normalizedPhone}`;
}

export class CustomerRepository implements ICustomerRepository {
  async findAllCustomers(filter?: {
    search?: string;
    location?: string;
  }): Promise<CustomerAggregation[]> {
    const reservations = await prisma.reservation.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        clientName: true,
        clientPhone: true,
        instagramHandle: true,
        campusName: true,
        grandTotal: true,
        status: true,
        paymentStatus: true,
        sessionDate: true,
      },
    });

    const customerMap = new Map<string, CustomerAggregation>();

    for (const r of reservations) {
      const customerId = toCustomerDirectoryId(r.clientPhone, r.clientName);
      const existing = customerMap.get(customerId);

      const isPaid =
        r.paymentStatus === "DP_PAID" ||
        r.paymentStatus === "FULL_PAID" ||
        r.status === "CONFIRMED" ||
        r.status === "COMPLETED";

      const orderSpent = isPaid ? r.grandTotal : 0;

      if (!existing) {
        customerMap.set(customerId, {
          id: customerId,
          name: r.clientName,
          phone: r.clientPhone,
          instagram: r.instagramHandle ?? null,
          lastLocation: r.campusName ?? null,
          totalOrders: 1,
          totalSpent: orderSpent,
          lastSessionDate: r.sessionDate,
        });
      } else {
        existing.totalOrders += 1;
        existing.totalSpent += orderSpent;
        if (!existing.instagram && r.instagramHandle) {
          existing.instagram = r.instagramHandle;
        }
        if (!existing.lastLocation && r.campusName) {
          existing.lastLocation = r.campusName;
        }
        if (
          r.sessionDate &&
          (!existing.lastSessionDate || r.sessionDate > existing.lastSessionDate)
        ) {
          existing.lastSessionDate = r.sessionDate;
        }
      }
    }

    let customers = Array.from(customerMap.values());

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      customers = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          Boolean(c.instagram?.toLowerCase().includes(q)) ||
          Boolean(c.lastLocation?.toLowerCase().includes(q)),
      );
    }

    if (filter?.location) {
      const locQ = filter.location.toLowerCase();
      customers = customers.filter((c) => Boolean(c.lastLocation?.toLowerCase().includes(locQ)));
    }

    customers.sort((a, b) => b.totalSpent - a.totalSpent);

    return customers;
  }

  async deleteCustomersByIds(customerIds: string[]): Promise<number> {
    if (customerIds.length === 0) return 0;
    const targetIds = new Set(customerIds);
    const reservations = await prisma.reservation.findMany({
      select: {
        id: true,
        clientPhone: true,
        clientName: true,
      },
    });

    const reservationIdsToDelete = reservations
      .filter((r) => targetIds.has(toCustomerDirectoryId(r.clientPhone, r.clientName)))
      .map((r) => r.id);

    if (reservationIdsToDelete.length === 0) return 0;

    const result = await prisma.reservation.deleteMany({
      where: { id: { in: reservationIdsToDelete } },
    });
    return result.count;
  }
}
