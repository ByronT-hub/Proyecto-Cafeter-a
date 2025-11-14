// src/views/Checkout.jsx
import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { autorizarPago } from "../services/pagos.api";
import { apiGet } from "../services/api";
import ModalPago from "../components/ModalPago";
import QuioscoContext from "../context/QuioscoProvider";
import { formatearDinero } from "../helpers"; // 👈 agregado para mostrar Q 29.90

export default function Checkout() {
  const [pedidoId, setPedidoId] = useState(null);
  const [totalCentavos, setTotalCentavos] = useState(0);
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [items, setItems] = useState([]); // 👈 artículos del pedido
  const moneda = "GTQ";
  const token = localStorage.getItem("AUTH_TOKEN") || "";
  const navigate = useNavigate();

  // Traemos también posibles items desde el contexto (no rompe si no existen)
  const { vaciarCarrito, pedido, carrito } = useContext(QuioscoContext);

  // Cargar último pedido pendiente del usuario
  useEffect(() => {
    async function cargar() {
      setCargando(true);
      const { ok, data } = await apiGet(
        "/api/pedidos/pending/latest",
        token
      );

      if (ok && data?.pedido) {
        setPedidoId(data.pedido.id);
        setTotalCentavos(Number(data.pedido.total_cents || 0));

        // Intentar detectar los productos/artículos que vienen del backend
        let productos = [];
        if (Array.isArray(data.pedido.productos)) {
          productos = data.pedido.productos;
        } else if (Array.isArray(data.pedido.items)) {
          productos = data.pedido.items;
        } else if (Array.isArray(data.pedido.detalles)) {
          productos = data.pedido.detalles;
        } else if (Array.isArray(data.pedido.lineas)) {
          productos = data.pedido.lineas;
        } else {
          // Búsqueda genérica: algún array con objetos que tengan nombre/name
          const key = Object.keys(data.pedido || {}).find((k) => {
            const val = data.pedido[k];
            return (
              Array.isArray(val) &&
              val.length > 0 &&
              typeof val[0] === "object" &&
              (val[0].nombre || val[0].name)
            );
          });
          if (key) productos = data.pedido[key];
        }

        // Si no encontramos nada en el backend, probamos con el contexto
        if (!productos.length) {
          const desdeContext =
            Array.isArray(pedido)
              ? pedido
              : Array.isArray(pedido?.items)
              ? pedido.items
              : Array.isArray(carrito)
              ? carrito
              : [];
          if (desdeContext.length) {
            productos = desdeContext;
          }
        }

        setItems(productos);
      } else {
        setPedidoId(null);
        setTotalCentavos(0);
        setItems([]);
      }
      setCargando(false);
    }
    cargar();
  }, [token, pedido, carrito]);

  // Callback del modal para ejecutar el pago
  async function onPagar(tarjeta) {
    const body = {
      pedido_id: Number(pedidoId),
      monto_centavos: Number(totalCentavos),
      moneda,
      tarjeta,
    };

    const { ok, status, data } = await autorizarPago(token, body);

    if (ok && data?.estado === "autorizado") {
      // limpiar carrito al aprobar
      try {
        vaciarCarrito?.();
      } catch {}
      setAbierto(false);
      // Redirigir a comprobante con la info del pago
      navigate("/comprobante", { state: { pago: data } });
      return;
    }

    // Manejo de errores
    if (status === 402 || data?.estado === "rechazado") {
      alert(data?.mensaje || "Pago rechazado: fondos insuficientes.");
    } else if (status === 422) {
      alert("El monto enviado no coincide con el total del pedido.");
    } else if (status >= 500) {
      alert("Servicio de pagos no disponible. Intenta luego.");
    } else {
      alert("No se pudo procesar el pago.");
    }
  }

  const totalTexto = (totalCentavos / 100).toFixed(2);

  // 👇 Texto compacto con los productos del pedido (lo que vas a pagar)
  const resumenProductos =
    items.length > 0
      ? items
          .map((item, index) => {
            const nombre = item.nombre || item.name || `Artículo ${index + 1}`;
            const cantidad =
              item.cantidad ?? item.qty ?? item?.pivot?.cantidad ?? 1;
            return `${cantidad} x ${nombre}`;
          })
          .join(" · ")
      : "";

  // 👇 usamos items como productos dentro de pedidoActual para tu snippet
  const pedidoActual = { productos: items };

  return (
    <div
      style={{
        minHeight: "80vh",
        padding: "2rem 1.5rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(circle at top, rgba(129,140,248,.25), transparent 55%)",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 520,
          background: "#0f172a",
          color: "#f9fafb",
          borderRadius: 20,
          padding: "1.8rem 1.8rem 1.6rem",
          boxShadow: "0 18px 40px rgba(15,23,42,.65)",
          border: "1px solid rgba(148,163,184,.4)",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "1.2rem",
          }}
        >
          <div>
            <h1
              style={{
                fontSize: "1.5rem",
                fontWeight: 700,
                margin: 0,
              }}
            >
              Confirmar pedido
            </h1>
            <p
              style={{
                marginTop: 6,
                fontSize: 13,
                color: "#9ca3af",
              }}
            >
              Revisa el resumen y continúa para completar tu pago con tarjeta.
            </p>
          </div>
          <div
            style={{
              fontSize: 11,
              padding: "4px 10px",
              borderRadius: 999,
              background: "rgba(55,65,81,.6)",
              border: "1px solid rgba(148,163,184,.5)",
            }}
          >
            <span style={{ opacity: 0.8 }}>Estado:</span>{" "}
            <strong>
              {cargando
                ? "Cargando…"
                : pedidoId
                ? "Pendiente de pago"
                : "Sin pedido"}
            </strong>
          </div>
        </header>

        {/* Detalle del pedido */}
        <section
          style={{
            background: "rgba(15,23,42,0.85)",
            borderRadius: 16,
            padding: "0.9rem 1.1rem",
            border: "1px solid rgba(148,163,184,.35)",
            marginBottom: "1.2rem",
          }}
        >
          {cargando ? (
            <p style={{ fontSize: 13, color: "#9ca3af" }}>
              Cargando pedido…
            </p>
          ) : pedidoId ? (
            <div style={{ fontSize: 14 }}>
              <p style={{ marginBottom: 4 }}>
                <span style={{ color: "#9ca3af" }}>Pedido actual: </span>
                <strong>#{pedidoId}</strong>
              </p>
              <p style={{ marginBottom: 4 }}>
                <span style={{ color: "#9ca3af" }}>Total:</span>{" "}
                <strong>
                  Q {totalTexto} {moneda}
                </strong>
              </p>

              {/* 👇 AQUÍ se ve qué productos estás pagando en texto compacto */}
              {resumenProductos && (
                <p
                  style={{
                    marginTop: 4,
                    fontSize: 12,
                    color: "#e5e7eb",
                    lineHeight: 1.4,
                  }}
                >
                  <span style={{ color: "#9ca3af" }}>Artículos:</span>{" "}
                  {resumenProductos}
                </p>
              )}

              {/* 🔹 NUEVO: Detalle del pedido dentro del mismo recuadro */}
              {Array.isArray(pedidoActual.productos) &&
                pedidoActual.productos.length > 0 && (
                  <div className="mt-2 rounded-xl bg-slate-950/40 border border-slate-800/70 px-3 py-2">
                    <p className="text-[11px] uppercase tracking-wide text-slate-400 mb-1">
                      Detalle del pedido
                    </p>

                    <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                      {pedidoActual.productos.map((prod, index) => (
                        <div
                          key={prod.id ?? index}
                          className="flex items-center justify-between gap-3 text-xs text-slate-200 py-1"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">
                              {prod.nombre || prod.name || "Producto"}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Cantidad:{" "}
                              <span className="font-semibold text-slate-100">
                                {prod?.pivot?.cantidad ??
                                  prod.cantidad ??
                                  prod.qty ??
                                  1}
                              </span>
                            </p>
                          </div>

                          <p className="text-[11px] font-semibold text-slate-100 whitespace-nowrap">
                            {formatearDinero(
                              prod?.pivot?.precio ??
                                prod.precio ??
                                (prod.total ?? 0)
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: "#9ca3af" }}>
              No tienes ningún pedido pendiente en este momento.
            </p>
          )}
        </section>

        {/* Info de seguridad */}
        <section
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: "1.2rem",
            padding: "0.6rem 0.1rem",
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              background:
                "linear-gradient(135deg,rgba(34,197,94,0.15),rgba(56,189,248,0.15))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 16,
            }}
          >
            💳
          </div>
          <p style={{ fontSize: 12, color: "#9ca3af", margin: 0 }}>
            Tu pago se procesa de forma segura mediante un microservicio de
            autorización de tarjetas. No almacenamos tu número completo
            ni tu CVV.
          </p>
        </section>

        {/* Botón principal */}
        <button
          onClick={() => setAbierto(true)}
          disabled={cargando || !pedidoId || !totalCentavos}
          aria-disabled={cargando || !pedidoId || !totalCentavos}
          style={{
            width: "100%",
            padding: "0.85rem 1rem",
            marginTop: "0.2rem",
            borderRadius: 999,
            border: "none",
            fontWeight: 600,
            fontSize: 15,
            letterSpacing: 0.3,
            background:
              cargando || !pedidoId || !totalCentavos
                ? "rgba(31,41,55,0.9)"
                : "linear-gradient(135deg,#22c55e,#16a34a)",
            color: "#f9fafb",
            cursor:
              cargando || !pedidoId || !totalCentavos
                ? "not-allowed"
                : "pointer",
            boxShadow:
              cargando || !pedidoId || !totalCentavos
                ? "none"
                : "0 12px 30px rgba(34,197,94,0.45)",
            transition: "transform 0.12s.ease, box-shadow 0.12s.ease",
          }}
          onMouseDown={(e) => {
            if (e.currentTarget.disabled) return;
            e.currentTarget.style.transform = "scale(0.98)";
          }}
          onMouseUp={(e) => {
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          {cargando
            ? "Preparando pedido…"
            : !pedidoId || !totalCentavos
            ? "Sin pedido para pagar"
            : "💳 Ir a pagar"}
        </button>
      </div>

      <ModalPago
        abierto={abierto}
        cerrar={() => setAbierto(false)}
        onPagar={onPagar}
        totalCentavos={totalCentavos}
      />
    </div>
  );
}
