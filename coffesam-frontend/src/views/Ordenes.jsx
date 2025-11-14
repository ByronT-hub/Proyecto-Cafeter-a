import useSWR from 'swr';
import useQuiosco from '../hooks/useQuiosco';
import clienteAxios from '../config/axios';
import { formatearDinero } from '../helpers';
import React from 'react';

// 👉 helper para traducir estados a español
const traducirEstado = (status) => {
  if (!status) return '-';
  const key = String(status).toLowerCase();

  const mapa = {
    pending: 'Pendiente',
    approved: 'Aprobado',
    completed: 'Aprobado',
    paid: 'Aprobado',
    declined: 'Rechazado',
    rejected: 'Rechazado',
    cancelled: 'Cancelado',
    canceled: 'Cancelado',
  };

  return mapa[key] || status; // si viene algo raro, muestra tal cual
};

const EstadoBadge = ({ status }) => {
  const key = (status || '').toLowerCase();

  const colores = {
    pending: 'bg-yellow-500/80 text-yellow-50',
    approved: 'bg-emerald-600/90 text-emerald-50',
    completed: 'bg-emerald-600/90 text-emerald-50',
    declined: 'bg-rose-600/90 text-rose-50',
    cancelled: 'bg-rose-600/90 text-rose-50',
  };
  const cls = colores[key] || 'bg-slate-600/90 text-slate-50';

  return (
    <span className={`text-xs px-3 py-1 rounded-full font-semibold shadow-sm ${cls}`}>
      {traducirEstado(status) || 'Pendiente'}
    </span>
  );
};

export default function Ordenes() {
  const token = localStorage.getItem('AUTH_TOKEN');

  // fetcher devuelve directamente el body (response.data)
  const fetcher = () =>
    clienteAxios('/api/pedidos', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    }).then((r) => r.data);

  const { data, error, isLoading } = useSWR('/api/pedidos', fetcher, {
    refreshInterval: 5000, // si querés, vuelve a 1000
  });

  const { handleClickCompletarPedido } = useQuiosco();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-slate-900/80 rounded-3xl border border-slate-800">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-200 text-sm">Cargando órdenes...</p>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-slate-900/80 rounded-3xl border border-rose-700/60">
        <p className="text-rose-200 font-medium">
          Error cargando pedidos.
        </p>
      </div>
    );
  }

  // Normalizamos: puede venir {data:[...]} o directamente [...]
  const pedidos = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];

  return (
    <div className="min-h-[60vh] bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 rounded-3xl border border-slate-800/70 shadow-2xl p-6 sm:p-8">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white drop-shadow">
            Órdenes
          </h1>
          <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">
            Administra las órdenes en tiempo real: revisa su estado, el detalle de productos y marca como completadas.
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-slate-900/80 border border-slate-700 text-[11px] text-slate-300 uppercase tracking-wide">
          Panel de cocina / barista
        </div>
      </header>

      {pedidos.length === 0 ? (
        <p className="text-slate-400 text-sm bg-slate-900/70 border border-slate-800 rounded-2xl px-5 py-6 text-center">
          No hay pedidos por ahora. En cuanto llegue uno nuevo aparecerá aquí. ☕
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pedidos.map((pedido) => (
            <div
              key={pedido.id}
              className="p-5 bg-slate-900/80 shadow-xl border border-slate-700 rounded-2xl space-y-4 hover:border-amber-400/60 transition-colors"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-white">
                    Pedido #{pedido.id}
                  </p>
                  <p className="text-xs text-slate-400">
                    {pedido?.created_at
                      ? new Date(pedido.created_at).toLocaleString()
                      : '-'}
                  </p>
                </div>
                <EstadoBadge status={pedido.status} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-200 mb-2">
                  Contenido del pedido
                </p>
                <div className="rounded-xl bg-slate-950/60 border border-slate-800 divide-y divide-slate-800">
                  {pedido.productos?.map((producto) => (
                    <div key={producto.id} className="py-3 px-3">
                      <p className="text-[11px] text-slate-500">ID: {producto.id}</p>
                      <p className="font-medium text-slate-100">{producto.nombre}</p>
                      <p className="text-sm text-slate-300">
                        Cantidad:{' '}
                        <span className="font-bold text-amber-300">
                          {producto?.pivot?.cantidad ?? 1}
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <div className="text-slate-400">Cliente</div>
                  <div className="font-medium text-slate-100">
                    {pedido?.user?.name ?? '-'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Pago</div>
                  <div className="font-medium text-slate-100">
                    {traducirEstado(pedido?.payment_status)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Tarjeta</div>
                  <div className="font-medium text-slate-100">
                    {pedido?.payment_brand
                      ? `${pedido.payment_brand} ••••${pedido?.payment_last4 ?? ''}`
                      : '-'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Creado</div>
                  <div className="font-medium text-slate-100">
                    {pedido?.created_at
                      ? new Date(pedido.created_at).toLocaleTimeString()
                      : '-'}
                  </div>
                </div>
              </div>

              <p className="text-base font-semibold text-amber-400">
                Total a pagar:{' '}
                <span className="font-normal text-slate-100">
                  {formatearDinero(pedido?.total ?? 0)}
                </span>
              </p>

              <button
                type="button"
                className="bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-xl uppercase font-bold text-white text-xs sm:text-sm text-center w-full cursor-pointer tracking-wide shadow-md"
                onClick={() => handleClickCompletarPedido(pedido.id)}
              >
                Completar pedido
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
