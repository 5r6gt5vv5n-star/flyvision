"use client";
import {publicText} from "@/lib/public-language";
import {useLocale} from "@/components/LocaleProvider";


import { useEffect, useState } from "react";

type Theme = "dark" | "light";

export default function ThemeSwitch() {
  const uiLocale=useLocale();

  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);
  function selectTheme(next: Theme) {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try { localStorage.setItem("flyvision-theme", next); } catch { /* The preference still applies for this visit. */ }
  }
  return <div className="signature-theme-switch" role="group" aria-label={publicText("Цветовая тема",uiLocale)}>
    <button type="button" aria-pressed={theme === "dark"} onClick={() => selectTheme("dark")}>{publicText("Тёмная",uiLocale)}</button>
    <button type="button" aria-pressed={theme === "light"} onClick={() => selectTheme("light")}>{publicText("Светлая",uiLocale)}</button>
  </div>;
}
