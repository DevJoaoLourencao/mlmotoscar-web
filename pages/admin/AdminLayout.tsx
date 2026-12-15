import {
  ArrowLeft,
  Calculator,
  Car,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  FileCheck,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  Moon,
  Settings,
  Sun,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSettings } from "../../components/SettingsProvider";
import { useTheme } from "../../components/ThemeProvider";
import { authService } from "../../services/authService";

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Marca o item como ativo também nas rotas filhas (ex.: estoque/novo). */
  nested?: boolean;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Operação",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { to: "/admin/estoque", label: "Estoque", icon: Car, nested: true },
      { to: "/admin/leads", label: "Mensagens", icon: MessageCircle },
      { to: "/admin/vendas", label: "Vendas", icon: DollarSign },
    ],
  },
  {
    title: "Cadastros",
    items: [
      { to: "/admin/clientes", label: "Clientes", icon: Users },
      { to: "/admin/contratos", label: "Contratos", icon: FileCheck },
    ],
  },
  {
    title: "Ferramentas",
    items: [
      { to: "/admin/anuncios", label: "Anúncios", icon: Megaphone },
      { to: "/admin/financiamento", label: "Simulador", icon: Calculator },
      { to: "/admin/configuracoes", label: "Configurações", icon: Settings },
    ],
  },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { settings } = useSettings();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem("sidebarCollapsed");
    return saved ? JSON.parse(saved) : false;
  });
  const hasCheckedAuthRef = useRef(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  // Auth Guard - só executa uma vez
  useEffect(() => {
    if (hasCheckedAuthRef.current) return;
    hasCheckedAuthRef.current = true;

    const checkAuth = async () => {
      const isAuth = await authService.isAuthenticated();
      if (!isAuth) {
        navigate("/admin/login");
      } else {
        setIsAuthChecking(false);
      }
    };
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fecha a gaveta ao trocar de rota
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Esc fecha a gaveta
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  const handleLogout = async () => {
    await authService.logout();
    navigate("/admin/login");
  };

  const toggleSidebar = () => {
    const newState = !isSidebarCollapsed;
    setIsSidebarCollapsed(newState);
    localStorage.setItem("sidebarCollapsed", JSON.stringify(newState));
  };

  const isActive = (item: NavItem) =>
    item.nested
      ? location.pathname === item.to ||
        location.pathname.startsWith(`${item.to}/`)
      : location.pathname === item.to;

  // A cor do rail continua configurável pelo painel de configurações.
  const railStyle = settings.sidebarColor
    ? { backgroundColor: settings.sidebarColor }
    : {};

  const Wordmark = ({ compact = false }: { compact?: boolean }) =>
    compact ? (
      <span className="text-base font-bold tracking-tight text-primary">
        ML
      </span>
    ) : (
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-bold tracking-tight text-foreground">
          ML Motos Car
        </span>
        <span className="mt-1 text-[11px] font-medium text-muted-foreground">
          Painel da loja
        </span>
      </span>
    );

  const Nav = ({ collapsed = false }: { collapsed?: boolean }) => (
    <nav className="space-y-6">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          {collapsed ? (
            <div
              aria-hidden="true"
              className="mx-auto mb-2 h-px w-6 bg-border"
            />
          ) : (
            <h2 className="mb-2 px-3 text-[11px] font-medium text-muted-foreground">
              {group.title}
            </h2>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item);
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={`relative flex items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-rail ${
                      collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2"
                    } ${
                      active
                        ? "bg-primary/10 text-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-primary"
                      />
                    )}
                    <Icon
                      className={`h-[18px] w-[18px] flex-shrink-0 ${
                        active ? "text-primary" : ""
                      }`}
                    />
                    {!collapsed && (
                      <span className="text-sm font-medium">{item.label}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const utilityClass = (collapsed: boolean, danger = false) =>
    `flex w-full items-center rounded-md py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
      collapsed ? "justify-center px-0" : "gap-3 px-3"
    } ${
      danger
        ? "text-destructive hover:bg-destructive/10"
        : "text-muted-foreground hover:bg-muted hover:text-foreground"
    }`;

  const Utilities = ({ collapsed = false }: { collapsed?: boolean }) => (
    <>
      <button
        type="button"
        onClick={toggleTheme}
        title={collapsed ? "Alternar tema" : undefined}
        aria-label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"}
        className={utilityClass(collapsed)}
      >
        {theme === "dark" ? (
          <Sun className="h-[18px] w-[18px] flex-shrink-0" />
        ) : (
          <Moon className="h-[18px] w-[18px] flex-shrink-0" />
        )}
        {!collapsed && <span>{theme === "dark" ? "Tema claro" : "Tema escuro"}</span>}
      </button>
      <Link
        to="/"
        title={collapsed ? "Ver o site" : undefined}
        className={utilityClass(collapsed)}
      >
        <ArrowLeft className="h-[18px] w-[18px] flex-shrink-0" />
        {!collapsed && <span>Ver o site</span>}
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        title={collapsed ? "Sair" : undefined}
        className={utilityClass(collapsed, true)}
      >
        <LogOut className="h-[18px] w-[18px] flex-shrink-0" />
        {!collapsed && <span>Sair</span>}
      </button>
    </>
  );

  if (isAuthChecking) {
    return (
      <div className="admin-shell flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-border border-t-primary" />
          <span className="text-sm">Verificando acesso...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell min-h-screen bg-background text-foreground">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* Rail — desktop */}
      <aside
        className={`fixed inset-y-0 left-0 z-20 hidden flex-col border-r border-border bg-rail md:flex ${
          isSidebarCollapsed ? "w-[68px]" : "w-[248px]"
        }`}
        style={railStyle}
      >
        <div
          className={`flex h-[60px] items-center border-b border-border ${
            isSidebarCollapsed ? "justify-center px-2" : "gap-2 pl-5 pr-3"
          }`}
        >
          {!isSidebarCollapsed && (
            <Link
              to="/admin"
              className="min-w-0 flex-1 outline-none focus-visible:underline"
            >
              <Wordmark />
            </Link>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={
              isSidebarCollapsed ? "Expandir navegação" : "Recolher navegação"
            }
            className="rounded-md p-1.5 text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isSidebarCollapsed ? (
              <ChevronRight className="h-[18px] w-[18px]" />
            ) : (
              <ChevronLeft className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">
          <Nav collapsed={isSidebarCollapsed} />
        </div>

        <div className="space-y-0.5 border-t border-border p-3">
          <Utilities collapsed={isSidebarCollapsed} />
        </div>
      </aside>

      {/* Gaveta — mobile */}
      {isMobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-30 bg-foreground/40 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="animate-rail-in fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col border-r border-border bg-rail md:hidden"
            style={railStyle}
          >
            <div className="flex h-[60px] items-center justify-between border-b border-border px-5">
              <Wordmark />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Fechar navegação"
                className="-mr-2 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5">
              <Nav />
            </div>
            <div className="space-y-0.5 border-t border-border p-3">
              <Utilities />
            </div>
          </aside>
        </>
      )}

      {/* Conteúdo */}
      <div
        className={`flex min-h-screen flex-col ${
          isSidebarCollapsed ? "md:pl-[68px]" : "md:pl-[248px]"
        }`}
      >
        <header className="sticky top-0 z-10 flex h-[60px] items-center gap-2 border-b border-border bg-background/90 px-4 backdrop-blur md:hidden">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Abrir navegação"
            className="-ml-2 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link
            to="/admin"
            className="text-[15px] font-bold tracking-tight outline-none focus-visible:underline"
          >
            ML Motos Car
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"}
            className="ml-auto -mr-2 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {theme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
          </button>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-10">
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
