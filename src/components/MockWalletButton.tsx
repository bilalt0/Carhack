import { useState, useEffect } from "react";
import { Wallet, ChevronDown, LogOut, Copy, Check } from "lucide-react";
import { mockWallet, shortAddr, RECORDERS } from "@/lib/mock-chain";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const STORAGE_KEY = "carchain:wallet";

interface WalletState {
  address: string;
  label: string;
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setWallet(JSON.parse(raw));
      } catch {
        /* noop */
      }
    }
  }, []);

  const connect = (label?: string, address?: string) => {
    const w: WalletState = {
      address: address ?? mockWallet(),
      label: label ?? "Bağlı Cüzdan",
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(w));
    setWallet(w);
    return w;
  };

  const disconnect = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setWallet(null);
  };

  return { wallet, connect, disconnect };
}

export function MockWalletButton() {
  const { wallet, connect, disconnect } = useWallet();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!wallet) return;
    navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!wallet) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 glow-primary">
            <Wallet className="h-4 w-4" />
            <span className="hidden sm:inline">Cüzdan Bağla</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Demo rolü seç
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {Object.values(RECORDERS).map((r) => (
            <DropdownMenuItem
              key={r.address}
              onClick={() => connect(r.label, r.address)}
              className="cursor-pointer"
            >
              <div className="flex flex-col">
                <span className="text-sm font-medium">{r.label}</span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {shortAddr(r.address)}
                </span>
              </div>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => connect("Bireysel Kullanıcı")} className="cursor-pointer">
            <span className="text-sm">Rastgele bireysel cüzdan</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="inline-flex items-center gap-2 rounded-lg glass px-3 py-2 text-sm font-medium hover:bg-secondary/40 transition">
          <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
          <div className="flex flex-col items-start leading-tight">
            <span className="text-xs text-muted-foreground">{wallet.label}</span>
            <span className="font-mono text-xs">{shortAddr(wallet.address)}</span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>{wallet.label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleCopy} className="cursor-pointer">
          {copied ? (
            <>
              <Check className="h-4 w-4 mr-2 text-success" /> Kopyalandı
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 mr-2" /> Adresi kopyala
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={disconnect} className="cursor-pointer text-destructive focus:text-destructive">
          <LogOut className="h-4 w-4 mr-2" /> Bağlantıyı kes
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
