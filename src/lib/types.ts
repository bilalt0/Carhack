// CarChain — domain types
// NFT mantığı in-memory store ile simüle edilir; production'da Polygon Amoy on-chain.

export const EVENT_TYPES = {
  MINT: "MINT",
  INSPECTION: "INSPECTION",
  ACCIDENT: "ACCIDENT",
  PART_CHANGE: "PART_CHANGE",
  SERVICE: "SERVICE",
  OWNER_CHANGE: "OWNER_CHANGE",
  EXPERTISE: "EXPERTISE",
} as const;

export type EventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];

export interface CarEvent {
  id: string;
  eventType: EventType;
  timestamp: number; // unix ms
  mileage: number;
  description: string;
  ipfsHash: string;
  recordedBy: string; // wallet address
  recordedByLabel: string; // human-readable institution
  txHash: string; // mock polygon tx hash
}

export interface Car {
  tokenId: number;
  vin: string;
  brand: string;
  model: string;
  year: number;
  plateNumber: string;
  currentOwner: string;
  mintedAt: number;
  mintTxHash: string;
}

export interface CarWithHistory extends Car {
  history: CarEvent[];
  currentMileage: number;
}

export const EVENT_LABELS: Record<EventType, string> = {
  MINT: "İlk Kayıt",
  INSPECTION: "Fenni Muayene",
  ACCIDENT: "Kaza",
  PART_CHANGE: "Parça Değişimi",
  SERVICE: "Servis & Bakım",
  OWNER_CHANGE: "Sahip Değişikliği",
  EXPERTISE: "Ekspertiz Raporu",
};

export const EVENT_TONES: Record<EventType, "primary" | "success" | "warning" | "destructive" | "accent"> = {
  MINT: "primary",
  INSPECTION: "success",
  ACCIDENT: "destructive",
  PART_CHANGE: "warning",
  SERVICE: "accent",
  OWNER_CHANGE: "primary",
  EXPERTISE: "accent",
};
