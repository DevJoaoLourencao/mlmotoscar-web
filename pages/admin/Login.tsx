import { AlertCircle, ArrowLeft } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Input, Label } from "../../components/ui/core";
import { authService } from "../../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const { user, error } = await authService.login(email, password);

      if (error) {
        setError(error.message);
      } else if (user) {
        navigate("/admin");
      } else {
        setError("Não foi possível iniciar a sessão. Tente novamente.");
      }
    } catch (error) {
      console.error("Erro ao entrar no painel:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Erro ao entrar no painel. Tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-shell flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 flex-shrink-0 items-center px-4 md:px-8">
        <Link
          to="/"
          className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
          Voltar ao site
        </Link>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 md:items-center md:pt-0">
        <div className="w-full max-w-[380px]">
          <h1 className="text-2xl font-semibold tracking-tight">
            Painel da loja
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Entre com a conta da ML Motos Car para gerenciar estoque, leads e
            vendas.
          </p>

          <form onSubmit={handleLogin} aria-busy={loading} className="mt-8">
            <fieldset
              disabled={loading}
              className="min-w-0 space-y-5 border-0 p-0"
            >
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3.5"
              >
                <AlertCircle className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-destructive" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{error}</p>
                  {error.includes("Email ou senha incorretos") && (
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      Confira o Caps Lock e tente de novo.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="voce@mlmotoscar.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Entrando..." : "Entrar"}
            </Button>
            </fieldset>
          </form>
        </div>
      </main>
    </div>
  );
}
