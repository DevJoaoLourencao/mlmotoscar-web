import {
  Cookie,
  Database,
  Lock,
  Mail,
  MessageCircle,
  Share2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSettings } from "../components/SettingsProvider";
import { usePageTitle } from "../hooks/usePageTitle";
import { SEO } from "../hooks/useSEO";

// Data da última revisão do texto da política (atualizar ao alterar o conteúdo)
const LAST_UPDATE = "07 de dezembro de 2026";

export default function Privacy() {
  usePageTitle("Política de Privacidade");
  const { settings } = useSettings();

  const whatsappNumber = (settings.phonePrimary || "").replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/55${whatsappNumber}`;

  const sections = [
    {
      icon: Database,
      title: "O que o site coleta (e o que não coleta)",
      content: (
        <>
          <p>
            Este site{" "}
            <span className="font-semibold text-foreground">
              não tem cadastro, não tem login de cliente e não grava os seus
              dados
            </span>
            . Nenhum formulário aqui envia informação para um banco de dados
            nosso.
          </p>
          <p>
            O que os formulários fazem é montar uma mensagem com o que você
            preencheu e abrir o WhatsApp. Os dados chegam até nós pela conversa,
            depois que você confere o texto e aperta enviar — e ficam no
            histórico do WhatsApp, como qualquer outra mensagem.
          </p>
          <ul className="space-y-2 list-none">
            <li>
              <span className="font-semibold text-foreground">
                Fale conosco e proposta no anúncio:
              </span>{" "}
              nome e a mensagem que você escreve.
            </li>
            <li>
              <span className="font-semibold text-foreground">
                Simulação de financiamento:
              </span>{" "}
              veículo, entrada, prazo, nome, data de nascimento, CPF e se você
              tem CNH; a observação é opcional. Esses dados servem só para
              adiantar o atendimento com a financeira —{" "}
              <span className="font-semibold text-foreground">
                o site não consulta CPF em lugar nenhum
              </span>
              .
            </li>
          </ul>
        </>
      ),
    },
    {
      icon: Lock,
      title: "Para que usamos e por quanto tempo",
      content: (
        <>
          <p>
            Usamos o que você nos manda apenas para responder, montar a
            proposta, combinar a visita e, quando você pedir, buscar condições
            de financiamento. Não enviamos propaganda sem o seu pedido e não
            vendemos nem cedemos dados para terceiros.
          </p>
          <p>
            Como o registro fica na conversa do WhatsApp e, no caso de uma
            compra, no contrato e nos documentos da loja, os dados ligados a uma
            venda são guardados pelo prazo exigido pela legislação fiscal e de
            consumo. O resto permanece apenas no histórico do atendimento.
          </p>
        </>
      ),
    },
    {
      icon: Cookie,
      title: "Cookies e dados no seu navegador",
      content: (
        <>
          <p>
            <span className="font-semibold text-foreground">
              Este site não usa cookies
            </span>{" "}
            — nem próprios, nem de publicidade, nem de análise de audiência. Não
            há rastreamento entre sites e, por isso, não existe banner de
            consentimento.
          </p>
          <p>
            A única coisa guardada no seu aparelho é a sua preferência de tema
            (claro ou escuro), salva no armazenamento local do navegador. Ela
            nunca é enviada para nós e some ao limpar os dados do site.
          </p>
        </>
      ),
    },
    {
      icon: Share2,
      title: "Serviços de terceiros",
      content: (
        <>
          <p>
            Para o site funcionar, alguns serviços participam do caminho e podem
            registrar dados técnicos, como o endereço IP, conforme as políticas
            deles:
          </p>
          <ul className="space-y-2 list-none">
            <li>
              <span className="font-semibold text-foreground">
                WhatsApp (Meta):
              </span>{" "}
              é por onde a conversa acontece.
            </li>
            <li>
              <span className="font-semibold text-foreground">
                Vercel e Supabase:
              </span>{" "}
              hospedagem do site, do catálogo e das fotos dos veículos; mantêm
              registros técnicos de acesso.
            </li>
            <li>
              <span className="font-semibold text-foreground">
                Google Maps:
              </span>{" "}
              o mapa da página de contato é carregado do Google, que pode
              registrar o acesso.
            </li>
            <li>
              <span className="font-semibold text-foreground">
                Instituição financeira:
              </span>{" "}
              recebe seus dados somente quando você pede o financiamento e
              autoriza a análise.
            </li>
          </ul>
        </>
      ),
    },
    {
      icon: ShieldCheck,
      title: "Segurança",
      content: (
        <p>
          O site é servido em conexão segura (HTTPS). O painel administrativo,
          onde ficam o estoque e os registros de venda, exige login e senha e é
          restrito à equipe da loja. Ainda assim, nenhum sistema é totalmente
          imune — se notar algo estranho em nome da {settings.storeName}, avise
          a gente.
        </p>
      ),
    },
    {
      icon: UserCheck,
      title: "Seus direitos (LGPD)",
      content: (
        <p>
          Você pode pedir acesso, correção, portabilidade ou exclusão dos seus
          dados, e também revogar uma autorização dada, pelo e-mail{" "}
          <a
            href={`mailto:${settings.emailContact}`}
            className="text-primary font-semibold hover:underline"
          >
            {settings.emailContact}
          </a>
          . Como não há cadastro no site, na prática isso significa apagar o seu
          histórico de atendimento — o que fazemos no menor prazo possível,
          respeitando o que a lei obriga a guardar.
        </p>
      ),
    },
    {
      icon: Mail,
      title: "Contato",
      content: (
        <p>
          Dúvidas sobre esta política ou sobre o tratamento dos seus dados:{" "}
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
          . Endereço da loja: {settings.address}.
        </p>
      ),
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title="Política de Privacidade"
        description="Política de privacidade da ML MOTOSCAR: o site não usa cookies e não guarda cadastro. Veja quais dados chegam até nós pelo WhatsApp e como pedir a exclusão (LGPD)."
        url="/privacidade"
      />

      {/* Hero */}
      <section className="py-10 md:py-16 border-b border-border bg-muted/20">
        <div className="container mx-auto px-4 text-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mb-3 text-foreground">
            Política de Privacidade
          </h1>
          <p className="text-muted-foreground text-sm md:text-lg max-w-xl mx-auto">
            Quais dados chegam até a {settings.storeName} pelo site, para que
            usamos e como você pede a correção ou a exclusão (Lei Geral de
            Proteção de Dados, Lei 13.709/2018).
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
            <li className="text-foreground font-medium">Privacidade</li>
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
            Quer falar sobre os seus dados?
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
              to="/termos"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary transition-colors"
            >
              Termos de uso
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
