import { NextResponse } from "next/server";
import { isNotionId, relationId } from "@/lib/notion/ids";
import { updateSubscription, deleteSubscription } from "@/lib/notion/subscriptions";
import { getNotionCredsFromRequest } from "@/lib/auth/session";
import { checkMutationLimit } from "@/lib/auth/rate-limit";
import { notionErrorResponse } from "@/lib/notion/errors";
import { z } from "zod";

export const dynamic = "force-dynamic";

const PatchSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  type: z.enum(["Gasto", "Ingreso"]).optional(),
  amount: z.number().positive().optional(),
  currency: z.enum(["ARS", "USD", "EUR", "BTC", "ETH", "USDT"]).optional(),
  frequency: z.enum(["Diaria", "Semanal", "Mensual", "Bimestral", "Trimestral", "Semestral", "Anual", "Personalizada"]).optional(),
  customIntervalDays: z.number().int().positive().optional(),
  dueDay: z.number().int().min(1).max(31).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  nextChargeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  alertDaysBefore: z.number().int().min(0).max(30).optional(),
  status: z.enum(["Activa", "Pausada", "Cancelada"]).optional(),
  accountId: relationId.optional(),
  categoryId: relationId.optional(),
  notes: z.string().max(500).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const creds = await getNotionCredsFromRequest(request);
  if (!creds) return NextResponse.json({ error: "Notion no configurado" }, { status: 401 });
  if (!checkMutationLimit(request)) {
    return NextResponse.json({ error: "Demasiadas operaciones. Esperá un minuto." }, { status: 429 });
  }

  const { id } = await params;
  if (!isNotionId(id)) return NextResponse.json({ error: "Id inválido" }, { status: 400 });
  const body = await request.json().catch(() => null);
  if (body === null) return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const sub = await updateSubscription(id, parsed.data, creds);
    return NextResponse.json(sub);
  } catch (err) {
    return notionErrorResponse("subscriptions:update", err, "No se pudo guardar el fijo en Notion");
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const creds = await getNotionCredsFromRequest(request);
  if (!creds) return NextResponse.json({ error: "Notion no configurado" }, { status: 401 });
  if (!checkMutationLimit(request)) {
    return NextResponse.json({ error: "Demasiadas operaciones. Esperá un minuto." }, { status: 429 });
  }

  const { id } = await params;
  if (!isNotionId(id)) return NextResponse.json({ error: "Id inválido" }, { status: 400 });
  try {
    await deleteSubscription(id, creds);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return notionErrorResponse("subscriptions:delete", err, "No se pudo eliminar el fijo en Notion");
  }
}
