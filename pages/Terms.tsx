import {
  BadgeCheck,
  Calculator,
  Car,
  FileText,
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
      title: "Sobre a loja e o site",
      content: (
        <>
          <p>
            A {settings.storeName} ({settings.address}) vende carros e motos
            seminovos. Este site mostra o estoque disponível, simula parcelas de
            financiamento e encaminha o seu contato para a nossa equipe pelo
            WhatsApp.
          </p>
          <p>
            A negociação e a venda são sempre concluídas presencialmente, na
            loja, com contrato e documentação. Ao navegar e utilizar este site,
            você concorda com estes termos de uso e com a{" "}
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
            As fotos são do próprio veículo anunciado. Ano, quilometragem, cor e
            demais dados são conferidos pela loja, mas podem conter divergências
            de digitação: confirme tudo na visita e, principalmente, no
            contrato, que é o documento que vale.
          </p>
          <p>
            O preço anunciado vale enquanto o veículo estiver disponível e pode
            mudar sem aviso prévio. Veículo marcado como{" "}
            <span className="font-semibold text-foreground">“reservado”</span>{" "}
            já tem negociação em andamento, e{" "}
            <span className="font-semibold text-foreground">“vendido”</span> sai
            da lista de disponíveis.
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
            O simulador do site serve apenas para dar uma noção aproximada da
            parcela. O resultado{" "}
            <span className="font-semibold text-foreground">
              é uma estimativa, não é proposta de crédito nem contratação
            </span>
            : a taxa, o número de parcelas, a entrada mínima e a aprovação
            dependem da instituição financeira e da análise do seu perfil.
          </p>
          <p>
            Enviar uma simulação pelo site{" "}
            <span className="font-semibold text-foreground">
              não gera consulta ao seu CPF
            </span>{" "}
            nem análise automática. Um vendedor conversa com você antes de
            qualquer consulta. O CPF e a data de nascimento são pedidos apenas
            para adiantar o atendimento com a financeira.
          </p>
        </>
      ),
    },
    {
      icon: MessageCircle,
      title: "Contato e propostas pelo WhatsApp",
      content: (
        <>
          <p>
            Os formulários do site não criam cadastro nem enviam nada sozinhos:
            eles montam uma mensagem com o que você preencheu e abrem o
            WhatsApp. O envio só acontece quando{" "}
            <span className="font-semibold text-foreground">
              você confere o texto e aperta enviar
            </span>
            .
          </p>
          <p>
            Mensagens, propostas e pedidos de informação não obrigam nenhuma das
            partes: não reservam o veículo e não fecham negócio. O atendimento
            segue o horário de funcionamento da loja (
            {settings.openingHoursWeekdays}
            {settings.openingHoursWeekend
              ? `, ${settings.openingHoursWeekend}`
              : ""}
            ).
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
          somada à garantia legal prevista no Código de Defesa do Consumidor.
          Como a compra é fechada presencialmente, e não pela internet, vale o
          contrato assinado na loja — o direito de arrependimento de 7 dias do
          artigo 49 do CDC aplica-se às compras feitas fora do estabelecimento.
        </p>
      ),
    },
    {
      icon: MonitorSmartphone,
      title: "Uso do site e conteúdo",
      content: (
        <>
          <p>
            O site pode ficar indisponível para manutenção, e os anúncios podem
            ser alterados ou removidos a qualquer momento, sem aviso.
          </p>
          <p>
            As fotos, textos, a marca e o logotipo da {settings.storeName} são
            de uso da loja. Você pode compartilhar o link de um veículo à
            vontade, mas a cópia do conteúdo para republicação em outro
            classificado ou a coleta automatizada dos anúncios não são
            permitidas.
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
        description="Termos de uso do site da ML MOTOSCAR: anúncios e preços, simulação de financiamento, contato pelo WhatsApp e garantia dos veículos."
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
              to="/privacidade"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary transition-colors"
            >
              Política de privacidade
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
