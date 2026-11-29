import { z } from "zod";
import type { ICustomerRepository } from "../repositories/customer.repository";

export const getCustomersDirectorySchema = z.object({
  search: z.string().optional(),
  location: z.string().optional(),
});

export type GetCustomersDirectoryInput = z.infer<typeof getCustomersDirectorySchema>;

export interface CustomerDirectoryItem {
  id: string;
  name: string;
  phone: string;
  instagram: string;
  lastLocation: string;
  orders: string;
  spent: string;
  rawSpent: number;
}

export interface CustomersDirectoryResult {
  totalCustomers: number;
  customers: CustomerDirectoryItem[];
}

export class GetCustomersDirectoryUseCase {
  constructor(private readonly customerRepo: ICustomerRepository) {}

  async execute(input?: GetCustomersDirectoryInput): Promise<CustomersDirectoryResult> {
    const rawCustomers = await this.customerRepo.findAllCustomers(input);

    const formatInstagram = (val?: string | null) => {
      if (!val) return "-";
      const trimmed = val.trim();
      if (!trimmed) return "-";
      return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
    };

    const customers: CustomerDirectoryItem[] = rawCustomers.map((c) => {
      const orders = `${c.totalOrders} ${c.totalOrders === 1 ? "Session" : "Sessions"}`;
      const spent = `IDR ${c.totalSpent.toLocaleString("en-US")}`;

      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        instagram: formatInstagram(c.instagram),
        lastLocation: c.lastLocation || "-",
        orders,
        spent,
        rawSpent: c.totalSpent,
      };
    });

    return {
      totalCustomers: customers.length,
      customers,
    };
  }
}
