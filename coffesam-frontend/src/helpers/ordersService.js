import { api } from "./api";

export const fetchOrders = async () => {
  const { data } = await api.get("/orders");
  // En tu backend, index() de pedidos devuelve una colección (puede venir como { data: [] } ó [] )
  // Normalizamos para que Ordenes.jsx siempre reciba un array plano:
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};
