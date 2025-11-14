import clienteAxios from "./axios";

// Crear un nuevo pedido
export const crearPedidoAPI = async ({ productos, total }) => {
  const { data } = await clienteAxios.post(
    "/api/orders",
    {
      total,
      productos: productos.map((p) => ({
        id: p.id,
        cantidad: p.cantidad || 1,
      })),
    },
    { headers: { Accept: "application/json" } }
  );
  return data; // { ok:true, id, status }
};

// Realizar el pago de un pedido
export const pagarPedidoAPI = async ({ pedidoId, totalCentavos, tarjeta }) => {
  const { data } = await clienteAxios.post(
    `/api/orders/${pedidoId}/pay`,
    {
      amount_cents: totalCentavos,
      currency: "GTQ",
      card: tarjeta,
    },
    { headers: { Accept: "application/json" } }
  );
  return data; // { approved: true/false, ... }
};

// Completar pedido desde el panel admin (opcional)
export const completarPedidoAPI = async ({ pedidoId, token }) => {
  const { data } = await clienteAxios.put(
    `/api/pedidos/${pedidoId}`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );
  return data;
};
