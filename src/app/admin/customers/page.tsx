import { AdminCustomersManager } from "@/modules/reservations/components/admin-customers-manager";
import { CustomerRepository } from "@/modules/reservations/repositories/customer.repository";
import {
  type CustomersDirectoryResult,
  GetCustomersDirectoryUseCase,
} from "@/modules/reservations/use-cases/get-customers-directory.use-case";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const repository = new CustomerRepository();
  const useCase = new GetCustomersDirectoryUseCase(repository);

  let data: CustomersDirectoryResult;
  try {
    data = await useCase.execute();
  } catch {
    data = {
      totalCustomers: 0,
      customers: [],
    };
  }

  return <AdminCustomersManager initialCustomers={data.customers} />;
}
