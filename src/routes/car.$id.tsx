import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Sparkles, Loader2, TrendingUp, ExternalLink, ArrowLeft } from "lucide-react";
import { useCarStore } from "@/lib/store";
import { CarHeaderCard } from "@/components/CarHeaderCard";
import { Timeline } from "@/components/Timeline";
import { estimatePrice, formatTRY, type PriceEstimate } from "@/lib/ai-pricing";
import type { CarWithHistory } from "@/lib/types";

export const Route = createFileRoute("/car/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Araç #${params.id} — On-chain Geçmiş — CarChain` },
      {
        name: "description",
        content:
          "Bu araç için blockchain'de doğrulanmış tam geçmiş: kaza, parça değişimi, muayene ve AI fiyat tahmini.",
      },
    ],
  }),
  component: CarPage,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Bir hata oluştu</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          Tekrar dene
        </button>
      </div>
    );
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">404</p>
      <h1 className="mt-3 font-display text-4xl font-bold gradient-text">Araç bulunamadı</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Bu Token ID için blockchain'de kayıt bulunmuyor.
      </p>
      <Link
        to="/query"
        className="mt-6 inline-flex items-center gap-2 rounded-lg glass px-5 py-2.5 text-sm font-medium hover:bg-secondary/50"
      >
        <ArrowLeft className="h-4 w-4" />
        Sorgu sayfasına dön
      </Link>
    </div>
  ),
});

function CarPage() {
  const { id } = Route.useParams();
  const tokenId = Number(id);
  // Subscribe to cars so updates from /event re-render this page
  const cars = useCarStore((s) => s.cars);
  const car = cars.get(tokenId)
    ? useCarStore.getState().getCar(tokenId)
    : null;

  if (!Number.isFinite(tokenId) || !car) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
          Token #{id}
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold gradient-text">
          Araç bulunamadı
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Bu Token ID için blockchain'de kayıt bulunmuyor.
        </p>
        <Link
          to="/query"
          className="mt-6 inline-flex items-center gap-2 rounded-lg glass px-5 py-2.5 text-sm font-medium hover:bg-secondary/50"
        >
          <ArrowLeft className="h-4 w-4" />
          Sorgu sayfasına dön
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
      <Link
        to="/query"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Tüm araçlar
      </Link>

      <CarHeaderCard car={car} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <section>
          <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
            On-chain Geçmiş
            <span className="text-xs font-normal text-muted-foreground">
              {car.history.length} olay · append-only
            </span>
          </h2>
          <Timeline events={car.history} />

          <div className="mt-6 text-center">
            <a
              href={`https://amoy.polygonscan.com/token/0xCarChain?a=${car.tokenId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg glass px-4 py-2.5 text-xs font-medium hover:bg-secondary/50 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Polygonscan'de doğrula
            </a>
          </div>
        </section>

        <aside className="space-y-4">
          <ValuationCard car={car} key={car.history.length} />
          <FactsCard car={car} />
        </aside>
      </div>
    </div>
  );
}

function ValuationCard({ car }: { car: CarWithHistory }) {
  const [estimate, setEstimate] = useState<PriceEstimate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    estimatePrice(car).then((e) => {
      if (!cancelled) {
        setEstimate(e);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [car]);

  return (
    <div className="gradient-card rounded-2xl p-6 shadow-elevated relative overflow-hidden animate-fade-up">
      <div
        className="absolute inset-0 opacity-50 pointer-events-none"
        style={{ background: "var(--gradient-hero)" }}
      />
      <div className="relative">
        <div className="flex items-center gap-2 text-xs">
          <Sparkles className="h-3.5 w-3.5 text-primary-glow" />
          <span className="font-semibold uppercase tracking-wider text-primary-glow">
            AI Değerleme
          </span>
        </div>

        {loading || !estimate ? (
          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary-glow" />
              Geçmiş analiz ediliyor…
            </div>
            <div className="h-9 rounded-lg bg-muted/40 animate-pulse" />
            <div className="h-3 w-3/4 rounded bg-muted/40 animate-pulse" />
            <div className="h-3 w-2/3 rounded bg-muted/40 animate-pulse" />
          </div>
        ) : (
          <>
            <div className="mt-3 text-[11px] text-muted-foreground">Tahmini Piyasa Değeri</div>
            <div className="mt-1 font-display text-3xl sm:text-4xl font-bold gradient-text tabular-nums">
              {formatTRY(estimate.estimatedPrice)}
            </div>

            <div className="mt-4 space-y-1.5 text-xs">
              <Adjustment label="Marka taban değeri" amount={estimate.basePrice} positive />
              {estimate.adjustments.map((a) => (
                <Adjustment key={a.label} label={a.label} amount={a.amount} />
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-border/60 text-xs text-muted-foreground leading-relaxed flex gap-2">
              <TrendingUp className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary-glow" />
              <span>{estimate.reasoning}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Adjustment({
  label,
  amount,
  positive,
}: {
  label: string;
  amount: number;
  positive?: boolean;
}) {
  const isPositive = positive || amount > 0;
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-mono ${isPositive ? "text-success" : "text-destructive"}`}>
        {amount > 0 ? "+" : ""}
        {formatTRY(amount)}
      </span>
    </div>
  );
}

function FactsCard({ car }: { car: CarWithHistory }) {
  const accidents = car.history.filter((e) => e.eventType === "ACCIDENT").length;
  const parts = car.history.filter((e) => e.eventType === "PART_CHANGE").length;
  const inspections = car.history.filter((e) => e.eventType === "INSPECTION").length;
  const services = car.history.filter((e) => e.eventType === "SERVICE").length;

  return (
    <div className="gradient-card rounded-2xl p-6 shadow-card">
      <h3 className="font-display font-semibold text-sm uppercase tracking-wider text-muted-foreground">
        Geçmiş Özeti
      </h3>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <FactBox label="Kaza" value={accidents} tone="destructive" />
        <FactBox label="Parça" value={parts} tone="warning" />
        <FactBox label="Muayene" value={inspections} tone="success" />
        <FactBox label="Servis" value={services} tone="accent" />
      </div>
    </div>
  );
}

function FactBox({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "destructive" | "warning" | "success" | "accent";
}) {
  const tones: Record<string, string> = {
    destructive: "text-destructive bg-destructive/10 ring-destructive/30",
    warning: "text-warning bg-warning/10 ring-warning/30",
    success: "text-success bg-success/10 ring-success/30",
    accent: "text-accent bg-accent/10 ring-accent/30",
  };
  return (
    <div className={`rounded-xl ring-1 px-3 py-3 ${tones[tone]}`}>
      <div className="font-display text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-[10px] uppercase tracking-wider opacity-80 mt-0.5">{label}</div>
    </div>
  );
}
