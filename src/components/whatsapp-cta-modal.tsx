"use client";

import * as React from "react";
import { CarStatus } from "@prisma/client";
import {
  Calculator,
  ExternalLink,
  Loader2,
  MessageSquare,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import {
  CREDIT_SIMULATION_CHANGE_EVENT,
  getLatestCreditSimulation,
} from "@/components/credit-calculator";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import type { CreditCalculationResult } from "@/lib/credit";
import {
  DEFAULT_REFERRAL_CODE,
  isReferralResetCode,
  normalizeReferralCode,
  readReferralCodeFromCookieHeader,
  sanitizeReferralCode,
} from "@/lib/referral";
import { formatIDR } from "@/lib/utils";

interface WhatsappCtaModalProps {
  carId: string;
  carTitle: string;
  carYear: number;
  carPrice: number;
  plateCode: string;
  status: CarStatus;
  initialReferralCode: string;
}

const SOURCE_CHANNEL_LABELS: Record<string, string> = {
  WEB_DIRECT: "Website / Lainnya",
  TIKTOK: "TikTok",
  FB_MARKETPLACE: "Facebook Marketplace",
};

interface CreateLeadApiResponse {
  leadId: string;
  attributedTo: string;
  whatsappUrl: string;
  error?: string;
}

export function WhatsappCtaModal({
  carId,
  carTitle,
  carYear,
  carPrice,
  plateCode,
  status,
  initialReferralCode,
}: WhatsappCtaModalProps) {
  const isSold = status === CarStatus.SOLD;

  const [open, setOpen] = React.useState(false);
  const [referralCode, setReferralCode] = React.useState<string>(
    normalizeReferralCode(initialReferralCode)
  );
  const [buyerName, setBuyerName] = React.useState("");
  const [buyerCity, setBuyerCity] = React.useState("");
  const [sourceChannel, setSourceChannel] = React.useState("WEB_DIRECT");
  const [simulationSummary, setSimulationSummary] = React.useState<
    string | null
  >(null);
  const [includeSimulation, setIncludeSimulation] = React.useState(true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Keep referral code in sync with ?ref= param or rh_ref_code cookie (defaults to DIRECT)
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const rawParamRef = urlParams.get("ref");

    if (isReferralResetCode(rawParamRef)) {
      setReferralCode(DEFAULT_REFERRAL_CODE);
      return;
    }

    const paramRef = sanitizeReferralCode(rawParamRef);
    if (paramRef) {
      setReferralCode(paramRef);
      return;
    }

    const cookieRef = readReferralCodeFromCookieHeader(document.cookie);
    setReferralCode(cookieRef);
  }, []);

  // Subscribe to active CreditCalculator updates
  React.useEffect(() => {
    const latest = getLatestCreditSimulation();
    if (latest) {
      setSimulationSummary(latest.summaryText);
    }

    const handleSimulationChange = (event: Event) => {
      const customEvent = event as CustomEvent<CreditCalculationResult>;
      if (customEvent.detail?.summaryText) {
        setSimulationSummary(customEvent.detail.summaryText);
      }
    };

    window.addEventListener(
      CREDIT_SIMULATION_CHANGE_EVENT,
      handleSimulationChange
    );
    return () => {
      window.removeEventListener(
        CREDIT_SIMULATION_CHANGE_EVENT,
        handleSimulationChange
      );
    };
  }, []);

  const submitLeadAndOpenWhatsApp = async (skipOptionalProfile: boolean) => {
    if (isSold || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId,
          salesCode: referralCode,
          buyerName: skipOptionalProfile ? null : buyerName.trim() || null,
          buyerCity: skipOptionalProfile ? null : buyerCity.trim() || null,
          sourceChannel,
          simulationSummary:
            includeSimulation && simulationSummary ? simulationSummary : null,
        }),
      });

      const payload = (await response.json()) as CreateLeadApiResponse;

      if (!response.ok || !payload.whatsappUrl) {
        throw new Error(
          payload.error || "Gagal mencatat inquiry. Silakan coba kembali."
        );
      }

      setReferralCode(payload.attributedTo);
      setOpen(false);
      toast.success("Membuka WhatsApp Showroom", {
        description:
          payload.attributedTo === DEFAULT_REFERRAL_CODE
            ? "Inquiry tercatat melalui Showroom Direct."
            : `Inquiry tercatat dengan kode ref ${payload.attributedTo}.`,
      });

      const popup = window.open(
        payload.whatsappUrl,
        "_blank",
        "noopener,noreferrer"
      );
      if (!popup) {
        window.location.href = payload.whatsappUrl;
      }
    } catch (error) {
      toast.error("Gagal menghubungi WhatsApp", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kendala jaringan. Silakan coba lagi.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitLeadAndOpenWhatsApp(false);
  };

  if (isSold) {
    return (
      <div className="space-y-2.5">
        <Button
          type="button"
          size="lg"
          disabled
          className="h-11 w-full justify-center gap-2"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Unit Sudah Terjual</span>
        </Button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Unit ini telah terjual. Silakan cek katalog untuk unit lain dengan
          spesifikasi serupa di Showroom Solo.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={
            <Button
              type="button"
              size="lg"
              className="h-11 w-full justify-center gap-2 font-semibold"
            />
          }
        >
          <MessageSquare className="h-4 w-4" />
          <span>Tanya Unit via WhatsApp</span>
        </DialogTrigger>

        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tanya Unit via WhatsApp</DialogTitle>
            <DialogDescription>
              Isi data singkat (opsional) atau langsung lanjut 1-klik ke
              WhatsApp resmi RH Autocars Solo.
            </DialogDescription>
          </DialogHeader>

          {/* Selected Vehicle Summary */}
          <div className="rh-panel-recessed rounded-lg p-3 text-xs">
            <p className="font-semibold text-foreground">
              {carTitle} ({carYear})
            </p>
            <div className="mt-1 flex items-center justify-between text-muted-foreground tabular-nums">
              <span className="font-mono">{plateCode}</span>
              <span className="font-semibold text-primary">
                {formatIDR(carPrice)}
              </span>
            </div>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="wa-buyer-name"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Nama (Opsional)
                </label>
                <Input
                  id="wa-buyer-name"
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  maxLength={100}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="wa-buyer-city"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Kota Domisili (Opsional)
                </label>
                <Input
                  id="wa-buyer-city"
                  type="text"
                  value={buyerCity}
                  onChange={(e) => setBuyerCity(e.target.value)}
                  placeholder="Contoh: Solo"
                  maxLength={100}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="wa-source-channel"
                className="text-xs font-medium text-muted-foreground"
              >
                Mengetahui unit dari
              </label>
              <Select
                value={sourceChannel}
                onValueChange={(value) => {
                  if (value) setSourceChannel(value);
                }}
              >
                <SelectTrigger id="wa-source-channel" className="h-9 w-full">
                  <SelectValue>
                    {SOURCE_CHANNEL_LABELS[sourceChannel] ??
                      SOURCE_CHANNEL_LABELS.WEB_DIRECT}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="WEB_DIRECT">Website / Lainnya</SelectItem>
                  <SelectItem value="TIKTOK">TikTok</SelectItem>
                  <SelectItem value="FB_MARKETPLACE">
                    Facebook Marketplace
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Active Credit Simulation Preview */}
            {simulationSummary && (
              <div className="rh-panel-recessed rounded-lg p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Calculator className="h-3.5 w-3.5 text-primary" />
                    <span>Simulasi Kredit Aktif</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIncludeSimulation((prev) => !prev)}
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    {includeSimulation ? "Sertakan di WA" : "Tidak disertakan"}
                  </button>
                </div>
                {includeSimulation && (
                  <p className="mt-1.5 text-muted-foreground tabular-nums">
                    {simulationSummary}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="h-10 w-full justify-center gap-2 font-semibold"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ExternalLink className="h-4 w-4" />
                )}
                <span>Kirim &amp; Buka WhatsApp</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="default"
                disabled={isSubmitting}
                onClick={() => void submitLeadAndOpenWhatsApp(true)}
                className="h-9 w-full justify-center text-xs"
              >
                Langsung Buka WhatsApp (Tanpa Isi Data)
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Subtle Session Attribution Indicator */}
      <div className="rh-panel-recessed flex items-center justify-between rounded-lg px-3 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <Tag className="h-3.5 w-3.5 text-primary" />
          <span>Atribusi Sesi</span>
        </span>
        <span className="font-mono font-semibold text-foreground tabular-nums">
          {referralCode === DEFAULT_REFERRAL_CODE
            ? "Showroom Direct"
            : `Kode Ref: ${referralCode}`}
        </span>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Klik tombol di atas untuk menanyakan ketersediaan unit, negosiasi harga,
        atau menjadwalkan cek fisik di Showroom Solo.
      </p>
    </div>
  );
}
