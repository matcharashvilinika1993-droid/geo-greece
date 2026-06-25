import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Search,
  Heart,
  PlusCircle,
  Globe,
  LogOut,
  ChevronDown,
  MessageSquare,
  User,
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
          <div className="flex items-center gap-4">
            {/* Language toggle */}
            <div className="flex items-center bg-secondary/50 rounded-full p-1 scale-90">
              <button
                onClick={() => setLanguage("el")}
                className={`text-[10px] font-bold px-1.5 py-1 rounded-full transition-colors flex items-center gap-0.5 ${language === "el" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                EL
              </button>
              <button
                onClick={() => setLanguage("ka")}
                className={`text-[10px] font-bold px-1.5 py-1 rounded-full transition-colors flex items-center gap-0.5 ${language === "ka" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                KA
              </button>
            </div>

            {/* Chat icon */}
            <Link href="/messages">
              <div className="flex flex-col items-center justify-center cursor-pointer text-muted-foreground hover:text-primary transition-colors">
                <div className="relative">
                  <MessageSquare className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[9px] font-bold leading-none ring-1 ring-background">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium mt-0.5">
                  {t("Μηνύματα", "ჩატი")}
                </span>
              </div>
            </Link>

            {/* User area */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex flex-col items-center justify-center text-muted-foreground hover:text-primary transition-colors text-sm font-medium"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                  <span className="text-[10px] font-medium mt-0.5 max-w-[50px] truncate">
                    {user.name}
                  </span>
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-44 bg-card border border-border/60 rounded-xl shadow-lg z-50 py-1 overflow-hidden">
                    <Link
                      href={`/profile/${user.userId}`}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-secondary transition-colors"
                    >
                      <User className="w-4 h-4 text-muted-foreground" />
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
              <button
                className="flex flex-col items-center justify-center text-muted-foreground hover:text-primary transition-colors"
                onClick={() => setAuthOpen(true)}
              >
                <User className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5">
                  {t("Σύνδεση", "შესვლა")}
                </span>
              </button>
            )}

            {/* Post icon */}
            <Link href="/post">
              <div className="flex flex-col items-center justify-center cursor-pointer text-muted-foreground hover:text-primary transition-colors">
                <PlusCircle className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5">
                  {t("Καταχώρηση", "დამატება")}
                </span>
              </div>
            </Link>
          </div>
        </div>
      </header>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleLogin}
      />
    </>
  );
}
