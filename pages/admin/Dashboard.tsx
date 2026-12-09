import {
  Calculator,
  Car,
  DollarSign,
  Megaphone,
  MessageCircle,
  PlusCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AdminPageContainer,
  AdminPageHeader,
  StatStrip,
} from "../../components/AdminPageComponents";
import type { Stat } from "../../components/AdminPageComponents";
import { getSales } from "../../services/salesService";
import { getVehicles } from "../../services/vehicleService";
import { formatCurrencyBRL } from "../../utils/formatters";

type Shortcut = {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

const SHORTCUTS: Shortcut[] = [
  {
    to: "/admin/estoque/novo",
    label: "Cadastrar veículo",
    description: "Fotos, ficha e preço",
    icon: PlusCircle,
  },
  {
    to: "/admin/vendas",
    label: "Registrar venda",
    description: "Pagamento e comprador",
    icon: DollarSign,
  },
  {
    to: "/admin/leads",
    label: "Responder leads",
    description: "Conversas do WhatsApp",
    icon: MessageCircle,
  },
  {
    to: "/admin/estoque",
    label: "Revisar estoque",
    description: "Preços e disponibilidade",
    icon: Car,
  },
  {
    to: "/admin/anuncios",
    label: "Gerar anúncio",
    description: "Texto pronto pra publicar",
    icon: Megaphone,
  },
  {
    to: "/admin/financiamento",
    label: "Simular financiamento",
    description: "Parcelas e entrada",
    icon: Calculator,
  },
];

const MONTH_LABEL = new Intl.DateTimeFormat("pt-BR", { month: "long" });

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalVehicles: 0,
    availableVehicles: 0,
    soldVehicles: 0,
    totalValue: 0,
    salesThisMonth: 0,
    salesValueThisMonth: 0,
  });
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    // Garantir que só execute uma vez
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;

    const loadDashboardData = async () => {
      try {
        setLoading(true);
        const [vehicles, sales] = await Promise.all([
          getVehicles(),
          getSales(),
        ]);

        // Estatísticas de veículos
        const totalVehicles = vehicles.length;
        const availableVehicles = vehicles.filter(
          (v) => v.status === "available",
        ).length;
        const totalValue = vehicles
          .filter((v) => v.status === "available")
          .reduce((sum, v) => sum + v.price, 0);

        const completedSales = sales.filter((s) => s.status === "completed");
        const soldVehicles = completedSales.length;

        // Vendas do mês atual
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const salesThisMonth = sales.filter((sale) => {
          const saleDate = new Date(sale.created_at);
          return (
            saleDate.getMonth() === currentMonth &&
            saleDate.getFullYear() === currentYear &&
            sale.status === "completed"
          );
        });

        const salesValueThisMonth = salesThisMonth.reduce(
          (sum, sale) => sum + sale.payment.total_value,
          0,
        );

        setStats({
          totalVehicles,
          availableVehicles,
          soldVehicles,
          totalValue,
          salesThisMonth: salesThisMonth.length,
          salesValueThisMonth,
        });
      } catch (error) {
        console.error("Erro ao carregar dados do dashboard:", error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const month = MONTH_LABEL.format(new Date());

  const strip: Stat[] = [
    {
      value: String(stats.availableVehicles),
      label: "Veículos à venda",
      note: `${stats.totalVehicles} cadastrados no total`,
    },
    {
      value: formatCurrencyBRL(stats.totalValue),
      label: "Valor do pátio",
      note: "Soma dos disponíveis",
    },
    {
      value: String(stats.salesThisMonth),
      label: `Vendas em ${month}`,
      note: `${stats.soldVehicles} desde o início`,
    },
    {
      value: formatCurrencyBRL(stats.salesValueThisMonth),
      label: "Faturado no mês",
      note: "Vendas concluídas",
    },
  ];

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title="Dashboard"
        description="O que está no pátio agora e o que a loja vendeu neste mês."
      />

      <StatStrip stats={strip} loading={loading} />

      <section>
        <h2 className="text-sm font-semibold text-foreground">Atalhos</h2>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <li key={shortcut.to}>
                <Link
                  to={shortcut.to}
                  className="group flex items-start gap-3 rounded-lg border border-border bg-card p-4 outline-none transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <Icon className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">
                      {shortcut.label}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-muted-foreground">
                      {shortcut.description}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </AdminPageContainer>
  );
}
