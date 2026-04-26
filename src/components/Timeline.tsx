import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Sparkles,
  UserCheck,
  Wrench,
  Cog,
} from "lucide-react";
import type { CarEvent, EventType } from "@/lib/types";
import { EVENT_LABELS, EVENT_TONES } from "@/lib/types";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { shortAddr, shortHash } from "@/lib/mock-chain";

const ICON_MAP: Record<EventType, React.ComponentType<{ className?: string }>> = {
  MINT: Sparkles,
  INSPECTION: CheckCircle2,
  ACCIDENT: AlertTriangle,
  PART_CHANGE: Wrench,
  SERVICE: Cog,
  OWNER_CHANGE: UserCheck,
  EXPERTISE: FileSearch,
};

const TONE_CLASSES: Record<string, { bg: string; ring: string; text: string }> = {
  primary: { bg: "bg-primary/15", ring: "ring-primary/40", text: "text-primary-glow" },
  success: { bg: "bg-success/15", ring: "ring-success/40", text: "text-success" },
  warning: { bg: "bg-warning/15", ring: "ring-warning/40", text: "text-warning" },
  destructive: { bg: "bg-destructive/15", ring: "ring-destructive/40", text: "text-destructive" },
  accent: { bg: "bg-accent/15", ring: "ring-accent/40", text: "text-accent" },
};

interface TimelineProps {
  events: CarEvent[];
  compact?: boolean;
}

export function Timeline({ events, compact = false }: TimelineProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
        Henüz kayıtlı olay yok.
      </div>
    );
  }

  // Newest first for display
  const sorted = [...events].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="relative">
      <div className="absolute left-[19px] top-3 bottom-3 w-px timeline-line" />
      <ul className="space-y-4">
        {sorted.map((evt, idx) => {
          const Icon = ICON_MAP[evt.eventType];
          const tone = TONE_CLASSES[EVENT_TONES[evt.eventType]];
          return (
            <li
              key={evt.id}
              className="relative pl-12 animate-fade-up"
              style={{ animationDelay: `${idx * 70}ms` }}
            >
              <div
                className={`absolute left-0 top-1 flex h-10 w-10 items-center justify-center rounded-full ${tone.bg} ring-2 ${tone.ring} backdrop-blur`}
              >
                <Icon className={`h-5 w-5 ${tone.text}`} />
              </div>

              <div
                className={`gradient-card rounded-xl p-4 shadow-card transition hover:shadow-elevated ${
                  evt.eventType === "ACCIDENT" ? "ring-1 ring-destructive/30" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold">
                      {EVENT_LABELS[evt.eventType]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      • {evt.mileage.toLocaleString("tr-TR")} km
                    </span>
                  </div>
                  <time className="text-xs text-muted-foreground tabular-nums">
                    {format(new Date(evt.timestamp), "d MMM yyyy", { locale: tr })}
                  </time>
                </div>
                {!compact && (
                  <p className="text-sm text-foreground/85 leading-relaxed">{evt.description}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {evt.recordedByLabel}
                  </span>
                  <span className="font-mono">{shortAddr(evt.recordedBy)}</span>
                  <span className="font-mono opacity-70">tx: {shortHash(evt.txHash)}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
