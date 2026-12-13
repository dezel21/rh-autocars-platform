import bcrypt from "bcryptjs";
import {
  CarStatus,
  ConditionGrade,
  FuelType,
  LeadStage,
  PrismaClient,
  Role,
  Transmission,
} from "@prisma/client";

const prisma = new PrismaClient();

interface SeedCarInput {
  slug: string;
  title: string;
  brand: string;
  model: string;
  variant: string;
  year: number;
  price: number;
  mileageKm: number;
  transmission: Transmission;
  fuelType: FuelType;
  engineCc: number;
  color: string;
  plateCode: string;
  taxStatus: string;
  locationCity: string;
  status: CarStatus;
  isFeatured: boolean;
  description: string;
  images: { url: string; isPrimary: boolean; sortOrder: number }[];
  inspection: {
    overallGrade: ConditionGrade;
    engineScore: number;
    undercarriageScore: number;
    exteriorScore: number;
    interiorScore: number;
    floodFree: boolean;
    accidentFree: boolean;
    documentsComplete: boolean;
    inspectorNotes: string;
  };
}

const DEMO_USERS = [
  {
    name: "Admin Showroom",
    email: "admin@rhautocars.demo",
    role: Role.ADMIN,
    referralCode: "DIRECT",
    phone: "6281200000000",
  },
  {
    name: "Mas Dul (Promotor)",
    email: "masdul@rhautocars.demo",
    role: Role.SALES,
    referralCode: "MASDUL",
    phone: "6281200000000",
  },
  {
    name: "Raka Pratama",
    email: "sales01@rhautocars.demo",
    role: Role.SALES,
    referralCode: "SALES01",
    phone: "6281200000000",
  },
  {
    name: "Nadia Kusuma",
    email: "sales02@rhautocars.demo",
    role: Role.SALES,
    referralCode: "SALES02",
    phone: "6281200000000",
  },
];

