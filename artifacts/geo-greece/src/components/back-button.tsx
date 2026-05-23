import { useCallback } from "react";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

interface BackButtonProps {
  className?: string;
}

export function BackButton({ className = "" }: BackButtonProps) {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      setLocation("/");
    }
  }, [setLocation]);

  return (
    <button
      onClick={handleBack}
      className={`inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors group ${className}`}
    >
      <span className="flex items-center justify-center w-8 h-8 rounded-full border border-border/60 bg-secondary/40 group-hover:border-primary/60 group-hover:bg-primary/10 transition-all">
        <ArrowLeft className="w-4 h-4" />
      </span>
      <span className="font-medium">{t("Πίσω", "უკან")}</span>
    </button>
  );
}
