// Mock AI valuation — deterministic formula with a small "thinking" delay
// to give the demo an AI feel without an external API.

import type { CarWithHistory } from "./types";

export interface PriceEstimate {
  estimatedPrice: number;
  reasoning: string;
  basePrice: number;
  adjustments: { label: string; amount: number }[];
}

function brandBase(brand: string, year: number): number {
  const normalized = brand.trim().toLowerCase();
  const base: Record<string, number> = {
    volkswagen: 950000,
    bmw: 1650000,
    mercedes: 1850000,
    audi: 1550000,
    toyota: 1100000,
    honda: 1000000,
    hyundai: 850000,
    renault: 700000,
    fiat: 600000,
    ford: 800000,
    peugeot: 720000,
    skoda: 880000,
    opel: 700000,
    seat: 780000,
  };
  const matched = Object.entries(base).find(([k]) => normalized.includes(k));
  const start = matched?.[1] ?? 800000;
  // depreciation: ~7% per year
  const yearsOld = Math.max(0, 2026 - year);
  const factor = Math.pow(0.93, yearsOld);
  return Math.round(start * factor);
}

export async function estimatePrice(car: CarWithHistory): Promise<PriceEstimate> {
  // simulate model latency
  await new Promise((r) => setTimeout(r, 1100 + Math.random() * 800));

  const basePrice = brandBase(car.brand, car.year);
  const adjustments: { label: string; amount: number }[] = [];

  // Mileage adjustment
  const expectedKm = (2026 - car.year) * 15000;
  const kmDelta = car.currentMileage - expectedKm;
  if (Math.abs(kmDelta) > 5000) {
    const kmAdj = -Math.round((kmDelta / 1000) * 1500);
    adjustments.push({
      label:
        kmDelta > 0
          ? `Yüksek km (${car.currentMileage.toLocaleString("tr-TR")})`
          : `Düşük km (${car.currentMileage.toLocaleString("tr-TR")})`,
      amount: kmAdj,
    });
  }

  // Accident penalty
  const accidents = car.history.filter((e) => e.eventType === "ACCIDENT").length;
  if (accidents > 0) {
    adjustments.push({
      label: `${accidents} kaza kaydı`,
      amount: -Math.round(basePrice * 0.08 * accidents),
    });
  }

  // Part change penalty (lighter)
  const parts = car.history.filter((e) => e.eventType === "PART_CHANGE").length;
  if (parts > 0) {
    adjustments.push({
      label: `${parts} parça değişimi`,
      amount: -Math.round(basePrice * 0.02 * parts),
    });
  }

  // Inspection bonus
  const inspections = car.history.filter((e) => e.eventType === "INSPECTION").length;
  if (inspections >= 2) {
    adjustments.push({
      label: "Düzenli muayene geçmişi",
      amount: Math.round(basePrice * 0.03),
    });
  }

  // Expertise bonus
  const recentExpertise = car.history.find(
    (e) => e.eventType === "EXPERTISE" && Date.now() - e.timestamp < 365 * 24 * 60 * 60 * 1000
  );
  if (recentExpertise) {
    adjustments.push({
      label: "Güncel ekspertiz raporu",
      amount: Math.round(basePrice * 0.025),
    });
  }

  const total = adjustments.reduce((sum, a) => sum + a.amount, basePrice);
  const estimatedPrice = Math.max(Math.round(basePrice * 0.4), total);

  let reasoning = "";
  if (accidents === 0 && parts === 0) {
    reasoning =
      "Hasar kaydı bulunmaması ve düzenli muayene geçmişi sayesinde ortalama piyasa değerinin üzerinde fiyatlanıyor.";
  } else if (accidents > 0) {
    reasoning = `${accidents} adet kaza kaydı tahmini fiyatı düşürdü; tampon değişimi belgeli olduğundan büyük bir indirim uygulanmadı.`;
  } else {
    reasoning = "Bakım geçmişi temiz; tek dikkat edilen unsur kilometresi.";
  }

  return { estimatedPrice, reasoning, basePrice, adjustments };
}

export function formatTRY(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(amount);
}
