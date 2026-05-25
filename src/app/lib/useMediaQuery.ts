/**
 * Хук подписки на media-query.
 *
 * Применение:
 *     const isMobile = useMediaQuery("(max-width: 767px)");
 *     const isNarrow = useMediaQuery("(max-width: 374px)");
 *
 * Возвращает актуальное состояние совпадения media-query и
 * автоматически переподписывается при ресайзе окна. Работает в
 * SSR-окружении (на стороне сервера возвращает false) — это позволяет
 * компонентам безопасно вызывать хук на этапе гидратации.
 *
 * Используется страницами Layout, Notifications и PricePrediction
 * для адаптивных решений, выходящих за пределы Tailwind-классов:
 * например, скрытия колонок таблицы при ширине < 480 px или замены
 * горизонтальных вкладок на выпадающий список.
 */
import { useEffect, useState } from "react";

export function useMediaQuery(query: string): boolean {
  const getMatch = (): boolean => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  };

  const [matches, setMatches] = useState<boolean>(getMatch);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(query);
    const handler = (event: MediaQueryListEvent) => setMatches(event.matches);
    setMatches(mq.matches);
    // Старый API addListener — для совместимости с Safari < 14
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    } else {
      // @ts-expect-error legacy fallback
      mq.addListener(handler);
      // @ts-expect-error legacy fallback
      return () => mq.removeListener(handler);
    }
  }, [query]);

  return matches;
}

/* Удобные пресеты — соответствуют точкам останова Tailwind. */
export const useIsMobile = () => useMediaQuery("(max-width: 767px)");
export const useIsNarrow = () => useMediaQuery("(max-width: 374px)");
export const useIsTablet = () => useMediaQuery("(min-width: 768px) and (max-width: 1023px)");
