"use client";
import { useState } from "react";
import { useTranslate } from "./LocaleProvider";
export default function CopySiteLink() {
  const t = useTranslate(),
    [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="fv-copy-site-link"
      onClick={async () => {
        const url = new URL("/", window.location.origin).href;
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2200);
        } catch {
          if (navigator.share) {
            await navigator.share({ title: "Flyvision", url }).catch(() => {});
          } else window.prompt(t("Ссылка на сайт", "Site link"), url);
        }
      }}
    >
      {copied
        ? t("Ссылка скопирована", "Link copied")
        : t("Скопировать ссылку на сайт", "Copy site link")}
    </button>
  );
}
