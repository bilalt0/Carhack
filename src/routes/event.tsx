import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, Loader2, CheckCircle2, FilePlus2, AlertCircle } from "lucide-react";
import { useCarStore } from "@/lib/store";
import { useWallet } from "@/components/MockWalletButton";
import type { CarWithHistory, EventType } from "@/lib/types";
import { EVENT_LABELS } from "@/lib/types";
import { Timeline } from "@/components/Timeline";
import { toast } from "sonner";

export const Route = createFileRoute("/event")({
  head: () => ({
    meta: [
      { title: "Olay Ekle — Sanayici / Sigorta Paneli — CarChain" },
      {
        name: "description",
        content:
          "Yetkili kurum olarak araca kaza, parça değişimi, servis veya muayene kaydı ekleyin. Tüm kayıtlar blockchain'e mühürlenir.",
      },
    ],
  }),
  component: EventPage,
});

const EVENT_OPTIONS: { value: EventType; label: string }[] = [
  { value: "INSPECTION", label: EVENT_LABELS.INSPECTION },
  { value: "ACCIDENT", label: EVENT_LABELS.ACCIDENT },
  { value: "PART_CHANGE", label: EVENT_LABELS.PART_CHANGE },
  { value: "SERVICE", label: EVENT_LABELS.SERVICE },
  { value: "EXPERTISE", label: EVENT_LABELS.EXPERTISE },
  { value: "OWNER_CHANGE", label: EVENT_LABELS.OWNER_CHANGE },
];

