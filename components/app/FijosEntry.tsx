"use client";

import { monthCounter } from "@/lib/recurrence";
import { useStore } from "./store";
import { Icon } from "./Icon";

// Fijos no está en la barra del celular: se entra con este botón (Resumen y
// Movimientos), que muestra el contador del mes.
export function FijosEntry({ label = "Fijos", className = "" }: { label?: string; className?: string }) {
  const { subscriptions, today, setScreen } = useStore();
  const { paid, due } = monthCounter(subscriptions, today);
  return (
    <button
      className={`card ${className}`.trim()}
      onClick={() => setScreen("recurrentes")}
      style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 52, width: "100%", cursor: "pointer", fontFamily: "inherit", textAlign: "left", color: "var(--text)" }}
    >
      <Icon name="Repeat" size={20} stroke={1.75} color="var(--text)" />
      <span style={{ flex: 1, fontWeight: 500, fontSize: 14, minWidth: 0 }}>{label}</span>
      <span className="num tnum" style={{ fontSize: 13, color: "var(--text-2)" }}>{paid}/{due} pagados</span>
      <Icon name="ChevronRight" size={20} stroke={1.75} color="var(--text)" />
    </button>
  );
}
