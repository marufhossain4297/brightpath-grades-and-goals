import { useEffect, useState } from "react";

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    sync();
    window.addEventListener("themechange", sync);
    return () => window.removeEventListener("themechange", sync);
  }, []);
  const set = (d: boolean) => {
    document.documentElement.classList.toggle("dark", d);
    try { localStorage.setItem("theme", d ? "dark" : "light"); } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event("themechange"));
  };
  return { dark, set, toggle: () => set(!document.documentElement.classList.contains("dark")) };
}
