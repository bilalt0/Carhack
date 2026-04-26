// In-memory NFT registry simulated with Zustand.
// Reflects ERC-721 contract behavior: append-only history, VIN→tokenId mapping.

import { create } from "zustand";
import type { Car, CarEvent, CarWithHistory, EventType } from "./types";
import { mockIpfs, mockTxHash, mockWallet, RECORDERS } from "./mock-chain";

interface CarStore {
  cars: Map<number, Car>;
  history: Map<number, CarEvent[]>;
  vinToTokenId: Map<string, number>;
  nextTokenId: number;

  mintCar: (input: {
    vin: string;
    brand: string;
    model: string;
    year: number;
    plateNumber: string;
    initialMileage: number;
    owner?: string;
    recordedByLabel?: string;
    recordedBy?: string;
  }) => { tokenId: number; txHash: string };

  addEvent: (input: {
    tokenId: number;
    eventType: EventType;
    mileage: number;
    description: string;
    recordedBy: string;
    recordedByLabel: string;
  }) => { txHash: string };

  getCar: (tokenId: number) => CarWithHistory | null;
  findByVin: (vin: string) => CarWithHistory | null;
  findByQuery: (query: string) => CarWithHistory | null;
  listCars: () => CarWithHistory[];
}

function buildHistoryView(
  car: Car,
  history: CarEvent[]
): CarWithHistory {
  const sorted = [...history].sort((a, b) => a.timestamp - b.timestamp);
  const currentMileage = sorted.reduce((max, e) => Math.max(max, e.mileage), 0);
  return { ...car, history: sorted, currentMileage };
}

export const useCarStore = create<CarStore>((set, get) => ({
  cars: new Map(),
  history: new Map(),
  vinToTokenId: new Map(),
  nextTokenId: 1,

  mintCar: ({ vin, brand, model, year, plateNumber, initialMileage, owner, recordedByLabel, recordedBy }) => {
    const state = get();
    const normVin = vin.toUpperCase().trim();
    if (state.vinToTokenId.has(normVin)) {
      throw new Error("Bu VIN için zaten bir NFT mintlenmiş.");
    }
    const tokenId = state.nextTokenId;
    const txHash = mockTxHash();
    const ownerAddr = owner ?? mockWallet();
    const recorderAddr = recordedBy ?? RECORDERS.FACTORY.address;
    const recorderLabel = recordedByLabel ?? RECORDERS.FACTORY.label;
    const now = Date.now();

    const car: Car = {
      tokenId,
      vin: normVin,
      brand: brand.trim(),
      model: model.trim(),
      year,
      plateNumber: plateNumber.toUpperCase().trim(),
      currentOwner: ownerAddr,
      mintedAt: now,
      mintTxHash: txHash,
    };
    const mintEvent: CarEvent = {
      id: `${tokenId}-0`,
      eventType: "MINT",
      timestamp: now,
      mileage: initialMileage,
      description: `${brand} ${model} aracı blockchain'e tescil edildi.`,
      ipfsHash: mockIpfs(),
      recordedBy: recorderAddr,
      recordedByLabel: recorderLabel,
      txHash,
    };

    set((s) => {
      const cars = new Map(s.cars).set(tokenId, car);
      const history = new Map(s.history).set(tokenId, [mintEvent]);
      const vinToTokenId = new Map(s.vinToTokenId).set(normVin, tokenId);
      return { cars, history, vinToTokenId, nextTokenId: tokenId + 1 };
    });

    return { tokenId, txHash };
  },

  addEvent: ({ tokenId, eventType, mileage, description, recordedBy, recordedByLabel }) => {
    const state = get();
    const car = state.cars.get(tokenId);
    if (!car) throw new Error("Araç bulunamadı");
    const list = state.history.get(tokenId) ?? [];
    const txHash = mockTxHash();
    const evt: CarEvent = {
      id: `${tokenId}-${list.length}`,
      eventType,
      timestamp: Date.now(),
      mileage,
      description,
      ipfsHash: mockIpfs(),
      recordedBy,
      recordedByLabel,
      txHash,
    };
    set((s) => {
      const history = new Map(s.history);
      history.set(tokenId, [...(s.history.get(tokenId) ?? []), evt]);
      return { history };
    });
    return { txHash };
  },

  getCar: (tokenId) => {
    const s = get();
    const car = s.cars.get(tokenId);
    if (!car) return null;
    return buildHistoryView(car, s.history.get(tokenId) ?? []);
  },

  findByVin: (vin) => {
    const s = get();
    const tokenId = s.vinToTokenId.get(vin.toUpperCase().trim());
    if (!tokenId) return null;
    return s.getCar(tokenId);
  },

  findByQuery: (query) => {
    const s = get();
    const trimmed = query.trim();
    if (!trimmed) return null;
    // try numeric tokenId
    const asNum = Number(trimmed);
    if (Number.isFinite(asNum) && asNum > 0 && s.cars.has(asNum)) {
      return s.getCar(asNum);
    }
    // try VIN
    const byVin = s.findByVin(trimmed);
    if (byVin) return byVin;
    // try plate
    const upper = trimmed.toUpperCase();
    for (const [, car] of s.cars) {
      if (car.plateNumber.replace(/\s+/g, "") === upper.replace(/\s+/g, "")) {
        return s.getCar(car.tokenId);
      }
    }
    return null;
  },

  listCars: () => {
    const s = get();
    return Array.from(s.cars.values()).map((c) =>
      buildHistoryView(c, s.history.get(c.tokenId) ?? [])
    );
  },
}));

