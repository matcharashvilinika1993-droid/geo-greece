import { Home, Search, Plus, MessageCircle, User } from "lucide-react";
import { Link, useLocation } from "wouter";

export function MobileBottomNav() {
  const [location] = useLocation();

  const items = [
    { href: "/", icon: Home, label: "მთავარი" },
    { href: "/search", icon: Search, label: "ძებნა" },
    { href: "/post", icon: Plus, label: "დამატება" },
    { href: "/messages", icon: MessageCircle, label: "ჩატი" },
    { href: "/shopper", icon: User, label: "პროფილი" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
      <div className="relative bg-[#061428] border-t border-yellow-500/20 backdrop-blur-xl">
        <div className="flex items-center justify-around h-16 relative">
          {items.map((item) => {
            const Icon = item.icon;
            const active = location === item.href;

            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex flex-col items-center justify-center text-xs cursor-pointer ${
                    item.href === "/post" ? "relative -mt-6" : ""
                  } ${active ? "text-yellow-400" : "text-slate-400"}`}
                >
                  <Icon
                    className={`mb-1 ${
                      item.href === "/post" ? "w-7 h-7" : "w-5 h-5"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
