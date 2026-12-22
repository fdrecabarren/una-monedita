// Política de seguridad de contenido (CSP). Función pura para poder testearla.
//
// Importa sobre todo por la copia de la conexión en localStorage (`um.conn`, ver
// lib/conn-backup.ts): si alguien lograra inyectar HTML, sin CSP podría correr un
// script que la lea y la mande afuera. Con esta política solo corren scripts con el
// nonce del pedido (Next se lo pone a los suyos al leer este header en el pedido) y
// connect-src 'self' no deja mandar datos a otro dominio con fetch.
//
// style-src lleva 'unsafe-inline' porque la UI usa atributos `style` en casi todos
// los componentes, y esos no admiten nonce.
export function buildCsp(nonce: string, development: boolean): string {
  return [
    "default-src 'self'",
    // `next dev` necesita eval (React arma los stacks de error con eval)
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // en desarrollo, el websocket de recarga
    `connect-src 'self'${development ? " ws: wss:" : ""}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

// 128 bits al azar por pedido.
export function createNonce(): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
}
