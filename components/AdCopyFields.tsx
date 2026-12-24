import { CheckCircle, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/utils";
import { Button, Label } from "./ui/core";

export type AdCopy = { facebook: string; instagram: string };

const NETWORKS = [
  {
    key: "facebook",
    title: "Facebook",
    note: "Sem telefone e sem hashtags",
  },
  {
    key: "instagram",
    title: "Instagram",
    note: "Com ícones, contato e hashtags",
  },
] as const;

interface AdCopyFieldsProps {
  value: AdCopy;
  onChange: (value: AdCopy) => void;
  /** Avisa que o cadastro está sem descrição, o que deixa o anúncio genérico. */
  missingDescription?: boolean;
  textareaClassName?: string;
}

/**
 * Textos do anúncio por rede, editáveis e com botão de copiar. Usado no gerador
 * de anúncios e no detalhe do veículo, no estoque.
 */
export const AdCopyFields = ({
  value,
  onChange,
  missingDescription = false,
  textareaClassName,
}: AdCopyFieldsProps) => {
  const [copied, setCopied] = useState<keyof AdCopy | null>(null);

  const handleCopy = async (network: keyof AdCopy) => {
    try {
      await navigator.clipboard.writeText(value[network]);
      setCopied(network);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      alert("Não foi possível copiar. Selecione o texto e copie manualmente.");
    }
  };

  return (
    <div className="space-y-4">
      {missingDescription && (
        <p className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm text-foreground">
          Este veículo está sem descrição no cadastro. Inclua o que ele tem de
          próprio (revisões, pneus, acessórios, documentação) para o anúncio não
          ficar parecido com os outros.
        </p>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {NETWORKS.map(({ key, title, note }) => (
          <div key={key} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="font-semibold text-foreground">{title}</Label>
              <span className="text-xs text-muted-foreground">{note}</span>
            </div>
            {/* Antes do texto: no modal o primeiro campo recebe o foco, e num
                textarea isso abriria o teclado do celular. */}
            <Button
              variant="outline"
              onClick={() => handleCopy(key)}
              className="w-full gap-2 border-input text-foreground hover:bg-muted"
              disabled={!value[key]}
            >
              {copied === key ? (
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied === key ? "Copiado!" : `Copiar para ${title}`}
            </Button>
            <textarea
              className={cn(
                "flex min-h-[380px] w-full resize-y rounded-md border border-input bg-background px-4 py-4 font-mono text-sm leading-relaxed text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                textareaClassName,
              )}
              value={value[key]}
              onChange={(e) => onChange({ ...value, [key]: e.target.value })}
              placeholder="Selecione um veículo acima para gerar o texto automático..."
              aria-label={`Texto do anúncio para ${title}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
