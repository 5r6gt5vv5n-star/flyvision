"use client";

import { useEffect, useState } from "react";

type Theme = "dark" | "light";

export default function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);
  function selectTheme(next: Theme) {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try { localStorage.setItem("flyvision-theme", next); } catch { /* The preference still applies for this visit. */ }
  }
  return <div className="signature-theme-switch" role="group" aria-label="Цветовая тема">
    <button type="button" aria-pressed={theme === "dark"} onClick={() => selectTheme("dark")}>Тёмная</button>
    <button type="button" aria-pressed={theme === "light"} onClick={() => selectTheme("light")}>Светлая</button>
  </div>;
}
