"use client";

import * as React from "react";
import { CheckCircle2, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function T01ComponentPreview() {
  const [dpPercent, setDpPercent] = React.useState<number>(25);
  const [transmission, setTransmission] = React.useState<string>("AUTOMATIC");

  const handleToastTest = () => {
    toast.success("Komponen notifikasi siap digunakan", {
      description: "Tema Obsidian Black & Amber Gold aktif.",
    });
  };

  return (
    <section
      aria-labelledby="t01-preview-heading"
      className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-primary">
            Verifikasi Sistem Desain T01
          </p>
          <h2
            id="t01-preview-heading"
            className="mt-1 text-xl font-semibold tracking-tight text-foreground"
          >
            Komponen Dasar Antarmuka Showroom
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Tersedia</Badge>
          <Badge variant="secondary">Booked</Badge>
          <Badge variant="outline">Lulus Inspeksi 6 Sektor</Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Controls & Interactive Inputs */}
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Kontrol Filter &amp; Estimasi DP
            </CardTitle>
            <CardDescription>
              Pratinjau input pencarian, pemilihan transmisi, slider DP, dialog,
              dan notifikasi toast.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                type="text"
                placeholder="Cari merek atau model (mis. Innova)"
                aria-label="Cari unit"
              />
              <Select
                value={transmission}
                onValueChange={(value) => {
                  if (value) setTransmission(value);
                }}
              >
                <SelectTrigger className="w-full" aria-label="Pilih transmisi">
                  <SelectValue placeholder="Pilih transmisi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AUTOMATIC">Transmisi Otomatis</SelectItem>
                  <SelectItem value="MANUAL">Transmisi Manual</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Simulasi Persentase DP
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {dpPercent}%
                </span>
              </div>
              <Slider
                value={[dpPercent]}
                min={15}
                max={50}
                step={5}
                onValueChange={(val) => {
                  const next = Array.isArray(val) ? val[0] : val;
                  if (typeof next === "number") {
                    setDpPercent(next);
                  }
                }}
                aria-label="Persentase uang muka"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="button" onClick={handleToastTest}>
                <CheckCircle2 className="h-4 w-4" />
                Uji Notifikasi Toast
              </Button>

              <Dialog>
                <DialogTrigger render={<Button variant="outline" />}>
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Buka Ringkasan Inspeksi
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Standar Inspeksi 6 Sektor</DialogTitle>
                    <DialogDescription>
                      Setiap unit di RH Autocars Solo melewati pemeriksaan mesin
                      dan transmisi, kaki-kaki, struktur bebas tabrak, interior
                      dan kelistrikan, bebas banjir, serta keabsahan dokumen
                      STNK dan BPKB.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter showCloseButton />
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>

        {/* Tabs & Tabular Spec Preview */}
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base">
              Struktur Tabel &amp; Tab Spesifikasi
            </CardTitle>
            <CardDescription>
              Contoh format data sintetis dengan angka sejajar (tabular-nums)
              untuk katalog unit.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="ringkasan" className="w-full">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="ringkasan">Ringkasan Unit</TabsTrigger>
                <TabsTrigger value="inspeksi">Status Dokumen</TabsTrigger>
              </TabsList>

              <TabsContent value="ringkasan" className="mt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode Plat</TableHead>
                      <TableHead>Tahun</TableHead>
                      <TableHead>Jarak Tempuh</TableHead>
                      <TableHead className="text-right">Harga Tunai</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium tabular-nums">
                        AD 1001 XX
                      </TableCell>
                      <TableCell className="tabular-nums">2022</TableCell>
                      <TableCell className="tabular-nums">38.400 km</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-primary">
                        Rp 365.000.000
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium tabular-nums">
                        AD 1002 XX
                      </TableCell>
                      <TableCell className="tabular-nums">2021</TableCell>
                      <TableCell className="tabular-nums">44.200 km</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-primary">
                        Rp 289.000.000
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TabsContent>

              <TabsContent value="inspeksi" className="mt-4">
                <div className="space-y-2 rounded-lg border border-border bg-background p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      STNK &amp; BPKB Asli
                    </span>
                    <span className="font-medium text-foreground">
                      Terverifikasi
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Riwayat Bebas Banjir &amp; Tabrak
                    </span>
                    <span className="font-medium text-foreground">
                      Lulus Cek Fisik
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Lokasi Unit</span>
                    <span className="font-medium text-foreground">
                      Showroom Solo
                    </span>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
