"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CarStatus } from "@prisma/client";
import {
  ExternalLink,
  Loader2,
  Pencil,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteCarAction,
  updateCarStatusAction,
} from "@/app/dashboard/cars/actions";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatCarStatus, formatIDR, formatMileage } from "@/lib/utils";

export interface AdminCarRow {
  id: string;
  slug: string;
  title: string;
  brand: string;
  year: number;
  price: number;
  mileageKm: number;
  plateCode: string;
  status: CarStatus;
  isFeatured: boolean;
  primaryImageUrl: string | null;
  leadsCount: number;
}

interface AdminCarsTableProps {
  initialCars: AdminCarRow[];
}

const STATUS_TABS = [
  { value: "ALL", label: "Semua Unit" },
  { value: CarStatus.AVAILABLE, label: "Ready Stock" },
  { value: CarStatus.BOOKED, label: "Booked" },
  { value: CarStatus.SOLD, label: "Terjual" },
] as const;

const STATUS_SWITCHER_OPTIONS: {
  value: CarStatus;
  label: string;
  activeClass: string;
}[] = [
  {
    value: CarStatus.AVAILABLE,
    label: "Tersedia",
    activeClass:
      "border-emerald-600/50 bg-emerald-600 text-white font-semibold",
  },
  {
    value: CarStatus.BOOKED,
    label: "Booked",
    activeClass: "border-amber-500 bg-amber-500 text-zinc-950 font-semibold",
  },
  {
    value: CarStatus.SOLD,
    label: "Sold",
    activeClass:
      "border-zinc-700 bg-zinc-800 text-zinc-100 font-semibold dark:bg-zinc-700",
  },
];

