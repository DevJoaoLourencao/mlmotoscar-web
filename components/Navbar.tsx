import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSettings } from "./SettingsProvider";
import { useTheme } from "./ThemeProvider";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { theme } = useTheme();
  const { settings } = useSettings();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const isActivePath = (path: string) =>
    location.pathname === path ||
    (path !== "/" && location.pathname.startsWith(path));

  const isActive = (path: string) =>
    isActivePath(path)
      ? "text-primary font-semibold"
      : "text-foreground/80 hover:text-primary";

  const ariaCurrent = (path: string): "page" | undefined =>
    isActivePath(path) ? "page" : undefined;

  // Use dynamic variable for background, or fallback to default styles if empty
  const navStyle = settings.navbarColor
    ? { backgroundColor: "var(--navbar-bg)" }
    : {};
  const navClass = settings.navbarColor
    ? "sticky top-0 z-50 w-full border-b border-border transition-colors duration-500 shadow-sm"
    : "sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-colors duration-500";

  return (
    <nav
      className={navClass}
      style={navStyle}
      aria-label="Navegação principal"
    >
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center">
          <img
            src={
              theme === "dark"
                ? settings.logoDark || "/logo.png"
                : settings.logoLight || "/logo.png"
            }
            alt={settings.storeName}
            className="h-7 md:h-10 w-auto max-w-[120px] md:max-w-[160px] object-contain transition-opacity hover:opacity-90"
          />
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center space-x-6">
          <Link
            to="/"
            aria-current={ariaCurrent("/")}
            className={`text-sm transition-colors ${isActive("/")}`}
          >
            Início
          </Link>
          <Link
            to="/estoque"
            aria-current={ariaCurrent("/estoque")}
            className={`text-sm transition-colors ${isActive("/estoque")}`}
          >
            Estoque
          </Link>
          <Link
            to="/sobre"
            aria-current={ariaCurrent("/sobre")}
            className={`text-sm transition-colors ${isActive("/sobre")}`}
          >
            Sobre
          </Link>
          <Link
            to="/financiamento"
            aria-current={ariaCurrent("/financiamento")}
            className={`text-sm transition-colors ${isActive("/financiamento")}`}
          >
            Financiamento
          </Link>
          <Link
            to="/contato"
            aria-current={ariaCurrent("/contato")}
            className={`text-sm transition-colors ${isActive("/contato")}`}
          >
            Contato
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden flex items-center gap-4">
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            className="text-foreground min-h-11 min-w-11 p-2 flex items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div
          id="mobile-navigation"
          className="md:hidden border-t border-border bg-background transition-all animate-in slide-in-from-top-5 duration-200 shadow-xl"
        >
          <div className="container mx-auto px-4 py-4 flex flex-col space-y-4">
            <Link
              to="/"
              onClick={() => setIsOpen(false)}
              aria-current={ariaCurrent("/")}
              className={`flex min-h-11 items-center text-base px-3 rounded-md hover:bg-muted ${isActive("/")}`}
            >
              Início
            </Link>
            <Link
              to="/estoque"
              onClick={() => setIsOpen(false)}
              aria-current={ariaCurrent("/estoque")}
              className={`flex min-h-11 items-center text-base px-3 rounded-md hover:bg-muted ${isActive("/estoque")}`}
            >
              Estoque
            </Link>
            <Link
              to="/sobre"
              onClick={() => setIsOpen(false)}
              aria-current={ariaCurrent("/sobre")}
              className={`flex min-h-11 items-center text-base px-3 rounded-md hover:bg-muted ${isActive("/sobre")}`}
            >
              Sobre
            </Link>
            <Link
              to="/financiamento"
              onClick={() => setIsOpen(false)}
              aria-current={ariaCurrent("/financiamento")}
              className={`flex min-h-11 items-center text-base px-3 rounded-md hover:bg-muted ${isActive("/financiamento")}`}
            >
              Financiamento
            </Link>
            <Link
              to="/contato"
              onClick={() => setIsOpen(false)}
              aria-current={ariaCurrent("/contato")}
              className={`flex min-h-11 items-center text-base px-3 rounded-md hover:bg-muted ${isActive("/contato")}`}
            >
              Contato
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
