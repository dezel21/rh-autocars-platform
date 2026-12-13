import { z } from "zod";

export const carImageInputSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL foto tidak boleh kosong.")
    .refine(
      (val) => val.startsWith("/") || /^https?:\/\//i.test(val),
      "URL foto harus diawali https:// atau /images/."
    ),
  isPrimary: z.boolean().default(false),
});

export const carFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul unit minimal 3 karakter.")
    .max(140, "Judul unit maksimal 140 karakter."),
  brand: z
    .string()
    .trim()
    .min(2, "Merek minimal 2 karakter.")
    .max(60, "Merek maksimal 60 karakter."),
  model: z
    .string()
    .trim()
    .min(1, "Model wajib diisi.")
    .max(80, "Model maksimal 80 karakter."),
  variant: z
    .string()
    .trim()
    .min(1, "Varian wajib diisi.")
    .max(80, "Varian maksimal 80 karakter."),
  year: z.coerce
    .number()
    .int("Tahun harus berupa bilangan bulat.")
    .min(1995, "Tahun minimal 1995.")
    .max(2030, "Tahun maksimal 2030."),
  price: z.coerce
    .number()
    .int("Harga harus berupa angka bulat.")
    .min(10_000_000, "Harga minimal Rp 10.000.000.")
    .max(2_000_000_000, "Harga maksimal Rp 2.000.000.000."),
  mileageKm: z.coerce
    .number()
    .int("Kilometer harus berupa angka bulat.")
    .min(0, "Kilometer tidak boleh negatif.")
    .max(1_000_000, "Kilometer maksimal 1.000.000 km."),
  transmission: z.enum(["AUTOMATIC", "MANUAL"]),
  fuelType: z.enum(["PETROL", "DIESEL", "HYBRID"]),
  engineCc: z.coerce
    .number()
    .int("Kapasitas mesin harus berupa angka bulat.")
    .min(600, "Kapasitas mesin minimal 600 cc.")
    .max(8000, "Kapasitas mesin maksimal 8.000 cc."),
  color: z
    .string()
    .trim()
    .min(2, "Warna unit wajib diisi.")
    .max(60, "Warna maksimal 60 karakter."),
  plateCode: z
    .string()
    .trim()
    .min(4, "Kode plat wajib diisi (mis. AD 1011 XX).")
    .max(20, "Kode plat maksimal 20 karakter.")
    .transform((val) => val.toUpperCase()),
  taxStatus: z
    .string()
    .trim()
    .min(3, "Status pajak wajib diisi.")
    .max(80, "Status pajak maksimal 80 karakter."),
  locationCity: z
    .string()
    .trim()
    .min(2, "Kota lokasi wajib diisi.")
    .max(60, "Kota maksimal 60 karakter.")
    .default("Solo"),
  status: z.enum(["AVAILABLE", "BOOKED", "SOLD"]).default("AVAILABLE"),
  isFeatured: z.boolean().default(false),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi unit minimal 10 karakter.")
    .max(3000, "Deskripsi maksimal 3.000 karakter."),
  images: z
    .array(carImageInputSchema)
    .min(1, "Tambahkan minimal 1 foto unit.")
    .max(12, "Maksimal 12 foto per unit."),
  // Qualitative Vehicle Condition Checkpoints (mapped to InspectionReport)
  engineHealthy: z.boolean().default(true),
  undercarriageHealthy: z.boolean().default(true),
  accidentFree: z.boolean().default(true),
  floodFree: z.boolean().default(true),
  documentsComplete: z.boolean().default(true),
  inspectorNotes: z
    .string()
    .trim()
    .min(5, "Catatan kondisi unit minimal 5 karakter.")
    .max(2000, "Catatan kondisi maksimal 2.000 karakter."),
});

export type CarFormValues = z.infer<typeof carFormSchema>;

export function generateCarSlug(title: string, year: number): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const yearStr = String(year);
  if (base.endsWith(`-${yearStr}`)) {
    return base;
  }
  return `${base}-${yearStr}`;
}
