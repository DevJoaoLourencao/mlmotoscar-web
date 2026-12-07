import {
  BadgeCheck,
  Calculator,
  Car,
  FileText,
  Handshake,
  Mail,
  MessageCircle,
  MonitorSmartphone,
  Store,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSettings } from "../components/SettingsProvider";
import { usePageTitle } from "../hooks/usePageTitle";
import { SEO } from "../hooks/useSEO";

// Data da última revisão do texto dos termos (atualizar ao alterar o conteúdo)
const LAST_UPDATE = "07 de dezembro de 2026";

export default function Terms() {
  usePageTitle("Termos de Uso");
  const { settings } = useSettings();

  const whatsappNumber = (settings.phonePrimary || "").replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/55${whatsappNumber}`;

  const sections = [
    {
      icon: Store,
      title: "Sobre a loja",
      content: (
        <>
          <p>
            A {settings.storeName} ({settings.address}) vende carros e motos
            seminovos. O site mostra o estoque, simula o financiamento e recebe
            propostas, pedidos de test drive e de avaliação. A venda é concluída
            na loja, com contrato e documentação.
          </p>
          <p>
            Ao navegar e utilizar este site, você concorda com estes termos de
            uso e com a{" "}
            <Link
              to="/privacidade"
              className="text-primary font-semibold hover:underline"
            >
              política de privacidade
            </Link>
            .
          </p>
        </>
      ),
    },
    {
      icon: Car,
      title: "Anúncios, fotos e preços",
      content: (
        <>
          <p>
            As fotos são do próprio veículo anunciado. Quilometragem, opcionais
            e demais dados são conferidos pela loja, mas podem ter pequenas
            diferenças de digitação: confirme tudo na visita e no contrato.
          </p>
          <p>
            O preço anunciado vale enquanto o veículo estiver disponível e pode
            mudar sem aviso prévio. Veículo marcado como{" "}
            <span className="font-semibold text-foreground">“reservado”</span>{" "}
            já tem negociação em andamento.
          </p>
        </>
      ),
    },
    {
      icon: Calculator,
      title: "Simulação de financiamento",
      content: (
        <>
          <p>
            A simulação é uma estimativa feita com a taxa informada na página
            (tabela Price). A taxa final, a entrada mínima e a aprovação do
            crédito dependem da instituição financeira.
          </p>
          <p>
            Enviar uma simulação não é contratação nem consulta ao seu CPF: um
            vendedor fala com você antes de qualquer análise.
          </p>
        </>
      ),
    },
    {
      icon: Handshake,
      title: "Propostas, test drive e avaliação do seu veículo",
      content: (
        <>
          <p>
            Proposta, pedido de test drive e pedido de avaliação não obrigam
            nenhuma das partes. O test drive é confirmado pela loja e exige CNH
            válida, apresentada no dia.
          </p>
          <p>
            A avaliação enviada pelo site é uma pré-avaliação: o valor final
            depende da vistoria do veículo na loja.
          </p>
        </>
      ),
    },
    {
      icon: BadgeCheck,
      title: "Garantia e direito de arrependimento",
      content: (
        <p>
          A garantia de cada veículo é a informada no anúncio e no contrato,
          além da garantia legal prevista no Código de Defesa do Consumidor.
          Compras fechadas na loja seguem o contrato assinado.
        </p>
      ),
    },
    {
      icon: MonitorSmartphone,
      title: "Uso do site e dados enviados",
      content: (
        <>
          <p>
            Os dados que você envia nos formulários (nome, telefone, e-mail e
            informações do veículo) são usados apenas para o atendimento da sua
            solicitação e ficam com a loja.
          </p>
          <p>
            O site pode ficar indisponível para manutenção e o conteúdo dos
            anúncios pode ser alterado ou removido a qualquer momento.
          </p>
        </>
      ),
    },
    {
      icon: Mail,
      title: "Contato",
      content: (
        <p>
          Dúvidas sobre estes termos:{" "}
          <a
            href={`mailto:${settings.emailContact}`}
            className="text-primary font-semibold hover:underline"
          >
            {settings.emailContact}
          </a>{" "}
          ou pelo{" "}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-semibold hover:underline"
          >
            WhatsApp {settings.phonePrimary}
          </a>
          .
        </p>
      ),
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title="Termos de Uso"
        description="Termos de uso do site da ML MOTOSCAR: anúncios e preços, simulação de financiamento, propostas, test drive, avaliação do seu veículo e garantia."
        url="/termos"
      />

      {/* Hero */}
      <section className="py-10 md:py-16 border-b border-border bg-muted/20">
        <div className="container mx-auto px-4 text-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <FileText className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mb-3 text-foreground">
            Termos de Uso
          </h1>
          <p className="text-muted-foreground text-sm md:text-lg max-w-xl mx-auto">
            As regras de uso do nosso site, dos anúncios e das simulações.
          </p>
          <p className="text-xs text-muted-foreground mt-4">
            Última atualização: {LAST_UPDATE}
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10 md:py-16 max-w-3xl">
        {/* Breadcrumb */}
        <nav aria-label="Você está em" className="mb-8 text-sm">
          <ol className="flex items-center gap-2 text-muted-foreground">
            <li>
              <Link to="/" className="hover:text-primary transition-colors">
                Início
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-foreground font-medium">Termos de uso</li>
          </ol>
        </nav>

        <div className="space-y-8 md:space-y-10">
          {sections.map((section, index) => {
            const Icon = section.icon;
            return (
              <section
                key={section.title}
                className="border-b border-border pb-8 last:border-0 last:pb-0"
              >
                <h2 className="flex items-start gap-3 text-lg md:text-xl font-bold text-foreground mb-3">
                  <span className="h-9 w-9 shrink-0 rounded-full bg-primary/10 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                  </span>
                  <span className="pt-1.5">
                    {index + 1}. {section.title}
                  </span>
                </h2>
                <div className="space-y-3 text-sm md:text-base text-muted-foreground leading-relaxed pl-0 md:pl-12">
                  {section.content}
                </div>
              </section>
            );
          })}
        </div>

        {/* CTA */}
        <div className="mt-12 rounded-xl border border-border bg-card p-6 text-center">
          <h2 className="font-bold text-foreground mb-2">
            Ficou com alguma dúvida?
          </h2>
          <p className="text-sm text-muted-foreground mb-5">
            Fale com a nossa equipe, respondemos rápido.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Falar no WhatsApp
            </a>
            <Link
              to="/contato"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary transition-colors"
            >
              Contato e endereço
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
