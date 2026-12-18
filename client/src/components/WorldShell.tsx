import type { ReactNode } from "react";
import { Home, LogOut, UserRound, WalletCards, Landmark } from "lucide-react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import type { PublicIksimUser } from "@/lib/iksimTypes";

export type WorldSection = "home" | "profile" | "wallet" | "treasury";

export default function WorldShell({
  user,
  active,
  children,
}: {
  user: PublicIksimUser;
  active: WorldSection;
  children: ReactNode;
}) {
  const utils = trpc.useUtils();
  const [, setLocation] = useLocation();
  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      utils.auth.me.setData(undefined, null);
      await utils.auth.me.invalidate();
      setLocation("/");
    },
  });
  const nav = [
    { id: "home", href: "/", label: "الرئيسية", icon: Home },
    { id: "profile", href: "/profile", label: "الملف", icon: UserRound },
    { id: "wallet", href: "/wallet", label: "المحفظة", icon: WalletCards },
    ...(user.role === "admin" ? [{ id: "treasury", href: "/treasury", label: "الخزينة", icon: Landmark }] : []),
  ] as const;

  return (
    <div className="world-shell" dir="rtl">
      <div className="world-ambient" aria-hidden="true">
        <div className="ambient-grid" />
        <div className="ambient-glow ambient-glow-one" />
        <div className="ambient-glow ambient-glow-two" />
        <img className="ambient-logo" src="/assets/icons/iksim-512.png" alt="" />
        <span className="ambient-orbit ambient-orbit-one" />
        <span className="ambient-orbit ambient-orbit-two" />
        <span className="ambient-particle particle-one" />
        <span className="ambient-particle particle-two" />
        <span className="ambient-particle particle-three" />
      </div>
      <header className="app-header">
        <Link href="/" className="brand-lockup" aria-label="IKSIM — الرئيسية">
          <img src="/assets/icons/iksim-192.png" alt="" className="brand-mark" />
          <span><strong>IKSIM</strong><small>عالم إقسم المستقل</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="التنقل الرئيسي">
          {nav.map(item => {
            const Icon = item.icon;
            return <Link key={item.id} href={item.href} className={active === item.id ? "nav-link active" : "nav-link"}>
              <Icon size={17} strokeWidth={1.8} />{item.label}
            </Link>;
          })}
        </nav>
        <div className="account-tools">
          <span className="account-name">{user.username}</span>
          <button className="icon-button" type="button" aria-label="تسجيل الخروج" title="تسجيل الخروج" disabled={logout.isPending} onClick={() => logout.mutate()}>
            <LogOut size={18} />
          </button>
        </div>
      </header>
      <main className="app-main">{children}</main>
      <nav className="mobile-nav" aria-label="التنقل الرئيسي">
        {nav.map(item => {
          const Icon = item.icon;
          return <Link key={item.id} href={item.href} className={active === item.id ? "mobile-nav-item active" : "mobile-nav-item"}>
            <Icon size={19} strokeWidth={1.8} /><span>{item.label}</span>
          </Link>;
        })}
      </nav>
    </div>
  );
}
