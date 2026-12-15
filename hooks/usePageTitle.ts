import { useEffect } from "react";

const SITE_NAME = "ML Motos Car";

/** Mesma montagem do <SEO> de hooks/useSEO.tsx de propósito: os dois escrevem
 *  no mesmo document.title, e com formatos diferentes o que valia era o que
 *  rodasse por último. */
const DEFAULT_TITLE = `${SITE_NAME} | Motos Usadas e Seminovas em Marília - SP`;

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title]);
}
