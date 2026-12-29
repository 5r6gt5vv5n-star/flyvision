"use client";

import { useTranslate } from "./LocaleProvider";

export default function ConcertNote({ single = false }: { single?: boolean }) {
  const t = useTranslate();
  return (
    <p className="concert-note" data-nosnippet="">
      {single
        ? t("Этот номер — пародия в исполнении участников Flyvision.",
            "This act was a parody performed by Flyvision participants.")
        : t("Пародии на артистов исполнили участники Flyvision.",
            "Flyvision participants performed the artist parodies.")}
    </p>
  );
}