function EventPage() {
  const { wallet } = useWallet();
  const findByQuery = useCarStore((s) => s.findByQuery);
  const addEvent = useCarStore((s) => s.addEvent);
  const cars = useCarStore((s) => s.cars); // re-render trigger

  const [query, setQuery] = useState("");
  const [foundCar, setFoundCar] = useState<CarWithHistory | null>(null);
  const [searchedNotFound, setSearchedNotFound] = useState(false);

  const [eventType, setEventType] = useState<EventType>("INSPECTION");
  const [mileage, setMileage] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  // Refresh foundCar reactively
  const liveCar = useMemo(() => {
    if (!foundCar) return null;
    return useCarStore.getState().getCar(foundCar.tokenId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foundCar?.tokenId, cars]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchedNotFound(false);
    const car = findByQuery(query);
    if (!car) {
      setFoundCar(null);
      setSearchedNotFound(true);
      return;
    }
    setFoundCar(car);
    setMileage(String(car.currentMileage));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallet) {
      toast.error("Önce yetkili cüzdanınızı bağlayın.");
      return;
    }
    if (!liveCar) {
      toast.error("Önce bir araç bulun.");
      return;
    }
    if (Number(mileage) < liveCar.currentMileage) {
      toast.error(
        `Km değeri mevcut km'den (${liveCar.currentMileage.toLocaleString("tr-TR")}) küçük olamaz.`
      );
      return;
    }
    if (description.trim().length < 5) {
      toast.error("Açıklama çok kısa.");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 900));
    addEvent({
      tokenId: liveCar.tokenId,
      eventType,
      mileage: Number(mileage),
      description: description.trim(),
      recordedBy: wallet.address,
      recordedByLabel: wallet.label,
    });
    toast.success("Olay blockchain'e yazıldı");
    setDescription("");
    setFileName(null);
    setSubmitting(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
      <div className="mb-8 max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.25em] text-primary-glow">
          Ekran 2 · Yetkili Olay Kaydı
        </p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight">
          Sanayici / Sigorta <span className="gradient-text">Paneli</span>
        </h1>
        <p className="mt-3 text-muted-foreground">
          Aracı VIN, Token ID veya plakayla bulun ve yaşadığı olayı (kaza, parça, servis,
          muayene) blockchain'e ekleyin.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        {/* Left: search + form */}
        <div className="space-y-6">
          {/* Search */}
          <div className="gradient-card rounded-2xl p-6 shadow-card">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="VIN, Token ID veya Plaka"
                  className="w-full rounded-lg bg-input border border-border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-gradient-to-r from-primary to-primary-glow px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
              >
                Bul
              </button>
            </form>

            <div className="mt-3 text-[11px] text-muted-foreground">
              Demo: <span className="font-mono">WVWZZZ6RZKU123456</span> ·{" "}
              <span className="font-mono">1</span> ·{" "}
              <span className="font-mono">34 ABC 123</span>
            </div>

            {searchedNotFound && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-destructive/10 ring-1 ring-destructive/30 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <div>Araç bulunamadı. VIN/Token ID/Plaka kontrol edin.</div>
              </div>
            )}

            {liveCar && (
              <div className="mt-4 rounded-xl bg-surface/60 ring-1 ring-border p-4 animate-fade-up">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <span className="font-display font-semibold">
                    {liveCar.brand} {liveCar.model}
                  </span>
                  <span className="text-xs text-primary-glow">#{liveCar.tokenId}</span>
                </div>
                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3">
                  <span>{liveCar.year}</span>
                  <span>{liveCar.plateNumber}</span>
                  <span>{liveCar.currentMileage.toLocaleString("tr-TR")} km</span>
                  <span>{liveCar.history.length} olay</span>
                </div>
              </div>
            )}
          </div>

          {/* Event form */}
          {liveCar && (
            <form
              onSubmit={handleSubmit}
              className="gradient-card rounded-2xl p-6 shadow-card space-y-4 animate-fade-up"
            >
              <div className="flex items-center gap-2 mb-1">
                <FilePlus2 className="h-4 w-4 text-primary-glow" />
                <h3 className="font-display font-semibold">Yeni Olay</h3>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-foreground/80 mb-1.5 block">
                  Olay Tipi
                </span>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as EventType)}
                  className="w-full rounded-lg bg-input border border-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  {EVENT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-foreground/80 mb-1.5 block">
                  Güncel Kilometre
                </span>
                <input
                  type="number"
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  min={liveCar.currentMileage}
                  className="w-full rounded-lg bg-input border border-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  Mevcut: {liveCar.currentMileage.toLocaleString("tr-TR")} km
                </span>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-foreground/80 mb-1.5 block">
                  Açıklama
                </span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Örn: Sol ön çamurluk değiştirildi, orijinal yedek parça kullanıldı."
                  className="w-full rounded-lg bg-input border border-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-foreground/80 mb-1.5 block">
                  Belge Yükle{" "}
                  <span className="text-[10px] text-muted-foreground">
                    (IPFS — opsiyonel, demoda mock)
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer rounded-lg bg-input border border-dashed border-border px-3.5 py-2.5 text-sm text-muted-foreground hover:border-primary/50 transition">
                    <input
                      type="file"
                      onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
                      className="hidden"
                    />
                    {fileName ? (
                      <span className="text-foreground">{fileName}</span>
                    ) : (
                      "Dosya seç…"
                    )}
                  </label>
                </div>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 transition glow-primary disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Yazılıyor…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Olayı Blockchain'e Kaydet
                  </>
                )}
              </button>
              <div className="text-[11px] text-muted-foreground text-center">
                {wallet
                  ? `İmzalayan: ${wallet.label}`
                  : "Cüzdan bağlı değil — kaydetmek için bağlayın"}
              </div>
            </form>
          )}
        </div>

        {/* Right: live timeline */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          {liveCar ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-semibold">Aracın Geçmişi</h3>
                <span className="text-xs text-muted-foreground">
                  {liveCar.history.length} olay · canlı
                </span>
              </div>
              <div className="max-h-[70vh] overflow-y-auto pr-2">
                <Timeline events={liveCar.history} compact />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              Bir araç bulduğunuzda geçmiş timeline'ı burada gözükür.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
