import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Search,
  Heart,
  PlusCircle,
  Globe,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/language-context";
import AuthModal from "@/components/auth-modal";
import { useAuth, useAuthActions } from "@/lib/use-auth";
import { useUnreadCount } from "@/lib/use-unread";

export function Header() {
  const { language, setLanguage, t } = useLanguage();
  const { user } = useAuth();
  const { setUser, logout } = useAuthActions();
  const unreadCount = useUnreadCount();
  const [, setLocation] = useLocation();
  const [authOpen, setAuthOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");

  const handleLogin = (u: {
    userId: number;
    name: string;
    phone: string;
    isPhoneVerified?: boolean;
    membershipType?: string | null;
    avatar?: string | null;
  }) => {
    setUser({
      userId: u.userId,
      name: u.name,
      phone: u.phone,
      isPhoneVerified: u.isPhoneVerified ?? true,
      avatar: u.avatar ?? null,
      membershipType: u.membershipType ?? null,
    });
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    setLocation("/");
  };

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = searchQ.trim();
    if (!q) return;
    setLocation(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="flex flex-col items-start leading-none">
              <span className="text-lg md:text-xl font-bold tracking-wider text-primary">
                GEO GREECE
              </span>
              <span className="hidden md:block text-[10px] text-muted-foreground uppercase tracking-widest">
                {t(
                  "Συνδεθείτε • Αγοράστε • Πουλήστε",
                  "იურთიერთეთ • იყიდეთ • გაყიდეთ",
                )}
              </span>
            </div>
          </Link>

          {/* Search */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-xl mx-8 relative"
          >
            <div className="relative w-full flex items-center">
              <Search className="absolute left-3 text-muted-foreground w-4 h-4" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={t("Αναζήτηση...", "ძებნა...")}
                className="w-full h-10 pl-10 pr-4 rounded-full bg-secondary/50 border-border focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm outline-none"
              />
              <Button
                type="submit"
                size="sm"
                className="absolute right-1 h-8 rounded-full rounded-l-none"
              >
                {t("Αναζήτηση", "ძებნა")}
              </Button>
            </div>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Language toggle */}
            <div className="flex items-center bg-secondary/50 rounded-full p-1">
              <button
                onClick={() => setLanguage("el")}
                className={`text-xs px-2 py-1 rounded-full transition-colors flex items-center gap-1 ${language === "el" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Globe className="w-3 h-3" /> EL
              </button>
              <button
                onClick={() => setLanguage("ka")}
                className={`text-xs px-2 py-1 rounded-full transition-colors flex items-center gap-1 ${language === "ka" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Globe className="w-3 h-3" /> KA
              </button>
            </div>

            {/* Chat icon */}
            <Link href="/messages">
              <Button
                variant="ghost"
                size="icon"
                className="relative hover:bg-secondary/50"
              >
                <img
                  src="/chat.png"
                  alt={t("Μηνύματα", "შეტყობინებები")}
                  className="w-7 h-7 object-contain"
                />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold leading-none ring-2 ring-background">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Button>
            </Link>

            <Link href="/favorites">
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-primary hidden sm:flex"
              >
                <Heart className="w-5 h-5" />
              </Button>
            </Link>

            {/* User area */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 rounded-full px-3 py-1.5 bg-secondary/60 hover:bg-secondary transition-colors text-sm font-medium"
                >
                  <img
                    src={user.avatar || "/user.png"}
                    alt={user.name}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                  <span className="max-w-[80px] truncate hidden sm:block">
                    {user.name}
                  </span>
                  <ChevronDown className="w-3 h-3 text-muted-foreground" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-44 bg-card border border-border/60 rounded-xl shadow-lg z-50 py-1 overflow-hidden">
                    <Link
                      href={`/profile/${user.userId}`}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-secondary transition-colors"
                    >
                      <img
                        src="/user.png"
                        alt={t("Προφίλ μου", "ჩემი პროფილი")}
                        className="w-4 h-4 object-contain"
                      />
                      {t("Προφίλ μου", "ჩემი პროფილი")}
                    </Link>
                    <hr className="border-border/40 my-1" />
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> {t("Αποσύνδεση", "გასვლა")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-secondary/50"
                onClick={() => setAuthOpen(true)}
                title={t("Σύνδεση", "შესვლა")}
              >
                <img
                  src="/user.png"
                  alt={t("Σύνδεση", "შესვლა")}
                  className="w-7 h-7 object-contain"
                />
              </Button>
            )}

            <Link href="/post">
              <Button className="flex gap-2 rounded-full">
                <PlusCircle className="w-4 h-4" />
                <span className="hidden md:inline">
                  {t("Καταχώρηση", "განცხადების დამატება")}
                </span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleLogin}
      />

      {dropdownOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setDropdownOpen(false)}
        />
      )}
    </>
  );
}
