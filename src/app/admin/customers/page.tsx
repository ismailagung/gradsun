import { MapPin, MessageCircle, Phone, Search, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import { Input } from "@/common/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import { CustomerRepository } from "@/modules/reservations/repositories/customer.repository";
import {
  type CustomersDirectoryResult,
  GetCustomersDirectoryUseCase,
} from "@/modules/reservations/use-cases/get-customers-directory.use-case";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const tCustomers = await getTranslations("adminCustomers");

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

  const customers = data.customers;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
          {tCustomers("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground font-sans">{tCustomers("subtitle")}</p>
      </div>

      {/* Search Input Bar */}
      <Card className="bg-card shadow-xs">
        <CardContent className="p-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="customerSearch" className="sr-only">
              {tCustomers("searchPlaceholder")}
            </label>
            <Input
              id="customerSearch"
              placeholder={tCustomers("searchPlaceholder")}
              className="h-8 pl-8 text-xs bg-background"
            />
          </div>
        </CardContent>
      </Card>

      {/* Customers Table */}
      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary" />
            <CardTitle className="font-serif text-base font-medium">
              {tCustomers("title")}
            </CardTitle>
          </div>
          <CardDescription className="text-xs">{tCustomers("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tCustomers("thClient")}</TableHead>
                <TableHead>{tCustomers("thPhone")}</TableHead>
                <TableHead>{tCustomers("thInstagram")}</TableHead>
                <TableHead>{tCustomers("thLastLocation")}</TableHead>
                <TableHead>{tCustomers("thOrders")}</TableHead>
                <TableHead>{tCustomers("thSpent")}</TableHead>
                <TableHead className="text-right">{tCustomers("thAction")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-xs text-muted-foreground">
                    {tCustomers("emptyCustomers")}
                  </TableCell>
                </TableRow>
              ) : (
                customers.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell className="font-medium text-foreground">{client.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Phone className="size-3 text-muted-foreground" />
                        <span>{client.phone}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {client.instagram !== "-" ? (
                        <a
                          href={`https://instagram.com/${client.instagram.replace(/^@/, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline hover:text-foreground transition-colors"
                        >
                          {client.instagram}
                        </a>
                      ) : (
                        <span>{"-"}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="size-3 text-primary shrink-0" />
                        <span>{client.lastLocation}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs font-mono">
                        {client.orders}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold">
                      {client.spent}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" asChild>
                        <a
                          href={`https://wa.me/${client.phone.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <MessageCircle className="size-3" />
                          <span>{tCustomers("btnContact")}</span>
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