export function AdminCarsTable({ initialCars }: AdminCarsTableProps) {
  const router = useRouter();
  const [cars, setCars] = React.useState<AdminCarRow[]>(initialCars);
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [updatingCarId, setUpdatingCarId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AdminCarRow | null>(
    null
  );
  const [isDeleting, setIsDeleting] = React.useState(false);

  React.useEffect(() => {
    setCars(initialCars);
  }, [initialCars]);

  const counts = React.useMemo(() => {
    const map = {
      ALL: cars.length,
      AVAILABLE: 0,
      BOOKED: 0,
      SOLD: 0,
    };
    for (const car of cars) {
      map[car.status] += 1;
    }
    return map;
  }, [cars]);

  const filteredCars = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cars.filter((car) => {
      if (statusFilter !== "ALL" && car.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        car.title.toLowerCase().includes(q) ||
        car.brand.toLowerCase().includes(q) ||
        car.plateCode.toLowerCase().includes(q) ||
        String(car.year).includes(q)
      );
    });
  }, [cars, statusFilter, searchQuery]);

  const handleStatusChange = async (car: AdminCarRow, nextStatus: CarStatus) => {
    if (car.status === nextStatus || updatingCarId) return;

    const previousStatus = car.status;
    setUpdatingCarId(car.id);
    setCars((prev) =>
      prev.map((item) =>
        item.id === car.id ? { ...item, status: nextStatus } : item
      )
    );

    const result = await updateCarStatusAction(car.id, nextStatus);

    if (!result.ok) {
      setCars((prev) =>
        prev.map((item) =>
          item.id === car.id ? { ...item, status: previousStatus } : item
        )
      );
      toast.error("Gagal memperbarui status", { description: result.error });
    } else {
      toast.success(`Status ${car.title} diperbarui`, {
        description: `Unit kini berstatus ${formatCarStatus(nextStatus)}.`,
      });
      router.refresh();
    }

    setUpdatingCarId(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);

    const target = deleteTarget;
    const result = await deleteCarAction(target.id);

    if (!result.ok) {
      toast.error("Gagal menghapus unit", { description: result.error });
    } else {
      setCars((prev) => prev.filter((item) => item.id !== target.id));
      toast.success("Unit berhasil dihapus", {
        description: `${target.title} (${target.plateCode}) telah dihapus dari inventaris.`,
      });
      setDeleteTarget(null);
      router.refresh();
    }

    setIsDeleting(false);
  };

  return (
    <div className="space-y-4">
      {/* Filter Tabs & Search Bar */}
      <div className="rh-card-surface flex flex-col gap-3 rounded-xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            const tabCount = counts[tab.value];
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-primary/40 bg-primary/15 text-primary font-semibold"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-80">{tabCount}</span>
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
            placeholder="Cari judul, merek, atau plat..."
            aria-label="Cari unit inventaris"
            className="h-9 pl-9"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <div className="rh-card-surface overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="pl-4 text-xs">Unit Kendaraan</TableHead>
                <TableHead className="text-xs">Plat &amp; Tahun</TableHead>
                <TableHead className="text-right text-xs">Harga Tunai</TableHead>
                <TableHead className="text-center text-xs">Lead</TableHead>
                <TableHead className="text-xs">Status (1-Klik)</TableHead>
                <TableHead className="pr-4 text-right text-xs">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCars.length > 0 ? (
                filteredCars.map((car) => {
                  const isUpdating = updatingCarId === car.id;
                  const coverImage =
                    car.primaryImageUrl ?? "/images/cars/showroom-interior.svg";

                  return (
                    <TableRow key={car.id} className="border-border">
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-zinc-100 dark:bg-zinc-950">
                            <Image
                              src={coverImage}
                              alt={car.title}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="max-w-[230px] truncate text-sm font-semibold text-foreground">
                              {car.title}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{car.brand}</span>
                              <span>&bull;</span>
                              <span className="tabular-nums">
                                {formatMileage(car.mileageKm)}
                              </span>
                              {car.isFeatured && (
                                <Badge
                                  variant="outline"
                                  className="h-4 rounded px-1.5 text-[10px] border-primary/40 text-primary"
                                >
                                  Unggulan
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <p className="font-mono text-xs font-semibold tabular-nums text-foreground">
                          {car.plateCode}
                        </p>
                        <p className="text-xs tabular-nums text-muted-foreground">
                          Tahun {car.year}
                        </p>
                      </TableCell>

                      <TableCell className="text-right font-semibold tabular-nums text-foreground">
                        {formatIDR(car.price)}
                      </TableCell>

                      <TableCell className="text-center">
                        <span className="rh-panel-recessed inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium tabular-nums text-foreground">
                          <Users className="h-3 w-3 text-primary" />
                          <span>{car.leadsCount}</span>
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-background p-0.5">
                          {STATUS_SWITCHER_OPTIONS.map((opt) => {
                            const selected = car.status === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  void handleStatusChange(car, opt.value)
                                }
                                className={cn(
                                  "rounded-md border px-2 py-1 text-[11px] transition-colors disabled:opacity-60",
                                  selected
                                    ? opt.activeClass
                                    : "border-transparent text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                          {isUpdating && (
                            <Loader2 className="mx-1 h-3.5 w-3.5 animate-spin text-primary" />
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="pr-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/cars/${car.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Lihat halaman publik ${car.title}`}
                            title="Lihat halaman publik"
                            className={cn(
                              buttonVariants({ variant: "ghost", size: "icon-sm" })
                            )}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>

                          <Link
                            href={`/dashboard/cars/${car.id}/edit`}
                            aria-label={`Edit ${car.title}`}
                            className={cn(
                              buttonVariants({
                                variant: "outline",
                                size: "sm",
                              }),
                              "h-8 gap-1 px-2.5 text-xs"
                            )}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Link>

                          <Button
                            type="button"
                            variant="destructive"
                            size="icon-sm"
                            aria-label={`Hapus ${car.title}`}
                            onClick={() => setDeleteTarget(car)}
                            className="h-8 w-8"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-sm text-muted-foreground"
                  >
                    Tidak ada unit yang sesuai dengan filter saat ini.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isDeleting) {
            setDeleteTarget(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Unit Kendaraan?</DialogTitle>
            <DialogDescription>
              Tindakan ini akan menghapus data unit beserta foto, ringkasan
              kelayakan, dan riwayat lead yang terhubung secara permanen.
            </DialogDescription>
          </DialogHeader>

          {deleteTarget && (
            <div className="rh-panel-recessed rounded-lg p-3 text-xs">
              <p className="font-semibold text-foreground">
                {deleteTarget.title} ({deleteTarget.year})
              </p>
              <p className="mt-0.5 font-mono text-muted-foreground tabular-nums">
                {deleteTarget.plateCode} &bull; {formatIDR(deleteTarget.price)}
              </p>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={() => void handleConfirmDelete()}
              className="gap-1.5"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              <span>{isDeleting ? "Menghapus..." : "Ya, Hapus Unit"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
