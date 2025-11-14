// src/views/MisPedidos.jsx
import useSWR from "swr";
import clienteAxios from "../config/axios";
import { formatearDinero } from "../helpers";
import { etiquetaEstadoEs, motivoEs } from "../helpers/pagos";
import { useMemo, useState } from "react";
import ModalPago from "../components/ModalPago";

// 👇 NUEVO: usamos el mismo servicio de pagos que Checkout
import { autorizarPago } from "../services/pagos.api";
import { useNavigate } from "react-router-dom";

export default function MisPedidos() {
  const token = localStorage.getItem("AUTH_TOKEN");
  const [reintentarPedido, setReintentarPedido] = useState(null);
  const navigate = useNavigate(); // 👈 NUEVO

  // 👇 NUEVO fetcher: trae TODAS las páginas, no solo 10 pedidos
  const fetcher = async (url) => {
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    };

    // 1) Primera página
    let resp = await clienteAxios(url, { headers });
    let payload = resp.data;

    // Si NO viene paginado (ya es un array), lo devolvemos tal cual
    if (!Array.isArray(payload?.data) || !Array.isArray(payload?.links)) {
      return payload;
    }

    // 2) Acumular todas las páginas
    let allData = [...payload.data];
    let nextLinkObj = payload.links.find(
      (l) =>
        l.url &&
        (String(l.label).toLowerCase().includes("next") ||
          String(l.label).toLowerCase().includes("siguiente"))
    );

    // Mientras haya link "Next / Siguiente", seguir pidiendo
    while (nextLinkObj && nextLinkObj.url) {
      const nextResp = await clienteAxios(nextLinkObj.url, { headers });
      const nextPayload = nextResp.data;

      if (Array.isArray(nextPayload?.data)) {
        allData = allData.concat(nextPayload.data);
      }

      if (!Array.isArray(nextPayload?.links)) break;

      nextLinkObj = nextPayload.links.find(
        (l) =>
          l.url &&
          (String(l.label).toLowerCase().includes("next") ||
            String(l.label).toLowerCase().includes("siguiente"))
      );
    }

    // 3) Regresamos el mismo objeto pero con TODOS los pedidos
    return { ...payload, data: allData };
  };

  const { data, error, isLoading, mutate } = useSWR("/api/orders", fetcher);

  // 👇 Estos NO son hooks, solo cálculo normal
  const pedidos = Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data)
    ? data
    : [];

  const links = Array.isArray(data?.links) ? data.links : [];

  const stats = useMemo(() => {
    const total = pedidos.length;
    let aprobados = 0;
    let rechazados = 0;

    pedidos.forEach((p) => {
      const s = (p.payment_status || p.status || p.estado || "").toLowerCase();
      if (["approved", "paid", "autorizado"].includes(s)) aprobados++;
      if (["declined", "rechazado"].includes(s)) rechazados++;
    });

    return { total, aprobados, rechazados };
  }, [pedidos]);

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-900">
        <p className="text-slate-300 text-sm animate-pulse">
          Cargando tus pedidos…
        </p>
      </div>
    );
  }

  if (error) {
    const msg =
      error?.response?.status === 401
        ? "⚠️ No autorizado. Inicia sesión nuevamente."
        : error?.response?.data?.message || "❌ Error al cargar tus pedidos.";
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-900">
        <p className="text-red-400 font-medium">{msg}</p>
      </div>
    );
  }

  // ⬇️ Esta función AHORA usa el MISMO flujo que Checkout (autorizarPago)
  async function pagarPedido(pedido, tarjeta) {
    // === NUEVO: flujo usando microservicio de tarjetas, igual que Checkout ===
    const body = {
      pedido_id: Number(pedido.id),
      monto_centavos: Math.round(
        (pedido.total_cents ?? pedido.total * 100) || 0
      ),
      moneda: "GTQ",
      tarjeta, // el modal ya manda { nombre_titular, pan, exp_mm, exp_yy, ccv }
    };

    const { ok, status, data } = await autorizarPago(token, body);

    if (ok && data?.estado === "autorizado") {
      // refrescar listado y mandar al comprobante (mismo comportamiento que Checkout)
      try {
        await mutate();
      } catch (e) {
        console.warn("No se pudo refrescar pedidos:", e);
      }

      try {
        navigate("/comprobante", { state: { pago: data } });
      } catch (e) {
        console.warn("No se pudo navegar al comprobante:", e);
      }

      return data; // detenemos aquí, ya fue autorizado
    }

    // === Mismas validaciones/errores que en Checkout.jsx ===
    if (status === 402 || data?.estado === "rechazado") {
      alert(data?.mensaje || "Pago rechazado: fondos insuficientes.");
      return;
    } else if (status === 422) {
      alert("El monto enviado no coincide con el total del pedido.");
      return;
    } else if (status >= 500) {
      alert("Servicio de pagos no disponible. Intenta luego.");
      return;
    } else if (!ok) {
      alert("No se pudo procesar el pago.");
      return;
    }

    // === FLUJO ANTIGUO (se deja como respaldo, SIN borrar nada) ===
    const payload = {
      amount_cents: Math.round(
        (pedido.total_cents ?? pedido.total * 100) || 0
      ),
      currency: "GTQ",
      card: {
        holder_name: tarjeta.nombre_titular,
        pan: tarjeta.pan,
        exp_mm: tarjeta.exp_mm,
        exp_yy: tarjeta.exp_yy,
        ccv: tarjeta.ccv,
      },
    };
    try {
      const { data: resp } = await clienteAxios.post(
        `/api/orders/${pedido.id}/pay`,
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      await mutate();
      return resp;
    } catch (e) {
      console.error(e);
      throw e;
    }
  }

  return (
    <div className="fixed inset-0 overflow-y-auto bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 px-4 sm:px-8 py-10">
      <div className="w-full max-w-6xl mx-auto">
        {/* 🔙 Botón de regresar */}
        <div className="mb-4">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-600 bg-slate-900/80 text-slate-100 text-sm hover:bg-slate-800 hover:border-slate-400 transition-colors shadow-sm"
          >
            <span className="text-lg leading-none">←</span>
            <span>Regresar</span>
          </button>
        </div>

        <div className="w-full grid gap-6 lg:grid-cols-[320px,minmax(0,1fr)]">
          {/* Panel izquierdo */}
          <aside className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white flex items-center gap-3">
                Mis pedidos
                <span className="text-[11px] px-2 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/40">
                  Historial
                </span>
              </h1>
              <p className="mt-3 text-slate-300 text-sm sm:text-base">
                Revisa el estado de tus pedidos, vuelve a intentar pagos
                rechazados y lleva control de lo que has consumido en Coffesam.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 text-center text-xs sm:text-sm">
              <div className="bg-slate-800/80 rounded-xl py-3 border border-slate-700">
                <p className="text-slate-400 uppercase tracking-wide">
                  Total pedidos
                </p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {stats.total}
                </p>
              </div>
              <div className="bg-emerald-900/60 rounded-xl py-3 border border-emerald-700">
                <p className="text-emerald-200 uppercase tracking-wide">
                  Aprobados
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-100">
                  {stats.aprobados}
                </p>
              </div>
              <div className="bg-rose-900/70 rounded-xl py-3 border border-rose-700">
                <p className="text-rose-200 uppercase tracking-wide">
                  Rechazados
                </p>
                <p className="mt-1 text-2xl font-bold text-rose-100">
                  {stats.rechazados}
                </p>
              </div>
            </div>

            <p className="mt-6 text-[11px] text-slate-500">
              🔐 Los pagos se procesan mediante un microservicio de autorización
              de tarjetas. En el sistema solo se guarda el estado, últimos 4
              dígitos y código de autorización.
            </p>
          </aside>

          {/* Panel derecho */}
          <section className="bg-slate-900/85 border border-slate-700 rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col">
            {pedidos.length === 0 ? (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-slate-300 text-sm">
                  Aún no has realizado ningún pedido. ☕
                </p>
              </div>
            ) : (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide">
                    Historial de pedidos
                  </h2>
                  <span className="text-[11px] text-slate-400">
                    Mostrando {pedidos.length} registros
                  </span>
                </div>

                <div className="space-y-3 overflow-y-auto max-h-[70vh] pr-1">
                  {pedidos.map((p) => {
                    const badge = etiquetaEstadoEs(
                      p.payment_status || p.status || p.estado
                    );
                    const motivo = motivoEs(p.payment_reason);
                    const status = (
                      p.payment_status ||
                      p.status ||
                      p.estado ||
                      ""
                    ).toLowerCase();

                    let cardBg = "bg-slate-900/80 border-slate-700/80";
                    if (["approved", "paid", "autorizado"].includes(status))
                      cardBg = "bg-emerald-900/20 border-emerald-600/50";
                    if (["declined", "rechazado"].includes(status))
                      cardBg = "bg-rose-900/20 border-rose-600/50";

                    return (
                      <article
                        key={p.id}
                        className={`rounded-xl border ${cardBg} px-4 py-3`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-50 text-sm">
                              Pedido #{p.id}
                              <span
                                className={`ml-2 text-[10px] sm:text-[11px] uppercase tracking-wide px-2 py-0.5 rounded-full ${badge.className}`}
                              >
                                {badge.text}
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                              {p.created_at
                                ? new Date(p.created_at).toLocaleString()
                                : "Fecha no disponible"}
                            </p>
                          </div>

                          <div className="text-right text-xs sm:text-sm">
                            <p className="text-slate-400 uppercase tracking-wide">
                              Total
                            </p>
                            <p className="font-bold text-slate-50">
                              {formatearDinero(p.total || 0)}
                            </p>
                          </div>
                        </div>

                        {Array.isArray(p.productos) &&
                          p.productos.length > 0 && (
                            <div className="mt-2 grid gap-1 text-xs text-slate-200 border-t border-slate-700/80 pt-2">
                              {p.productos.map((prod) => (
                                <div
                                  key={prod.id}
                                  className="flex items-center justify-between"
                                >
                                  <div>
                                    <p className="font-medium">
                                      {prod.nombre}
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                      Cantidad:{" "}
                                      <span className="font-semibold text-slate-100">
                                        {prod.pivot?.cantidad ??
                                          prod.cantidad ??
                                          1}
                                      </span>
                                    </p>
                                  </div>
                                  {prod.pivot?.precio && (
                                    <p className="text-[11px] text-slate-300">
                                      {formatearDinero(prod.pivot.precio)}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                        {(status === "declined" || status === "rechazado") &&
                          motivo && (
                            <div className="mt-2 text-[12px] bg-rose-900/40 text-rose-100 border border-rose-500/60 rounded-lg p-2">
                              <p className="font-semibold text-[11px] uppercase tracking-wide">
                                Motivo del rechazo
                              </p>
                              <p>{motivo}</p>
                            </div>
                          )}

                        <div className="mt-3 flex justify-end gap-2">
                          {(status === "declined" ||
                            status === "rechazado") && (
                            <button
                              onClick={() => setReintentarPedido(p)}
                              className="px-3 py-1.5 rounded-full bg-indigo-500 text-white text-[11px] sm:text-xs hover:bg-indigo-600 transition-colors shadow-sm"
                            >
                              Reintentar pago
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Paginación oculta */}
                {/* {links.length > 0 && (...)} */}
              </>
            )}
          </section>
        </div>
      </div>

      <ModalPago
        abierto={!!reintentarPedido}
        cerrar={() => setReintentarPedido(null)}
        totalCentavos={
          reintentarPedido
            ? Math.round(
                (reintentarPedido.total_cents ??
                  reintentarPedido.total * 100) || 0
              )
            : 0
        }
        onPagar={async (tarjeta) => {
          if (!reintentarPedido) return;
          await pagarPedido(reintentarPedido, tarjeta);
          setReintentarPedido(null);
        }}
      />
    </div>
  );
}
