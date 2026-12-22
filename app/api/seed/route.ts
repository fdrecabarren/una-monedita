import { NextResponse } from "next/server";
import {
  getCategories,
  getAllCategoriesRaw,
  createCategory,
  updateCategory,
} from "@/lib/notion/categories";
import { getNotionCredsFromRequest, type NotionCreds } from "@/lib/auth/session";
import { checkMaintenanceLimit } from "@/lib/auth/rate-limit";
import type { CategoryKind } from "@/lib/notion/schemas";
import { withNotionErrors } from "@/lib/notion/errors";

// Monefy-style design category set: Lucide icon (PascalCase) + hex color.
const DEFAULTS: { kind: CategoryKind; name: string; icon: string; color: string }[] = [
  { kind: "Gasto", name: "Comida", icon: "Utensils", color: "#ff8a5c" },
  { kind: "Gasto", name: "Supermercado", icon: "ShoppingCart", color: "#46bfae" },
  { kind: "Gasto", name: "Transporte", icon: "Car", color: "#4fb6e6" },
  { kind: "Gasto", name: "Casa", icon: "House", color: "#9b8cdb" },
  { kind: "Gasto", name: "Servicios", icon: "Plug", color: "#6ec6c0" },
  { kind: "Gasto", name: "Ropa", icon: "Shirt", color: "#ef7aa6" },
  { kind: "Gasto", name: "Ocio", icon: "Gamepad2", color: "#ffb04d" },
  { kind: "Gasto", name: "Salud", icon: "HeartPulse", color: "#ef6d6d" },
  { kind: "Gasto", name: "Café", icon: "Coffee", color: "#b08968" },
  { kind: "Gasto", name: "Mascotas", icon: "PawPrint", color: "#9ccc65" },
  { kind: "Gasto", name: "Educación", icon: "GraduationCap", color: "#7b8cd6" },
  { kind: "Gasto", name: "Regalos", icon: "Gift", color: "#c382d6" },
  { kind: "Gasto", name: "Deporte", icon: "Dumbbell", color: "#66bb6a" },
  { kind: "Gasto", name: "Farmacia", icon: "Pill", color: "#ef9a9a" },
  { kind: "Gasto", name: "Viajes", icon: "Plane", color: "#4fc3f7" },
  { kind: "Gasto", name: "Combustible", icon: "Fuel", color: "#ffcc80" },
  { kind: "Gasto", name: "Suscripciones", icon: "CreditCard", color: "#ce93d8" },
  { kind: "Gasto", name: "Restaurant", icon: "UtensilsCrossed", color: "#ff8a65" },
  { kind: "Ingreso", name: "Salario", icon: "Wallet", color: "#2fa86a" },
  { kind: "Ingreso", name: "Changas", icon: "Briefcase", color: "#2fa86a" },
  { kind: "Ingreso", name: "Ahorros", icon: "PiggyBank", color: "#2fa86a" },
  { kind: "Ingreso", name: "Freelance", icon: "Laptop", color: "#26a69a" },
  { kind: "Ingreso", name: "Inversiones", icon: "TrendingUp", color: "#42a5f5" },
  { kind: "Ingreso", name: "Venta", icon: "Tag", color: "#ffa726" },
];

async function seedAll(creds: NotionCreds) {
  for (const item of DEFAULTS) {
    await createCategory(item, creds);
  }
}

// POST: seeds the design set if DB empty.
// POST ?reset=1: archives every existing category, then seeds the design set.
// Es POST (con JSON y mismo origen, ver proxy.ts) y no GET: un link de otro sitio no
// puede archivar todas las categorías. Nadie del cliente lo llama; se corre desde la
// consola del navegador con la app abierta (ver README).
export async function POST(request: Request) {
  const creds = await getNotionCredsFromRequest(request);
  if (!creds) return NextResponse.json({ error: "Notion no configurado" }, { status: 401 });
  if (!checkMaintenanceLimit(request)) {
    return NextResponse.json({ error: "Demasiadas operaciones. Esperá un minuto." }, { status: 429 });
  }

  return withNotionErrors("seed", "No se pudieron sembrar las categorías", async () => {
    const { searchParams } = new URL(request.url);
    const reset = searchParams.get("reset") === "1";

    if (reset) {
      const all = await getAllCategoriesRaw(creds);
      let archived = 0;
      for (const c of all) {
        if (!c.archived) {
          await updateCategory(c.id, { archived: true }, creds);
          archived++;
        }
      }
      await seedAll(creds);
      return NextResponse.json({ reset: true, archived, seeded: DEFAULTS.length });
    }

    const existing = await getCategories(undefined, creds);
    if (existing.length > 0) {
      return NextResponse.json({ seeded: false, count: existing.length });
    }
    await seedAll(creds);
    return NextResponse.json({ seeded: true, count: DEFAULTS.length });
  });
}
