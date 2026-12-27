"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  ChevronDown,
  Heart,
  LayoutDashboard,
  ListPlus,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Search,
  Shield,
  Store,
  User,
  Wallet,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import SafeImage from "@/components/ui/SafeImage";
import { useAuth } from "@/context/AuthContext";
import { api, clearApiToken } from "@/lib/api";
import { cn, roleLabel, sellerStatusTone } from "@/lib/format";
import { Badge } from "@/components/ui";

const PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/listings", label: "Browse Listings" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

function dashboardHome(role, sellerStatus) {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller" && sellerStatus === "approved") return "/dashboard/seller";
  return "/dashboard/user";
}

function NotificationRow({ item, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50",
        !item.read && "bg-brand-50/60",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
          item.read ? "bg-slate-100 text-slate-500" : "bg-brand-100 text-brand-700",
        )}
      >
        {item.type.includes("payment") || item.type.includes("order") ? (
          <Package className="h-4 w-4" />
        ) : (
          <BellRing className="h-4 w-4" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-slate-900">{item.title}</span>
          {!item.read ? <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" /> : null}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-slate-600">{item.message}</span>
      </span>
    </button>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, sellerStatus, isAuthenticated, isAdmin, isSeller, isPendingSeller, loading, logout, refresh } =
    useAuth();

  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setNotifLoading(true);
    try {
      const res = await api.get("/api/notifications?limit=15");
      setNotifications(res.data.items || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      /* notifications are non-critical; stay silent */
    } finally {
      setNotifLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }
    loadNotifications();
    const timer = setInterval(loadNotifications, 60000);
    return () => clearInterval(timer);
  }, [isAuthenticated, loadNotifications, user?.id]);

  const onSearchSubmit = (event) => {
    event.preventDefault();
    const q = search.trim();
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : "/listings");
    setMenuOpen(false);
  };

  const openNotification = async (item) => {
    setNotifOpen(false);
    if (!item.read) {
      try {
        await api.patch(`/api/notifications/${item.id}/read`, {});
        setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch {
        /* ignore */
      }
    }
    if (item.link) router.push(item.link);
  };

  const markAllRead = async () => {
    try {
      await api.post("/api/notifications/read-all", {});
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      toast.error(error?.message || "Could not update notifications.");
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    setMenuOpen(false);
    clearApiToken();
    await logout();
    toast.success("You have been signed out.");
    router.push("/");
  };

  const handleRefresh = async () => {
    await refresh();
    toast.success("Account refreshed.");
  };

  const dashHref = dashboardHome(role, sellerStatus);
  const navLinks = [...PUBLIC_LINKS];

  const profileLinks = [
    { href: dashHref, label: "Dashboard", icon: LayoutDashboard },
    ...(isAdmin
      ? [
          { href: "/dashboard/admin/users", label: "Manage users", icon: Shield },
          { href: "/dashboard/admin/orders", label: "Manage orders", icon: Package },
        ]
      : []),
    ...(isSeller
      ? [
          { href: "/dashboard/seller/listings", label: "My listings", icon: Store },
          { href: "/dashboard/seller/sales", label: "My sales", icon: Wallet },
        ]
      : []),
    ...(!isAdmin
      ? [
          { href: "/dashboard/user/orders", label: "My orders", icon: Package },
          { href: "/dashboard/user/wishlist", label: "Wishlist", icon: Heart },
        ]
      : []),
    ...(!isAdmin && !isSeller && !isPendingSeller
      ? [{ href: "/become-seller", label: "Become a seller", icon: Store }]
      : []),
    { href: "/dashboard/profile", label: "Profile settings", icon: User },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center gap-3 lg:h-[4.5rem] lg:gap-5">
        <Logo markClass="h-9 w-9" textClass="hidden sm:inline text-[1.3rem]" />

        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Primary">
          {navLinks.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition",
                  active ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <form onSubmit={onSearchSubmit} className="relative ml-auto hidden max-w-xs flex-1 md:block lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search phones, bikes, books…"
            aria-label="Search listings"
            className="input h-10 rounded-full pr-4 pl-10 text-sm"
          />
        </form>

        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          {isSeller || isAdmin ? (
            <Link
              href={isAdmin ? "/dashboard/admin/listings" : "/dashboard/seller/listings/create"}
              className="btn-primary btn-sm hidden h-10 rounded-full px-4 sm:inline-flex"
            >
              <PlusCircle className="h-4 w-4" /> {isAdmin ? "Moderation" : "Sell an item"}
            </Link>
          ) : (
            <Link
              href="/become-seller"
              className="btn-primary btn-sm hidden h-10 rounded-full px-4 lg:inline-flex"
            >
              <Store className="h-4 w-4" /> Start selling
            </Link>
          )}

          {isAuthenticated ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  className="btn-icon relative"
                  aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ""}`}
                  onClick={() => {
                    setNotifOpen((open) => !open);
                    setProfileOpen(false);
                    if (!notifOpen) loadNotifications();
                  }}
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 ? (
                    <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  ) : null}
                </button>
                {notifOpen ? (
                  <div className="absolute right-0 mt-2 w-[21rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl animate-pop">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <p className="text-sm font-semibold text-slate-900">Notifications</p>
                      <button
                        type="button"
                        onClick={markAllRead}
                        disabled={unreadCount === 0}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline disabled:opacity-40"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    </div>
                    <div className="max-h-96 overflow-y-auto p-2">
                      {notifLoading && notifications.length === 0 ? (
                        <p className="px-3 py-8 text-center text-sm text-slate-500">Loading notifications…</p>
                      ) : notifications.length === 0 ? (
                        <p className="px-3 py-8 text-center text-sm text-slate-500">
                          You have no notifications yet.
                        </p>
                      ) : (
                        notifications.map((item) => (
                          <NotificationRow key={item.id} item={item} onOpen={openNotification} />
                        ))
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((open) => !open);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pr-2.5 pl-1 transition hover:border-brand-300 hover:bg-brand-50/50"
                  aria-label="Open profile menu"
                >
                  <SafeImage
                    src={user?.profileImage}
                    fallback="/avatar.svg"
                    alt={user?.name || "Profile"}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-white"
                  />
                  <span className="hidden max-w-[7.5rem] truncate text-sm font-semibold text-slate-800 sm:inline">
                    {loading ? "…" : user?.name?.split(" ")[0] || "Account"}
                  </span>
                  <ChevronDown className={cn("h-4 w-4 text-slate-400 transition", profileOpen && "rotate-180")} />
                </button>

                {profileOpen ? (
                  <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl animate-pop">
                    <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3.5">
                      <SafeImage
                        src={user?.profileImage}
                        fallback="/avatar.svg"
                        alt={user?.name || "Profile"}
                        className="h-11 w-11 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{user?.name || "Bechedaw member"}</p>
                        <p className="truncate text-xs text-slate-500">{user?.email}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <Badge tone={sellerStatusTone(sellerStatus) === "green" ? "green" : "brand"} className="!px-2 !py-0 !text-[10px]">
                            {roleLabel(role, sellerStatus)}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="p-1.5">
                      {profileLinks.map(({ href, label, icon: Icon }) => (
                        <Link
                          key={href}
                          href={href}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-brand-50 hover:text-brand-800"
                        >
                          <Icon className="h-4 w-4 text-slate-400" /> {label}
                        </Link>
                      ))}
                    </div>
                    <div className="border-t border-slate-100 p-1.5">
                      <button
                        type="button"
                        onClick={handleRefresh}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                      >
                        <Check className="h-4 w-4 text-slate-400" /> Refresh account status
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className="btn-ghost btn-sm h-10 rounded-full px-4">
                Log in
              </Link>
              <Link href="/register" className="btn-primary btn-sm h-10 rounded-full px-4">
                Join Bechedaw
              </Link>
            </div>
          )}

          <button
            type="button"
            className="btn-icon xl:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className="border-t border-slate-200 bg-white xl:hidden">
          <div className="container-page space-y-4 py-4">
            <form onSubmit={onSearchSubmit} className="relative md:hidden">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search listings…"
                className="input h-11 rounded-full pr-4 pl-10"
              />
            </form>
            <nav className="grid gap-1" aria-label="Mobile">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                    pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href))
                      ? "bg-brand-50 text-brand-800"
                      : "text-slate-700 hover:bg-slate-50",
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <Link href="/become-seller" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Become a Seller
              </Link>
            </nav>
            {!isAuthenticated ? (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" className="btn-secondary">
                  Log in
                </Link>
                <Link href="/register" className="btn-primary">
                  Join Bechedaw
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href={dashHref} className="btn-secondary">
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                {isSeller ? (
                  <Link href="/dashboard/seller/listings/create" className="btn-primary">
                    <ListPlus className="h-4 w-4" /> Sell an item
                  </Link>
                ) : (
                  <Link href="/dashboard/user/wishlist" className="btn-primary">
                    <Heart className="h-4 w-4" /> Wishlist
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