const DEMO_CARS: SeedCarInput[] = [
  {
    slug: "toyota-innova-zenix-2-0-q-hv-modellista-2023",
    title: "Toyota Innova Zenix 2.0 Q HV Modellista",
    brand: "Toyota",
    model: "Innova Zenix",
    variant: "2.0 Q HV Modellista",
    year: 2023,
    price: 545000000,
    mileageKm: 18400,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.HYBRID,
    engineCc: 1987,
    color: "Platinum White Pearl",
    plateCode: "AD 1001 XX",
    taxStatus: "Pajak Hidup (09/2027)",
    locationCity: "Solo",
    status: CarStatus.AVAILABLE,
    isFeatured: true,
    description:
      "Unit tangan pertama pemakaian pribadi di Solo. Varian tertinggi Q Hybrid Modellista lengkap dengan Panoramic Roof, Captain Seat Ottoman, dan TSS 3.0. Servis rutin bengkel resmi Toyota, baterai hybrid sehat, buku servis serta kunci serep lengkap.",
    images: [
      { url: "/images/cars/innova-zenix-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A_PLUS,
      engineScore: 98,
      undercarriageScore: 97,
      exteriorScore: 96,
      interiorScore: 98,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Sistem hybrid dan mesin bensin sangat halus tanpa kode error OBD. Cat bodi orisinal pabrik, kaki-kaki senyap, kabin bersih bebas bau rokok, STNK dan BPKB asli terverifikasi.",
    },
  },
  {
    slug: "toyota-innova-reborn-2-4-v-diesel-2022",
    title: "Toyota Innova Reborn 2.4 V Diesel",
    brand: "Toyota",
    model: "Innova Reborn",
    variant: "2.4 V Diesel",
    year: 2022,
    price: 378000000,
    mileageKm: 42600,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.DIESEL,
    engineCc: 2393,
    color: "Attitude Black",
    plateCode: "AD 1002 XX",
    taxStatus: "Pajak Hidup (06/2027)",
    locationCity: "Solo",
    status: CarStatus.AVAILABLE,
    isFeatured: true,
    description:
      "Favorit keluarga dan perjalanan luar kota. Mesin diesel 2GD-FTV responsif dan irit, transmisi otomatis halus, AC double blower dingin merata. Unit siap pakai tanpa perbaikan besar, riwayat servis tercatat rapi.",
    images: [
      { url: "/images/cars/innova-reborn-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A,
      engineScore: 95,
      undercarriageScore: 93,
      exteriorScore: 92,
      interiorScore: 94,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Mesin diesel kering tanpa rembesan oli, turbo responsif, suspensi depan-belakang masih kencang. Terdapat baret pemakaian wajar di bumper bawah yang sudah dirapikan. Dokumen lengkap.",
    },
  },
  {
    slug: "toyota-fortuner-2-8-gr-sport-4x2-2023",
    title: "Toyota Fortuner 2.8 GR Sport 4x2",
    brand: "Toyota",
    model: "Fortuner",
    variant: "2.8 GR Sport 4x2",
    year: 2023,
    price: 535000000,
    mileageKm: 24100,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.DIESEL,
    engineCc: 2755,
    color: "Super White II",
    plateCode: "AD 1003 XX",
    taxStatus: "Pajak Hidup (11/2027)",
    locationCity: "Solo",
    status: CarStatus.AVAILABLE,
    isFeatured: true,
    description:
      "SUV diesel mesin 1GD 2.800 cc bertenaga dengan paket aero GR Sport. Dilengkapi kamera 360, power back door dengan kick sensor, dan jok kulit hitam jahitan merah. Kondisi istimewa, ban masih tebal keempat sisi.",
    images: [
      { url: "/images/cars/fortuner-gr-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A_PLUS,
      engineScore: 97,
      undercarriageScore: 96,
      exteriorScore: 95,
      interiorScore: 96,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Rangka ladder frame lurus bebas benturan, kolong bersih tanpa karat, mesin 2.8L bertenaga halus. Kelistrikan dan fitur keselamatan aktif normal seluruhnya.",
    },
  },
  {
    slug: "mitsubishi-pajero-sport-dakar-4x2-2022",
    title: "Mitsubishi Pajero Sport Dakar 4x2",
    brand: "Mitsubishi",
    model: "Pajero Sport",
    variant: "Dakar 4x2",
    year: 2022,
    price: 485000000,
    mileageKm: 36800,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.DIESEL,
    engineCc: 2442,
    color: "Jet Black Mica",
    plateCode: "AD 1004 XX",
    taxStatus: "Pajak Hidup (05/2027)",
    locationCity: "Solo",
    status: CarStatus.BOOKED,
    isFeatured: false,
    description:
      "Pajero Sport Dakar Facelift dengan transmisi 8-percepatan, sunroof elektrik, dan meter cluster digital. Perawatan rutin bengkel resmi Mitsubishi Solo, solar selalu menggunakan bahan bakar non-subsidi.",
    images: [
      { url: "/images/cars/pajero-dakar-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A,
      engineScore: 94,
      undercarriageScore: 93,
      exteriorScore: 92,
      interiorScore: 94,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Perpindahan transmisi 8-speed sangat responsif, sunroof normal dan kedap air, kaki-kaki stabil di kecepatan tinggi. STNK, BPKB, dan faktur lengkap.",
    },
  },
  {
    slug: "toyota-all-new-voxy-2-0-2022",
    title: "Toyota All New Voxy 2.0",
    brand: "Toyota",
    model: "Voxy",
    variant: "2.0 CVT",
    year: 2022,
    price: 465000000,
    mileageKm: 29500,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.PETROL,
    engineCc: 1986,
    color: "Glitter Black Glass Flake",
    plateCode: "AD 1005 XX",
    taxStatus: "Pajak Hidup (08/2027)",
    locationCity: "Solo",
    status: CarStatus.AVAILABLE,
    isFeatured: false,
    description:
      "MPV pintu geser elektrik dengan platform TNGA yang nyaman untuk keluarga maupun eksekutif. Dual power sliding door, captain seat lega, head-up display, dan Toyota Safety Sense lengkap.",
    images: [
      { url: "/images/cars/voxy-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A,
      engineScore: 95,
      undercarriageScore: 94,
      exteriorScore: 93,
      interiorScore: 96,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Motor pintu geser kiri-kanan bekerja halus dan cepat, suspensi empuk khas MPV premium, interior terawat tanpa sobekan jok.",
    },
  },
  {
    slug: "honda-civic-rs-1-5-turbo-2022",
    title: "Honda Civic RS 1.5 Turbo",
    brand: "Honda",
    model: "Civic",
    variant: "RS 1.5 Turbo",
    year: 2022,
    price: 455000000,
    mileageKm: 21300,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.PETROL,
    engineCc: 1498,
    color: "Ignite Red Metallic",
    plateCode: "AD 1006 XX",
    taxStatus: "Pajak Hidup (07/2027)",
    locationCity: "Solo",
    status: CarStatus.AVAILABLE,
    isFeatured: false,
    description:
      "Sedan sporti generasi FE dengan mesin 1.5L VTEC Turbo, Honda Sensing, dan audio Bose 12 speaker. Pemakaian dalam kota, tidak pernah modifikasi mesin, kondisi orisinal pabrik.",
    images: [
      { url: "/images/cars/civic-rs-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A_PLUS,
      engineScore: 96,
      undercarriageScore: 95,
      exteriorScore: 95,
      interiorScore: 97,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Mesin turbo standar pabrik, CVT halus, seluruh sensor Honda Sensing berfungsi normal. Bodi mengilap bebas dempul.",
    },
  },
  {
    slug: "mitsubishi-xpander-ultimate-cvt-2023",
    title: "Mitsubishi Xpander Ultimate CVT",
    brand: "Mitsubishi",
    model: "Xpander",
    variant: "Ultimate CVT",
    year: 2023,
    price: 268000000,
    mileageKm: 26700,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.PETROL,
    engineCc: 1499,
    color: "Quartz White Pearl",
    plateCode: "AD 1007 XX",
    taxStatus: "Pajak Hidup (10/2027)",
    locationCity: "Solo",
    status: CarStatus.AVAILABLE,
    isFeatured: false,
    description:
      "MPV 7-penumpang dengan kenyamanan suspensi terbaik di kelasnya. Tipe tertinggi Ultimate CVT sudah dilengkapi electric parking brake, cruise control, dan interior beige bersih terawat.",
    images: [
      { url: "/images/cars/xpander-ultimate-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A,
      engineScore: 94,
      undercarriageScore: 95,
      exteriorScore: 92,
      interiorScore: 93,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Kaki-kaki senyap tanpa bunyi gluduk, AC digital dingin, oli CVT baru diganti berkala. Dokumen STNK, BPKB, dan faktur lengkap.",
    },
  },
  {
    slug: "hyundai-stargazer-prime-ivt-2023",
    title: "Hyundai Stargazer Prime IVT",
    brand: "Hyundai",
    model: "Stargazer",
    variant: "Prime IVT",
    year: 2023,
    price: 242000000,
    mileageKm: 19800,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.PETROL,
    engineCc: 1497,
    color: "Magnetic Silver Metallic",
    plateCode: "AD 1008 XX",
    taxStatus: "Pajak Hidup (04/2027)",
    locationCity: "Solo",
    status: CarStatus.SOLD,
    isFeatured: false,
    description:
      "Varian tertinggi Prime IVT dengan konfigurasi Captain Seat dan fitur keselamatan Hyundai SmartSense lengkap. Kabin lega, perawatan bengkel resmi Hyundai, siap pakai luar kota.",
    images: [
      { url: "/images/cars/stargazer-prime-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.B_PLUS,
      engineScore: 93,
      undercarriageScore: 92,
      exteriorScore: 90,
      interiorScore: 93,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Mesin dan IVT normal halus, fitur SmartSense berfungsi baik. Terdapat touch-up minor pada spion kiri. Unit telah terjual melalui showroom Solo.",
    },
  },
  {
    slug: "honda-cr-v-1-5-turbo-prestige-2022",
    title: "Honda CR-V 1.5 Turbo Prestige",
    brand: "Honda",
    model: "CR-V",
    variant: "1.5 Turbo Prestige",
    year: 2022,
    price: 472000000,
    mileageKm: 31200,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.PETROL,
    engineCc: 1498,
    color: "Crystal Black Pearl",
    plateCode: "AD 1009 XX",
    taxStatus: "Pajak Hidup (08/2027)",
    locationCity: "Karanganyar",
    status: CarStatus.SOLD,
    isFeatured: false,
    description:
      "SUV keluarga 7-penumpang varian Prestige dengan Panoramic Sunroof, Power Tailgate, dan Honda Sensing lengkap. Tangan pertama pemakaian pribadi, servis berkala tercatat rapi di bengkel resmi.",
    images: [
      { url: "/images/cars/crv-prestige-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A,
      engineScore: 95,
      undercarriageScore: 94,
      exteriorScore: 93,
      interiorScore: 95,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Mesin turbo responsif tanpa kebocoran, panoramic sunroof normal dan kedap, kaki-kaki senyap. Unit telah diserahterimakan kepada pembeli area Karanganyar lengkap dengan STNK, BPKB, dan faktur.",
    },
  },
  {
    slug: "toyota-raize-1-0-t-gr-sport-cvt-2023",
    title: "Toyota Raize 1.0T GR Sport CVT",
    brand: "Toyota",
    model: "Raize",
    variant: "1.0T GR Sport CVT",
    year: 2023,
    price: 248000000,
    mileageKm: 16500,
    transmission: Transmission.AUTOMATIC,
    fuelType: FuelType.PETROL,
    engineCc: 998,
    color: "Two Tone Red Black",
    plateCode: "AD 1010 XX",
    taxStatus: "Pajak Hidup (10/2027)",
    locationCity: "Sukoharjo",
    status: CarStatus.SOLD,
    isFeatured: false,
    description:
      "Compact SUV lincah bermesin 1.0L Turbo dengan bodykit GR Sport dan Toyota Safety Sense. Kilometer rendah pemakaian dalam kota, kondisi bodi dan kabin terawat, siap pakai harian.",
    images: [
      { url: "/images/cars/raize-gr-exterior.svg", isPrimary: true, sortOrder: 0 },
      { url: "/images/cars/showroom-interior.svg", isPrimary: false, sortOrder: 1 },
    ],
    inspection: {
      overallGrade: ConditionGrade.A_PLUS,
      engineScore: 96,
      undercarriageScore: 95,
      exteriorScore: 95,
      interiorScore: 96,
      floodFree: true,
      accidentFree: true,
      documentsComplete: true,
      inspectorNotes:
        "Mesin 1.0T dan transmisi CVT halus responsif, ban keempat sisi masih tebal, kabin bersih bebas bau rokok. Unit telah diserahterimakan secara tunai kepada pembeli area Sukoharjo.",
    },
  },
];

async function main() {
  console.log("Seeding RH Autocars Solo database...");

  // 1. Seed FinancingConfig singleton
  await prisma.financingConfig.upsert({
    where: { id: "default" },
    update: {
      conventionalRatePct: 7.8,
      syariahRatePct: 8.2,
      adminBufferPct: 3.5,
    },
    create: {
      id: "default",
      conventionalRatePct: 7.8,
      syariahRatePct: 8.2,
      adminBufferPct: 3.5,
    },
  });

  // 2. Seed 4 sanitized demo users
  const passwordHash = await bcrypt.hash("DemoRH2026!", 10);
  const usersByCode = new Map<string, string>();

  for (const user of DEMO_USERS) {
    const record = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        referralCode: user.referralCode,
        phone: user.phone,
        isActive: true,
      },
      create: {
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
        referralCode: user.referralCode,
        phone: user.phone,
        isActive: true,
      },
    });
    usersByCode.set(record.referralCode, record.id);
  }

  // 3. Seed 8 synthetic Solo premium vehicles + images + 6-sector inspection reports
  const carsBySlug = new Map<string, string>();

  for (const car of DEMO_CARS) {
    const record = await prisma.car.upsert({
      where: { slug: car.slug },
      update: {
        title: car.title,
        brand: car.brand,
        model: car.model,
        variant: car.variant,
        year: car.year,
        price: car.price,
        mileageKm: car.mileageKm,
        transmission: car.transmission,
        fuelType: car.fuelType,
        engineCc: car.engineCc,
        color: car.color,
        plateCode: car.plateCode,
        taxStatus: car.taxStatus,
        locationCity: car.locationCity,
        status: car.status,
        isFeatured: car.isFeatured,
        description: car.description,
      },
      create: {
        slug: car.slug,
        title: car.title,
        brand: car.brand,
        model: car.model,
        variant: car.variant,
        year: car.year,
        price: car.price,
        mileageKm: car.mileageKm,
        transmission: car.transmission,
        fuelType: car.fuelType,
        engineCc: car.engineCc,
        color: car.color,
        plateCode: car.plateCode,
        taxStatus: car.taxStatus,
        locationCity: car.locationCity,
        status: car.status,
        isFeatured: car.isFeatured,
        description: car.description,
      },
    });

    carsBySlug.set(record.slug, record.id);

    // Replace images idempotently
    await prisma.carImage.deleteMany({ where: { carId: record.id } });
    await prisma.carImage.createMany({
      data: car.images.map((img) => ({
        carId: record.id,
        url: img.url,
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
      })),
    });

    // Upsert 6-sector inspection report
    await prisma.inspectionReport.upsert({
      where: { carId: record.id },
      update: {
        overallGrade: car.inspection.overallGrade,
        engineScore: car.inspection.engineScore,
        undercarriageScore: car.inspection.undercarriageScore,
        exteriorScore: car.inspection.exteriorScore,
        interiorScore: car.inspection.interiorScore,
        floodFree: car.inspection.floodFree,
        accidentFree: car.inspection.accidentFree,
        documentsComplete: car.inspection.documentsComplete,
        inspectorNotes: car.inspection.inspectorNotes,
      },
      create: {
        carId: record.id,
        overallGrade: car.inspection.overallGrade,
        engineScore: car.inspection.engineScore,
        undercarriageScore: car.inspection.undercarriageScore,
        exteriorScore: car.inspection.exteriorScore,
        interiorScore: car.inspection.interiorScore,
        floodFree: car.inspection.floodFree,
        accidentFree: car.inspection.accidentFree,
        documentsComplete: car.inspection.documentsComplete,
        inspectorNotes: car.inspection.inspectorNotes,
      },
    });
  }

  // 4. Seed 6 sample leads idempotently (only if none exist yet, or replace demo leads)
  const existingLeadCount = await prisma.lead.count();
  if (existingLeadCount === 0) {
    const sampleLeads = [
      {
        carSlug: "toyota-innova-zenix-2-0-q-hv-modellista-2023",
        refCode: "MASDUL",
        buyerName: "Budi Santoso (Demo)",
        buyerCity: "Solo",
        sourceChannel: "TIKTOK",
        simulationSummary: "DP 25% | Tenor 48 bln | Est. Rp 11.150.000/bln (Konvensional)",
        stage: LeadStage.SURVEY,
        notes: "Jadwal cek unit dan test drive Sabtu pukul 10.00 WIB di showroom.",
      },
      {
        carSlug: "toyota-innova-reborn-2-4-v-diesel-2022",
        refCode: "MASDUL",
        buyerName: "Hendra Wijaya (Demo)",
        buyerCity: "Karanganyar",
        sourceChannel: "FB_MARKETPLACE",
        simulationSummary: "DP 30% | Tenor 36 bln | Est. Rp 9.050.000/bln (Syariah)",
        stage: LeadStage.CONTACTED,
        notes: "Sudah kirim foto detail mesin dan buku servis via WhatsApp.",
      },
      {
        carSlug: "mitsubishi-pajero-sport-dakar-4x2-2022",
        refCode: "SALES01",
        buyerName: "Arif Nugroho (Demo)",
        buyerCity: "Sukoharjo",
        sourceChannel: "TIKTOK",
        simulationSummary: "DP 25% | Tenor 48 bln | Est. Rp 9.920.000/bln (Konvensional)",
        stage: LeadStage.BOOKED,
        notes: "Tanda jadi masuk, proses verifikasi berkas leasing berjalan.",
      },
      {
        carSlug: "hyundai-stargazer-prime-ivt-2023",
        refCode: "MASDUL",
        buyerName: "Siti Rahmawati (Demo)",
        buyerCity: "Boyolali",
        sourceChannel: "FB_MARKETPLACE",
        simulationSummary: "Pembelian Tunai (Cash)",
        stage: LeadStage.SOLD,
        notes: "Transaksi tunai selesai, serah terima unit dan BPKB lengkap.",
      },
      {
        carSlug: "toyota-fortuner-2-8-gr-sport-4x2-2023",
        refCode: "SALES02",
        buyerName: "Dimas Pratama (Demo)",
        buyerCity: "Klaten",
        sourceChannel: "WEB_DIRECT",
        simulationSummary: "DP 20% | Tenor 60 bln | Est. Rp 9.880.000/bln (Konvensional)",
        stage: LeadStage.NEW,
        notes: "Menanyakan ketersediaan tukar tambah dengan SUV tahun 2019.",
      },
      {
        carSlug: "honda-civic-rs-1-5-turbo-2022",
        refCode: "DIRECT",
        buyerName: "Fajar Kurniawan (Demo)",
        buyerCity: "Sragen",
        sourceChannel: "WEB_DIRECT",
        simulationSummary: "DP 35% | Tenor 36 bln | Est. Rp 10.120.000/bln (Syariah)",
        stage: LeadStage.CONTACTED,
        notes: "Tertarik inspeksi fisik minggu depan, menunggu konfirmasi jadwal.",
      },
    ];

    for (const lead of sampleLeads) {
      const carId = carsBySlug.get(lead.carSlug);
      const salesId = usersByCode.get(lead.refCode);
      if (!carId || !salesId) continue;

      await prisma.lead.create({
        data: {
          carId,
          salesId,
          referralCodeUsed: lead.refCode,
          buyerName: lead.buyerName,
          buyerCity: lead.buyerCity,
          sourceChannel: lead.sourceChannel,
          simulationSummary: lead.simulationSummary,
          stage: lead.stage,
          notes: lead.notes,
        },
      });
    }
  }

  console.log(
    `Seed completed: ${DEMO_USERS.length} users, ${DEMO_CARS.length} cars, 1 financing config, and sample leads.`
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
