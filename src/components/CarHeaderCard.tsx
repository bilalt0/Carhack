import type { CarWithHistory } from "@/lib/types";
import { shortAddr } from "@/lib/mock-chain";
import { Hash, Gauge, Calendar, MapPin } from "lucide-react";

interface CarHeaderCardProps {
  car: CarWithHistory;
}

export function CarHeaderCard({ car }: CarHeaderCardProps) {
  return (
    <div className="relative overflow-hidden gradient-card rounded-2xl p-6 sm:p-8 shadow-elevated">
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{ background: "var(--gradient-hero)" }}
      />
      <div className="relative">
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-1 text-[11px] font-medium text-success ring-1 ring-success/30">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            Blockchain'de doğrulandı
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary-glow ring-1 ring-primary/30">
            <Hash className="h-3 w-3" /> Token #{car.tokenId}
          </span>
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          {car.brand} <span className="gradient-text">{car.model}</span>
        </h2>
        <p className="text-sm text-muted-foreground mt-1 font-mono">VIN {car.vin}</p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat icon={Calendar} label="Üretim Yılı" value={String(car.year)} />
          <Stat icon={MapPin} label="Plaka" value={car.plateNumber} />
          <Stat
            icon={Gauge}
            label="Güncel Km"
            value={car.currentMileage.toLocaleString("tr-TR")}
          />
          <Stat icon={Hash} label="Olay Sayısı" value={String(car.history.length)} />
        </div>

        <div className="mt-5 pt-5 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-muted-foreground">
            Güncel sahip:{" "}
            <span className="font-mono text-foreground">{shortAddr(car.currentOwner)}</span>
          </div>
          <a
            href={`https://amoy.polygonscan.com/tx/${car.mintTxHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-glow hover:text-primary-glow/80 transition"
          >
            Polygonscan'de görüntüle →
          </a>
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-surface/50 backdrop-blur px-3 py-2.5 ring-1 ring-border/50">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="mt-1 font-display text-base font-semibold tabular-nums">{value}</div>
    </div>
  );
}
