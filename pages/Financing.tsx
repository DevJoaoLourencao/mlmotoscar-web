import { Calculator, Landmark, MessageCircle } from "lucide-react";
import { FinancingSimulator } from "../components/FinancingSimulator";
import { usePageTitle } from "../hooks/usePageTitle";
import { SEO } from "../hooks/useSEO";
import { CARD_TITLE, PAGE_SUBTITLE, PAGE_TITLE, SECTION_PADDING } from "../constants/typography";

export default function Financing() {
  usePageTitle("Financiamento de Motos e Carros em Marília");

  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title="Financiamento de Motos e Carros em Marília"
        description="Simule o financiamento do seu veículo em segundos. Escolha o veículo, ajuste a entrada e o prazo, e envie para análise."
        url="/financiamento"
        breadcrumb={[
          { name: "Início", url: "/" },
          { name: "Financiamento", url: "/financiamento" },
        ]}
      />

      {/* Hero */}
      <section className={`${SECTION_PADDING} border-b border-border bg-muted/20`}>
        <div className="container mx-auto px-10 sm:px-6 md:px-4 text-center">
          <h1 className={`${PAGE_TITLE} mb-3 text-foreground`}>
            Simule a parcela em segundos
          </h1>
          <p className={`${PAGE_SUBTITLE} text-muted-foreground max-w-xl mx-auto`}>
            Escolha o veículo, ajuste a entrada e o prazo.
          </p>
        </div>
      </section>

      <div className={`container mx-auto px-10 sm:px-6 md:px-4 ${SECTION_PADDING} max-w-5xl`}>
        <FinancingSimulator layout="split" />

        {/* Process Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16">
          <div className="flex flex-col items-center text-center p-4">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Calculator className="h-6 w-6 text-primary" />
            </div>
            <h3 className={`${CARD_TITLE} mb-2 text-foreground`}>1. Simule</h3>
            <p className="text-sm text-muted-foreground">
              Monte sua simulação e envie seus dados para análise.
            </p>
          </div>
          <div className="flex flex-col items-center text-center p-4">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Landmark className="h-6 w-6 text-primary" />
            </div>
            <h3 className={`${CARD_TITLE} mb-2 text-foreground`}>
              2. Consulta ao banco
            </h3>
            <p className="text-sm text-muted-foreground">
              Nossa equipe consulta as melhores condições para o seu perfil.
            </p>
          </div>
          <div className="flex flex-col items-center text-center p-4">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <MessageCircle className="h-6 w-6 text-primary" />
            </div>
            <h3 className={`${CARD_TITLE} mb-2 text-foreground`}>3. Finalização</h3>
            <p className="text-sm text-muted-foreground">
              Fechamos tudo com você diretamente pelo WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
