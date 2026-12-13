import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Tag } from "lucide-react";
import {
  LeadsBoard,
  type LeadPipelineItem,
} from "@/components/leads-board";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pipeline Lead WhatsApp",
};

export default async function DashboardLeadsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "ADMIN";

  const leadsRaw = await prisma.lead.findMany({
    where: isAdmin ? {} : { salesId: session.userId },
    orderBy: [{ createdAt: "desc" }],
    include: {
      car: {
        select: {
          title: true,
          year: true,
          slug: true,
          plateCode: true,
          price: true,
        },
      },
      sales: {
        select: {
          name: true,
          referralCode: true,
        },
      },
    },
  });

  const leadItems: LeadPipelineItem[] = leadsRaw.map((lead) => ({
    id: lead.id,
    referralCodeUsed: lead.referralCodeUsed,
    buyerName: lead.buyerName,
    buyerCity: lead.buyerCity,
    sourceChannel: lead.sourceChannel,
    simulationSummary: lead.simulationSummary,
    stage: lead.stage,
    notes: lead.notes,
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
    car: lead.car,
    sales: lead.sales,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={isAdmin ? "default" : "outline"}
              className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            >
              {isAdmin ? "Semua Sales" : `Kode Ref: ${session.referralCode}`}
            </Badge>
            {!isAdmin && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Tag className="h-3.5 w-3.5 text-primary" />
                <span>Hanya menampilkan lead milik Anda</span>
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Pipeline Lead WhatsApp
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "Pantau seluruh calon pembeli dari semua promotor dan kelola progres hingga serah terima unit."
              : `Kelola tindak lanjut inquiry pembeli yang masuk melalui tautan referral ${session.referralCode}.`}
          </p>
        </div>
      </div>

      <LeadsBoard initialLeads={leadItems} isAdmin={isAdmin} />
    </div>
  );
}
