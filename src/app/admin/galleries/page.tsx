import {
  AdminGalleriesManager,
  type GalleryRecord,
} from "@/modules/galleries/components/admin-galleries-manager";
import { GalleryRepository } from "@/modules/galleries/repositories/gallery.repository";

export const dynamic = "force-dynamic";

export default async function AdminGalleriesPage() {
  const repository = new GalleryRepository();
  const dbGalleries = await repository.findAll().catch(() => []);

  const mappedGalleries: GalleryRecord[] = dbGalleries.map((g) => ({
    id: g.id,
    bookingCode: g.reservation?.code || "-",
    client: g.reservation?.clientName || "-",
    photos: `${g.photos?.length || 0} Plates`,
    statusKey: g.status === "APPROVED" ? "statusApproved" : "statusSelecting",
    statusVariant: g.status === "APPROVED" ? "default" : "secondary",
    watermarkKey: "watermarkActive",
    refUrl: `/track-order?ref=${g.reservation?.code || ""}`,
  }));

  return <AdminGalleriesManager initialGalleries={mappedGalleries} />;
}
