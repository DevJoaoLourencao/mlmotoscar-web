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
      title: "Dados que recebemos",
      content: (
        <>
          <p>
            Os formulários do site não criam cadastro: eles montam uma mensagem
            e abrem o WhatsApp para você enviar à loja. Os dados chegam até nós
            pela conversa e são usados apenas para o seu atendimento.
          </p>
          <ul className="space-y-2 list-none">
            <li>
              <span className="font-semibold text-foreground">
                Contato e propostas:
              </span>{" "}
              nome, telefone e a mensagem que você escreve, para responder sobre
              o veículo de interesse.
            </li>
            <li>
              <span className="font-semibold text-foreground">
                Simulação de financiamento:
              </span>{" "}
              veículo, entrada e prazo e, se você informar, nome, telefone, data
              de nascimento, CPF e observações, para buscar a condição de
              crédito. Nenhuma consulta é feita sem falar com você antes.
            </li>
            <li>
              <span className="font-semibold text-foreground">
                Avaliação ou troca do seu veículo:
              </span>{" "}
              marca, modelo, ano, quilometragem e estado de conservação, para a
              pré-avaliação.
            </li>
          </ul>
        </>
      ),
    },
    {
      icon: Lock,
      title: "Como usamos e por quanto tempo",
      content: (
        <>
          <p>
            Usamos os seus dados só para responder, montar a proposta, agendar a
            visita ou o test drive e, quando for o caso, encaminhar a análise de
            crédito. Não enviamos mensagens de propaganda sem o seu pedido.
          </p>
          <p>
            Dados ligados a uma compra ficam guardados pelo prazo exigido na
            legislação fiscal e de consumo. Os demais são mantidos apenas
            enquanto o atendimento estiver em andamento.
          </p>
        </>
      ),
    },
    {
      icon: Cookie,
      title: "Cookies e dados do navegador",
      content: (
        <>
          <p>
            Não usamos cookies de publicidade de terceiros. O site guarda no seu
            próprio navegador apenas preferências de uso, como o tema claro ou
            escuro escolhido por você.
          </p>
          <p>
            Essas informações ficam só no aparelho em que foram feitas e podem
            ser apagadas a qualquer momento nas configurações do navegador.
          </p>
        </>
      ),
    },
    {
      icon: Share2,
      title: "Com quem compartilhamos",
      content: (
        <p>
          Com a instituição financeira, apenas quando você pede o financiamento
          e autoriza a análise; e com os serviços de hospedagem do site, de
          armazenamento das informações e de mensagens (WhatsApp), que são
          necessários para o funcionamento do atendimento.{" "}
          <span className="font-semibold text-foreground">
            Não vendemos dados.
          </span>
        </p>
      ),
    },
    {
      icon: ShieldCheck,
      title: "Segurança",
      content: (
        <p>
          O acesso aos dados é restrito à equipe da loja, com login e senha. O
          site trafega em conexão segura (HTTPS). Ainda assim, nenhum sistema é
          totalmente imune: se notar algo estranho, avise a loja.
        </p>
      ),
    },
    {
      icon: UserCheck,
      title: "Seus direitos",
      content: (
        <p>
          Você pode pedir acesso, correção, portabilidade ou exclusão dos seus
          dados, além de revogar a autorização dada, pelo e-mail{" "}
          <a
            href={`mailto:${settings.emailContact}`}
            className="text-primary font-semibold hover:underline"
          >
            {settings.emailContact}
          </a>
          . Respondemos no menor prazo possível.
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
        description="Política de privacidade da ML MOTOSCAR: quais dados recebemos pelo site, para que usamos, com quem compartilhamos e como pedir correção ou exclusão (LGPD)."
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
            Quais dados a {settings.storeName} recebe pelo site, para que usa e
            como você pode pedir a correção ou a exclusão (Lei Geral de Proteção
            de Dados, Lei 13.709/2018).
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
