import React from "react";
import { cn, Skeleton } from "./ui/core";

interface AdminPageContainerProps {
  children?: React.ReactNode;
  className?: string;
}

export const AdminPageContainer = ({
  children,
  className,
}: AdminPageContainerProps) => (
  <div className={cn("space-y-7", className)}>{children}</div>
);

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export const AdminPageHeader = ({
  title,
  description,
  actions,
}: AdminPageHeaderProps) => (
  <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
    <div className="min-w-0">
      <h1 className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">
        {title}
      </h1>
      {description && (
        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex w-full flex-wrap gap-2 md:w-auto md:flex-shrink-0">
        {actions}
      </div>
    )}
  </div>
);

export interface Stat {
  /** Valor já formatado para leitura (moeda, contagem, percentual). */
  value: string;
  label: string;
  /** Linha de apoio: o total, o comparativo, a origem do número. */
  note?: string;
}

interface StatStripProps {
  stats: Stat[];
  loading?: boolean;
  className?: string;
}

/**
 * Régua de indicadores: um único painel dividido por fios de 1px, com o número
 * grande em numerais tabulares e o rótulo embaixo. Substitui os cards soltos —
 * os valores alinham na mesma linha de base e podem ser lidos de uma varredura.
 */
export const StatStrip = ({ stats, loading, className }: StatStripProps) => (
  <dl
    className={cn(
      "grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-card xl:grid-cols-4",
      className,
    )}
  >
    {stats.map((stat, index) => (
      <div
        key={stat.label}
        className={cn(
          "px-4 py-5 sm:px-5 md:px-6",
          // Fios internos apenas; a borda do painel fecha as extremidades.
          index % 2 === 1 && "border-l border-border",
          index >= 2 && "border-t border-border",
          "xl:border-t-0",
          index > 0 && "xl:border-l",
        )}
      >
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <dd className="tnum break-words text-[1.375rem] font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[1.625rem] md:text-[2rem]">
            {stat.value}
          </dd>
        )}
        <dt className="mt-2.5 text-sm font-medium text-foreground">
          {stat.label}
        </dt>
        {stat.note && (
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {stat.note}
          </p>
        )}
      </div>
    ))}
  </dl>
);
