import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  CakeSlice,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  KeyRound,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeft,
  PlusCircle,
  Settings,
  UserCog,
  Users,
  X,
} from "lucide-react";
import type { Role } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { ROLE_LABEL } from "@/utils/labels";
import { cn } from "@/utils/cn";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  roles?: Role[];
}

const NAV: NavItem[] = [
  { to: "/", label: "Painel", icon: LayoutDashboard, end: true },
  { to: "/encomendas", label: "Encomendas", icon: ClipboardList },
  { to: "/encomendas/nova", label: "Nova Encomenda", icon: PlusCircle },
  { to: "/producao", label: "Produção Diária", icon: ChefHat },
  { to: "/produtos", label: "Produtos", icon: CakeSlice },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/conta", label: "A minha conta", icon: KeyRound },
  { to: "/relatorios", label: "Relatórios", icon: BarChart3, roles: ["ADMIN"] },
  { to: "/definicoes", label: "Definições", icon: Settings, roles: ["ADMIN"] },
  { to: "/utilizadores", label: "Utilizadores", icon: UserCog, roles: ["ADMIN"] },
];

function itemAllowed(item: NavItem, role?: Role) {
  if (!item.roles) return true;
  return role ? item.roles.includes(role) : false;
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebar-collapsed") === "1");
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = NAV.filter((item) => itemAllowed(item, user?.role));

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      localStorage.setItem("sidebar-collapsed", current ? "0" : "1");
      return !current;
    });
  };

  const linkClass = ({ isActive }: { isActive: boolean }) => cn(
    "flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold",
    isActive ? "bg-bordeaux text-white" : "text-white/80 hover:bg-white/10",
  );

  return (
    <div className="app-shell min-h-screen bg-cream text-ink">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        Saltar para o conteúdo
      </a>
      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden flex-col bg-ink text-white md:flex", collapsed ? "w-[84px]" : "w-[260px]")}>
        <div className={cn("flex items-center gap-3 px-4 py-4", collapsed && "justify-center px-2")}>
          <img src={settings.logoUrl || "/logo-mark.png"} alt="" className="h-11 w-11 rounded-full bg-white object-contain" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-display text-lg leading-none text-gold">{settings.businessName}</p>
              <p className="mt-1 truncate text-[11px] uppercase tracking-wide text-white/55">Encomendas</p>
            </div>
          )}
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Principal">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass} title={item.label}>
              <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 p-3">
          {!collapsed && user && (
            <div className="px-2">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-white/60">{ROLE_LABEL[user.role]}</p>
            </div>
          )}
          <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/85 hover:bg-white/10" onClick={() => void logout()}>
            <LogOut className="h-5 w-5" aria-hidden="true" />
            {!collapsed && "Terminar sessão"}
          </button>
          <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-white/70 hover:bg-white/10" onClick={toggleCollapsed} aria-label={collapsed ? "Expandir menu" : "Recolher menu"}>
            {collapsed ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            {!collapsed && "Recolher"}
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-ink/50 md:hidden" onClick={() => setMobileOpen(false)}>
          <div className="flex h-full w-[min(86vw,320px)] flex-col bg-ink text-white" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-4">
              <div className="flex items-center gap-3">
                <img src={settings.logoUrl || "/logo-mark.png"} alt="" className="h-11 w-11 rounded-full bg-white object-contain" />
                <div>
                  <p className="font-display text-lg leading-none text-gold">{settings.businessName}</p>
                  <p className="text-xs text-white/60">{user?.name}</p>
                </div>
              </div>
              <button type="button" className="rounded-lg p-2" onClick={() => setMobileOpen(false)} aria-label="Fechar menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Móvel">
              {items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={linkClass} onClick={() => setMobileOpen(false)}>
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <button type="button" className="m-3 flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold" onClick={() => void logout()}>
              <LogOut className="h-5 w-5" /> Terminar sessão
            </button>
          </div>
        </div>
      )}

      <div className={cn("md:pl-[260px]", collapsed && "md:pl-[84px]")}>
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-cream/95 px-4 py-3 backdrop-blur md:hidden">
          <button type="button" className="rounded-xl border border-line bg-white p-2" onClick={() => setMobileOpen(true)} aria-label="Abrir menu">
            <Menu className="h-5 w-5" />
          </button>
          <p className="truncate font-semibold">{settings.businessName}</p>
          <button type="button" className="rounded-xl border border-line bg-white p-2" onClick={() => void logout()} aria-label="Terminar sessão">
            <LogOut className="h-5 w-5" />
          </button>
        </header>
        <main id="conteudo" className="px-4 py-5 pb-24 md:px-6 md:pb-8">
          <Outlet />
        </main>
      </div>

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white md:hidden" aria-label="Atalhos">
        <button type="button" className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold" onClick={() => navigate("/")}>
          <LayoutDashboard className="h-5 w-5" /> Painel
        </button>
        <button type="button" className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold" onClick={() => navigate("/encomendas")}>
          <ClipboardList className="h-5 w-5" /> Encomendas
        </button>
        <button type="button" className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold text-bordeaux" onClick={() => navigate("/encomendas/nova")}>
          <PlusCircle className="h-5 w-5" /> Nova
        </button>
        <button type="button" className="flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold" onClick={() => navigate("/producao")}>
          <ChefHat className="h-5 w-5" /> Produção
        </button>
      </nav>
    </div>
  );
}
