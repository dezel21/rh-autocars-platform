"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LeadStage } from "@prisma/client";
import {
  Calculator,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  NotebookPen,
  Search,
  Tag,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  cn,
  formatIDR,
  formatLeadStage,
  formatShortDate,
  formatSourceChannel,
} from "@/lib/utils";

export interface LeadPipelineItem {
  id: string;
  referralCodeUsed: string;
  buyerName: string | null;
  buyerCity: string | null;
  sourceChannel: string;
  simulationSummary: string | null;
  stage: LeadStage;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  car: {
    title: string;
    year: number;
    slug: string;
    plateCode: string;
    price: number;
  };
  sales: {
    name: string;
    referralCode: string;
  };
}

interface LeadsBoardProps {
  initialLeads: LeadPipelineItem[];
  isAdmin: boolean;
}

const STAGE_ORDER: LeadStage[] = [
  LeadStage.NEW,
  LeadStage.CONTACTED,
  LeadStage.SURVEY,
  LeadStage.BOOKED,
  LeadStage.SOLD,
  LeadStage.LOST,
];

const STAGE_BADGE_CLASSES: Record<LeadStage, string> = {
  NEW: "border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-400",
  CONTACTED:
    "border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
  SURVEY:
    "border-amber-600/40 bg-amber-600/15 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300",
  BOOKED: "border-amber-500 bg-amber-500 text-zinc-950 font-semibold",
  SOLD: "border-emerald-600/40 bg-emerald-600/15 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-400",
  LOST: "border-destructive/40 bg-destructive/10 text-destructive",
};

const SOURCE_BADGE_CLASSES: Record<string, string> = {
  TIKTOK:
    "border-zinc-300 bg-zinc-900 text-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100",
  FB_MARKETPLACE:
    "border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200",
  WEB_DIRECT:
    "border-border bg-background text-muted-foreground",
};

