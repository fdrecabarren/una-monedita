import { z } from "zod";

// Id de página de Notion: 32 hex, con o sin guiones. Los ids de la URL terminan en la
// ruta del pedido a api.notion.com, así que se validan antes de usarlos.
export const isNotionId = (id: string): boolean => /^[0-9a-f]{32}$/i.test(id.replace(/-/g, ""));

// Id de una relación en el cuerpo del pedido (categoría, cuenta). "" = sin relación.
export const relationId = z.string().refine((s) => s === "" || isNotionId(s), "Id inválido");
