// Tests de la CSP (lib/auth/csp.ts), la validación de ids (lib/notion/ids.ts) y los
// mensajes de error que ve el cliente (lib/notion/errors.ts). Se compila con tsc y se
// corre con node (ver README, sección Tests).

import { buildCsp, createNonce } from "../lib/auth/csp";
import { isNotionId, relationId } from "../lib/notion/ids";
import { notionErrorMessage } from "../lib/notion/errors";

let passed = 0;
const failures: string[] = [];

function eq<T>(name: string, actual: T, expected: T) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) passed++;
  else failures.push(`${name}: esperaba ${e}, obtuvo ${a}`);
}

// ---- CSP ----
const prod = buildCsp("abc", false);
const scriptSrc = prod.split("; ").find((d) => d.startsWith("script-src")) ?? "";
eq("scripts: nonce del pedido", scriptSrc.includes("'nonce-abc'"), true);
eq("scripts: nunca inline ni eval en producción", /unsafe-/.test(scriptSrc), false);
eq("connect-src solo al propio origen", prod.includes("connect-src 'self';"), true);
eq("sin iframes ajenos", prod.includes("frame-ancestors 'none'"), true);
eq("desarrollo permite eval", buildCsp("abc", true).includes("'unsafe-eval'"), true);
eq("nonces distintos", createNonce() !== createNonce(), true);
eq("nonce válido para CSP", /^[A-Za-z0-9+/]{22}==$/.test(createNonce()), true);

// ---- ids ----
const ID = "36d5c48e-39b6-8172-ba4b-c2c59fa3fe6f";
eq("id con guiones", isNotionId(ID), true);
eq("id sin guiones", isNotionId(ID.replace(/-/g, "")), true);
eq("id con ruta", isNotionId("../databases/" + ID), false);
eq("id con query", isNotionId(ID + "?x=1"), false);
eq("id temporal", isNotionId("tmp-123"), false);
eq("relación válida", relationId.safeParse(ID).success, true);
eq("relación vacía = sin categoría", relationId.safeParse("").success, true);
eq("relación inválida", relationId.safeParse("../x").success, false);

// ---- errores ----
const full = 'Notion create database error 403: {"object":"error","message":"This workspace has used all of its free blocks","request_id":"r1"}';
eq("motivo de Notion sin el JSON", notionErrorMessage(new Error(full)), "This workspace has used all of its free blocks");
eq("error interno no se muestra", notionErrorMessage(new Error("connect ECONNREFUSED 10.0.0.1:443")), undefined);
eq("JSON roto no se muestra", notionErrorMessage(new Error("Notion query error 500: {oops}")), undefined);
eq("sin mensaje", notionErrorMessage(new Error("Notion query error 502: {}")), undefined);

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`test-seguridad: ${passed} OK`);
