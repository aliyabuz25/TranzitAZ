import { prisma } from "@/lib/prisma";
import { AdminListingsClient, type AdminListingRow } from "@/components/admin/AdminListingsClient";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const posts = await prisma.cargoPost.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      owner: {
        select: { firstName: true, lastName: true, email: true, phone: true },
      },
    },
  });

  const rows: AdminListingRow[] = posts.map((p) => ({
    id: p.id,
    legacySqliteId: p.legacySqliteId,
    cargoName: p.cargoName,
    cargoType: p.cargoType,
    description: p.description,
    weight: p.weight,
    pickupCity: p.pickupCity,
    deliveryCity: p.deliveryCity,
    proposedPrice: p.proposedPrice,
    contactPhone: p.contactPhone || p.owner?.phone || "",
    legacyAdminStatus: p.legacyAdminStatus,
    createdAt: p.createdAt.toISOString(),
    ownerName: p.owner ? `${p.owner.firstName} ${p.owner.lastName}`.trim() : "—",
    ownerEmail: p.owner?.email || "",
  }));

  return <AdminListingsClient initialRows={rows} />;
}
