import { useEffect, useMemo, useState } from "react";

function luhnOk(num) {
  const digits = (num || "").replace(/\D/g, "");
  let sum = 0, alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return digits.length >= 13 && sum % 10 === 0;
}

function mmAaOk(mm, yy) {
  const m = parseInt(mm, 10), y = parseInt(yy, 10);
  if (!(m >= 1 && m <= 12) || !(y >= 0 && y <= 99)) return false;
  const now = new Date();
  const y2 = now.getFullYear() % 100, m2 = now.getMonth() + 1;
  return y > y2 || (y === y2 && m >= m2);
}

export default function ModalPago({ abierto, cerrar, onPagar, totalCentavos }) {
  const [nombre, setNombre] = useState("");
  const [pan, setPan] = useState("");
  const [mm, setMm] = useState("");
  const [yy, setYy] = useState("");
  const [cvv, setCvv] = useState("");
  const [enviando, setEnviando] = useState(false);

  const total = useMemo(() => (totalCentavos / 100).toFixed(2), [totalCentavos]);

  useEffect(() => {
    if (abierto) {
      setNombre(""); setPan(""); setMm(""); setYy(""); setCvv("");
      setEnviando(false);
      setTimeout(() => { document.getElementById("nombreTitular")?.focus(); }, 10);
    }
  }, [abierto]);

  const panValido = luhnOk(pan);
  const fechaValida = mmAaOk(mm, yy);
  const cvvValido = /^\d{3,4}$/.test(cvv);
  const habilitado = panValido && fechaValida && cvvValido && nombre.trim().length >= 3 && !enviando;

  async function pagar() {
    if (!habilitado) return;
    setEnviando(true);
    await onPagar({
      nombre_titular: nombre.trim(),
      pan: pan.replace(/\s+/g, ""),
      exp_mm: mm.padStart(2, "0"),
      exp_yy: yy.padStart(2, "0"),
      ccv: cvv
    }).finally(() => setEnviando(false));
  }

  if (!abierto) return null;

  return (
    <div
      className="modal-overlay"
      aria-modal="true"
      role="dialog"
      onClick={(e) => e.target.classList.contains("modal-overlay") && cerrar()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",   // 🔥 Fondo TRANSPARENTE como antes
        backdropFilter: "blur(2px)",      // blur suave
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 50
      }}
    >
      <div
        style={{
          width: "min(520px, 95vw)",
          background: "rgba(2, 6, 23, 0.90)",      // 🔥 Caja oscura con opacidad
          borderRadius: "18px",
          padding: "26px",
          boxShadow: "0 18px 40px rgba(0,0,0,.55)",
          border: "1px solid rgba(148,163,184,.25)",
          color: "#fff"
        }}
      >
        {/* Título y monto */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16
        }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Pagar pedido</h2>

          <span style={{
            padding: "6px 12px",
            borderRadius: 999,
            background: "rgba(15,23,42,.7)",
            border: "1px solid rgba(75,85,99,.7)",
            fontSize: 13
          }}>
            Monto: <b>Q {total}</b>
          </span>
        </div>

        {/* FORM */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Nombre */}
          <div>
            <label style={{ fontSize: 13 }}>Nombre del titular</label>
            <input
              id="nombreTitular"
              className="inp"
              autoComplete="cc-name"
              placeholder="Como aparece en la tarjeta"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              style={{
                width: "100%",
                marginTop: 4,
                background: "rgba(255,255,255,.06)",
                border: "1px solid rgba(255,255,255,.15)",
                padding: "10px 12px",
                borderRadius: 10,
                color: "#fff"
              }}
            />
          </div>

          {/* PAN */}
          <div>
            <label style={{ fontSize: 13 }}>Número de tarjeta</label>
            <input
              className="inp"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="#### #### #### ####"
              value={pan}
              onChange={(e) => {
                let v = e.target.value.replace(/\D/g, "").slice(0, 19);
                v = v.replace(/(.{4})/g, "$1 ").trim();
                setPan(v);
              }}
              style={{
                width: "100%",
                marginTop: 4,
                background: "rgba(255,255,255,.06)",
                border: "1px solid rgba(255,255,255,.15)",
                padding: "10px 12px",
                borderRadius: 10,
                letterSpacing: 1,
                color: "#fff"
              }}
            />
          </div>

          {/* MM / AA / CVV */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ fontSize: 13 }}>MM</label>
              <input
                className="inp"
                inputMode="numeric"
                placeholder="MM"
                value={mm}
                onChange={(e) => setMm(e.target.value.replace(/\D/g, "").slice(0, 2))}
                style={{
                  width: "100%",
                  marginTop: 4,
                  background: "rgba(255,255,255,.06)",
                  border: "1px solid rgba(255,255,255,.15)",
                  padding: "10px 12px",
                  borderRadius: 10,
                  textAlign: "center",
                  color: "#fff"
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: 13 }}>AA</label>
              <input
                className="inp"
                inputMode="numeric"
                placeholder="AA"
                value={yy}
                onChange={(e) => setYy(e.target.value.replace(/\D/g, "").slice(0, 2))}
                style={{
                  width: "100%",
                  marginTop: 4,
                  background: "rgba(255,255,255,.06)",
                  border: "1px solid rgba(255,255,255,.15)",
                  padding: "10px 12px",
                  borderRadius: 10,
                  textAlign: "center",
                  color: "#fff"
                }}
              />
            </div>

            {/* CVV OCULTO 🔥 */}
            <div>
              <label style={{ fontSize: 13 }}>CVV</label>
              <input
                type="password"                // 🔥 OCULTAMOS CVV
                className="inp"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="***"
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                style={{
                  width: "100%",
                  marginTop: 4,
                  background: "rgba(255,255,255,.06)",
                  border: "1px solid rgba(255,255,255,.15)",
                  padding: "10px 12px",
                  borderRadius: 10,
                  textAlign: "center",
                  color: "#fff",
                  WebkitTextSecurity: "disc"    // 🔥 oculta los caracteres
                }}
              />
            </div>
          </div>
        </div>

        {/* VALIDACIONES */}
        <div style={{ minHeight: 20, marginTop: 8, fontSize: 12, color: "#fecaca" }}>
          {!panValido && pan && "⚠️ Tarjeta inválida (Luhn)."}
          {!fechaValida && (mm || yy) && " ⚠️ Fecha inválida."}
          {!cvvValido && cvv && " ⚠️ CVV inválido."}
        </div>

        {/* BOTONES */}
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <button
            onClick={cerrar}
            style={{
              flex: 1,
              padding: "11px 14px",
              background: "rgba(31,41,55,.9)",
              border: "1px solid rgba(75,85,99,.8)",
              borderRadius: 999,
              color: "#e5e7eb",
              cursor: "pointer"
            }}
          >
            Cancelar
          </button>

          <button
            onClick={pagar}
            disabled={!habilitado}
            style={{
              flex: 1,
              padding: "11px 14px",
              borderRadius: 999,
              border: "none",
              background: habilitado
                ? "linear-gradient(135deg,#22c55e,#16a34a)"
                : "rgba(31,41,55,0.5)",
              color: "#fff",
              cursor: habilitado ? "pointer" : "not-allowed",
              boxShadow: habilitado ? "0 10px 25px rgba(22,163,74,.3)" : "none",
            }}
          >
            {enviando ? "Procesando..." : "Pagar ahora"}
          </button>
        </div>
      </div>
    </div>
  );
}