// ─── Demo seed ───────────────────────────────────────────────────────────────
// Sunum sırasında "hazır" araç olarak gösterilecek 2019 Volkswagen Polo.
// Eager: store oluşturulduğu anda hem SSR hem client'ta çalışır.
let seeded = false;
export function seedDemoData() {
  if (seeded) return;
  if (useCarStore.getState().cars.size > 0) {
    seeded = true;
    return;
  }
  seeded = true;
  const store = useCarStore.getState();
  const ownerWallet = "0x9f1e7a4c8b3d2f5e6a07c9b14d8e2f3a5b6c7d80";

  const { tokenId } = store.mintCar({
    vin: "WVWZZZ6RZKU123456",
    brand: "Volkswagen",
    model: "Polo 1.0 TSI Comfortline",
    year: 2019,
    plateNumber: "34 ABC 123",
    initialMileage: 0,
    owner: ownerWallet,
    recordedBy: RECORDERS.FACTORY.address,
    recordedByLabel: RECORDERS.FACTORY.label,
  });

  // Override mint timestamp to 2019 for realism
  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();
  type SeedEvt = {
    eventType: CarEvent["eventType"];
    daysAgo: number;
    mileage: number;
    description: string;
    recordedBy: string;
    recordedByLabel: string;
  };
  const events: SeedEvt[] = [
    {
      eventType: "MINT",
      daysAgo: 365 * 7,
      mileage: 0,
      description: "Volkswagen Polo aracı blockchain'e tescil edildi (Mart 2019).",
      recordedBy: RECORDERS.FACTORY.address,
      recordedByLabel: RECORDERS.FACTORY.label,
    },
    {
      eventType: "INSPECTION",
      daysAgo: 365 * 5,
      mileage: 32000,
      description: "İlk fenni muayene başarıyla tamamlandı. Tüm sistemler uygun.",
      recordedBy: RECORDERS.TUVTURK.address,
      recordedByLabel: RECORDERS.TUVTURK.label,
    },
    {
      eventType: "ACCIDENT",
      daysAgo: 365 * 4 + 30,
      mileage: 58000,
      description: "Arka tampon hasarı — düşük hızda çarpışma. Şasi sağlam.",
      recordedBy: RECORDERS.INSURANCE.address,
      recordedByLabel: RECORDERS.INSURANCE.label,
    },
    {
      eventType: "PART_CHANGE",
      daysAgo: 365 * 4 + 28,
      mileage: 58100,
      description: "Arka tampon orijinal yedek parça ile değiştirildi.",
      recordedBy: RECORDERS.SERVICE.address,
      recordedByLabel: RECORDERS.SERVICE.label,
    },
    {
      eventType: "INSPECTION",
      daysAgo: 365 * 3,
      mileage: 71500,
      description: "İkinci fenni muayene başarılı. Fren sistemi yenilendi.",
      recordedBy: RECORDERS.TUVTURK.address,
      recordedByLabel: RECORDERS.TUVTURK.label,
    },
    {
      eventType: "EXPERTISE",
      daysAgo: 180,
      mileage: 89000,
      description:
        "Bağımsız ekspertiz: Genel durum iyi, motor sağlam, boya ve kaporta orijinal.",
      recordedBy: RECORDERS.EXPERTISE.address,
      recordedByLabel: RECORDERS.EXPERTISE.label,
    },
  ];

  // Replace seeded mint event + add the rest with custom timestamps
  useCarStore.setState((s) => {
    const car = s.cars.get(tokenId)!;
    const newCars = new Map(s.cars);
    newCars.set(tokenId, { ...car, mintedAt: now - events[0].daysAgo * day });
    const newHistory = new Map(s.history);
    newHistory.set(
      tokenId,
      events.map((e, i) => ({
        id: `${tokenId}-${i}`,
        eventType: e.eventType,
        timestamp: now - e.daysAgo * day,
        mileage: e.mileage,
        description: e.description,
        ipfsHash: mockIpfs(),
        recordedBy: e.recordedBy,
        recordedByLabel: e.recordedByLabel,
        txHash: mockTxHash(),
      }))
    );
    return { cars: newCars, history: newHistory };
  });
}

// Eager seed at module load — guarantees demo data exists on both
// server and client renders, fixing 404s for direct /car/1 navigation.
seedDemoData();

