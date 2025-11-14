// Calcula el total del carrito sumando precio * cantidad
export const calcularTotal = (productos = []) =>
  productos.reduce(
    (acumulador, producto) =>
      acumulador + Number(producto.precio) * Number(producto.cantidad || 1),
    0
  );

// Convierte el total a centavos (para microservicios de pago)
export const convertirACentavos = (monto) =>
  Math.round(Number(monto) * 100);