export function LeadsBoard({ initialLeads, isAdmin }: LeadsBoardProps) {
  const router = useRouter();
  const [leads, setLeads] = React.useState<LeadPipelineItem[]>(initialLeads);
  const [stageFilter, setStageFilter] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [updatingLeadId, setUpdatingLeadId] = React.useState<string | null>(
    null
  );

  // Follow-up notes dialog state
  const [notesTarget, setNotesTarget] = React.useState<LeadPipelineItem | null>(
    null
  );
  const [notesDraft, setNotesDraft] = React.useState("");
  const [isSavingNotes, setIsSavingNotes] = React.useState(false);

  React.useEffect(() => {
    setLeads(initialLeads);
  }, [initialLeads]);

  const stageCounts = React.useMemo(() => {
    const counts: Record<string, number> = { ALL: leads.length };
    for (const st of STAGE_ORDER) {
      counts[st] = 0;
    }
    for (const lead of leads) {
      counts[lead.stage] = (counts[lead.stage] ?? 0) + 1;
    }
    return counts;
  }, [leads]);

  const filteredLeads = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== "ALL" && lead.stage !== stageFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (lead.buyerName ?? "").toLowerCase().includes(q) ||
        (lead.buyerCity ?? "").toLowerCase().includes(q) ||
        lead.car.title.toLowerCase().includes(q) ||
        lead.car.plateCode.toLowerCase().includes(q) ||
        lead.referralCodeUsed.toLowerCase().includes(q) ||
        lead.sales.name.toLowerCase().includes(q)
      );
    });
  }, [leads, stageFilter, searchQuery]);

  const handleStageUpdate = async (
    lead: LeadPipelineItem,
    nextStage: LeadStage
  ) => {
    if (lead.stage === nextStage || updatingLeadId) return;

    const prevStage = lead.stage;
    setUpdatingLeadId(lead.id);
    setLeads((prev) =>
      prev.map((item) =>
        item.id === lead.id ? { ...item, stage: nextStage } : item
      )
    );

    try {
      const response = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: nextStage }),
      });

      const payload = (await response.json()) as {
        lead?: { stage: LeadStage; updatedAt: string };
        error?: string;
      };

      if (!response.ok || !payload.lead) {
        throw new Error(payload.error || "Gagal memperbarui tahap lead.");
      }

      setLeads((prev) =>
        prev.map((item) =>
          item.id === lead.id
            ? {
                ...item,
                stage: payload.lead!.stage,
                updatedAt: payload.lead!.updatedAt,
              }
            : item
        )
      );
      toast.success("Tahap lead diperbarui", {
        description: `${lead.buyerName || "Calon Pembeli"} → ${formatLeadStage(nextStage)}`,
      });
      router.refresh();
    } catch (error) {
      setLeads((prev) =>
        prev.map((item) =>
          item.id === lead.id ? { ...item, stage: prevStage } : item
        )
      );
      toast.error("Gagal memperbarui tahap", {
        description:
          error instanceof Error ? error.message : "Silakan coba kembali.",
      });
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const openNotesDialog = (lead: LeadPipelineItem) => {
    setNotesTarget(lead);
    setNotesDraft(lead.notes ?? "");
  };

  const handleSaveNotes = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!notesTarget || isSavingNotes) return;

    setIsSavingNotes(true);
    try {
      const response = await fetch(`/api/leads/${notesTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notesDraft.trim() || null }),
      });

      const payload = (await response.json()) as {
        lead?: { notes: string | null; updatedAt: string };
        error?: string;
      };

      if (!response.ok || !payload.lead) {
        throw new Error(payload.error || "Gagal menyimpan catatan.");
      }

      const targetId = notesTarget.id;
      setLeads((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? {
                ...item,
                notes: payload.lead!.notes,
                updatedAt: payload.lead!.updatedAt,
              }
            : item
        )
      );
      toast.success("Catatan follow-up disimpan.");
      setNotesTarget(null);
      router.refresh();
    } catch (error) {
      toast.error("Gagal menyimpan catatan", {
        description:
          error instanceof Error ? error.message : "Silakan coba kembali.",
      });
    } finally {
      setIsSavingNotes(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Stage Filter Pills & Quick Search */}
      <div className="rh-card-surface space-y-3.5 rounded-xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStageFilter("ALL")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                stageFilter === "ALL"
                  ? "border-primary/40 bg-primary/15 text-primary font-semibold"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              <span>Semua</span>
              <span className="tabular-nums opacity-80">
                {stageCounts.ALL ?? 0}
              </span>
            </button>

            {STAGE_ORDER.map((stage) => {
              const active = stageFilter === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setStageFilter(stage)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-primary/40 bg-primary/15 text-primary font-semibold"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{formatLeadStage(stage)}</span>
                  <span className="tabular-nums opacity-80">
                    {stageCounts[stage] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, kota, mobil, atau kode ref..."
              aria-label="Cari lead"
              className="h-9 pl-9"
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          Menampilkan{" "}
          <span className="font-semibold text-foreground">
            {filteredLeads.length}
          </span>{" "}
          dari {leads.length} lead tercatat
        </p>
      </div>

      {/* Lead Cards List */}
      {filteredLeads.length > 0 ? (
        <div className="space-y-4">
          {filteredLeads.map((lead) => {
            const isUpdating = updatingLeadId === lead.id;
            const sourceClass =
              SOURCE_BADGE_CLASSES[lead.sourceChannel.toUpperCase()] ??
              SOURCE_BADGE_CLASSES.WEB_DIRECT;

            return (
              <article
                key={lead.id}
                className="rh-card-surface rounded-xl p-4 sm:p-5"
              >
                {/* Top Header: Buyer Identity, Source Channel & Stage Selector */}
                <div className="flex flex-col gap-3 border-b border-border pb-3.5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">
                        {lead.buyerName || "Calon Pembeli"}
                      </h2>
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                          sourceClass
                        )}
                      >
                        {formatSourceChannel(lead.sourceChannel)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                          STAGE_BADGE_CLASSES[lead.stage]
                        )}
                      >
                        {formatLeadStage(lead.stage)}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        <span>{lead.buyerCity || "-"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Masuk {formatShortDate(lead.createdAt)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-foreground">
                        <Tag className="h-3.5 w-3.5 text-primary" />
                        <span>Ref: {lead.referralCodeUsed}</span>
                      </span>
                      {isAdmin && (
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5" />
                          <span>{lead.sales.name}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Inline Stage Updater & Notes Action */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <Select
                        value={lead.stage}
                        disabled={isUpdating}
                        onValueChange={(value) => {
                          if (
                            value &&
                            STAGE_ORDER.includes(value as LeadStage)
                          ) {
                            void handleStageUpdate(lead, value as LeadStage);
                          }
                        }}
                      >
                        <SelectTrigger
                          className="h-9 w-40 text-xs"
                          aria-label={`Ubah tahap lead ${lead.buyerName || "Calon Pembeli"}`}
                        >
                          <SelectValue>
                            Tahap: {formatLeadStage(lead.stage)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {STAGE_ORDER.map((st) => (
                            <SelectItem key={st} value={st}>
                              {formatLeadStage(st)} ({st})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isUpdating && (
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={() => openNotesDialog(lead)}
                      className="h-9 gap-1.5 px-3 text-xs"
                    >
                      <NotebookPen className="h-3.5 w-3.5 text-primary" />
                      <span>Catatan</span>
                    </Button>
                  </div>
                </div>

                {/* Middle Recessed Panel: Target Car & Credit Simulation */}
                <div className="mt-3.5 grid gap-3 lg:grid-cols-12">
                  <div className="rh-panel-recessed flex flex-col justify-between gap-1.5 rounded-lg p-3 lg:col-span-6">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/cars/${lead.car.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-primary"
                      >
                        <span>
                          {lead.car.title} ({lead.car.year})
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary" />
                      </Link>
                      <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-muted-foreground">
                        {lead.car.plateCode}
                      </span>
                    </div>
                    <p className="text-xs font-semibold tabular-nums text-primary">
                      Harga Tunai: {formatIDR(lead.car.price)}
                    </p>
                  </div>

                  <div className="rh-panel-recessed flex flex-col justify-center rounded-lg p-3 lg:col-span-6">
                    {lead.simulationSummary ? (
                      <div className="space-y-1">
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          <Calculator className="h-3.5 w-3.5 text-primary" />
                          <span>Simulasi Kredit Pembeli</span>
                        </p>
                        <p className="text-xs font-medium tabular-nums text-foreground">
                          {lead.simulationSummary}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Pembeli menghubungi showroom tanpa ringkasan simulasi
                        kredit (kemungkinan minat tunai atau tanya unit umum).
                      </p>
                    )}
                  </div>
                </div>

                {/* Follow-Up Notes Preview */}
                <div className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-dashed border-border px-3.5 py-2.5 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-muted-foreground">
                      Catatan Follow-Up
                    </p>
                    <p className="whitespace-pre-line leading-relaxed text-foreground/90">
                      {lead.notes ||
                        "Belum ada catatan tindak lanjut. Klik tombol Catatan untuk menambahkan progres survei atau leasing."}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rh-card-surface flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
          <div className="rh-panel-recessed flex h-11 w-11 items-center justify-center rounded-xl">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-foreground">
            Tidak ada lead yang sesuai
          </h3>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            Ubah filter tahap pipeline atau kata kunci pencarian untuk melihat
            daftar inquiry lainnya.
          </p>
        </div>
      )}

      {/* Follow-Up Notes Modal */}
      <Dialog
        open={Boolean(notesTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isSavingNotes) {
            setNotesTarget(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Catatan Follow-Up Lead</DialogTitle>
            <DialogDescription>
              Catat hasil komunikasi WhatsApp, jadwal cek unit di showroom, atau
              progres survei leasing.
            </DialogDescription>
          </DialogHeader>

          {notesTarget && (
            <div className="rh-panel-recessed rounded-lg p-3 text-xs">
              <p className="font-semibold text-foreground">
                {notesTarget.buyerName || "Calon Pembeli"}{" "}
                {notesTarget.buyerCity ? `— ${notesTarget.buyerCity}` : ""}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {notesTarget.car.title} ({notesTarget.car.plateCode}) &bull;{" "}
                <span className="font-mono">
                  Ref: {notesTarget.referralCodeUsed}
                </span>
              </p>
            </div>
          )}

          <form onSubmit={handleSaveNotes} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="lead-followup-notes"
                className="text-xs font-medium text-muted-foreground"
              >
                Catatan Tindak Lanjut
              </label>
              <textarea
                id="lead-followup-notes"
                rows={4}
                maxLength={2000}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Contoh: Jadwal cek unit hari Sabtu pukul 11.00 WIB di Showroom Colomadu, berminat DP 25% tenor 48 bulan."
                className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSavingNotes}
                onClick={() => setNotesTarget(null)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSavingNotes}
                className="gap-1.5 font-semibold"
              >
                {isSavingNotes && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isSavingNotes ? "Menyimpan..." : "Simpan Catatan"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
