import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export default function ComprobantePago() {
  const navigate = useNavigate();
  const location = useLocation();
  const [datos, setDatos] = useState(null);

  useEffect(() => {
    const info = location.state?.pago;
    if (!info) navigate("/auth/mis-pedidos");
    else setDatos(info);
  }, [location, navigate]);

  if (!datos) return null;

  return (
    <div style={{
      display:"flex", justifyContent:"center", alignItems:"center",
      minHeight:"100vh", background:"#0f172a", color:"#fff"
    }}>
      <div style={{
        background:"#1e293b", borderRadius:"14px", padding:"2rem",
        boxShadow:"0 10px 25px rgba(0,0,0,.4)", width:"min(90vw,420px)"
      }}>
        <h2 style={{textAlign:"center", marginBottom:"1rem"}}>✅ Pago aprobado</h2>

        <div style={{fontSize:"14px", lineHeight:"1.6"}}>
          <p><b>Pedido:</b> #{datos.pedido_id}</p>
          <p><b>Monto:</b> Q {(datos.monto_centavos/100).toFixed(2)} GTQ</p>
          <p><b>Autorización:</b> {datos.codigo}</p>
          <p><b>Tarjeta:</b> **** {datos.ultimos4}</p>
          <p><b>Marca:</b> {datos.brand}</p>
          <p><b>Fecha:</b> {new Date().toLocaleString()}</p>
        </div>

        <hr style={{margin:"1rem 0", borderColor:"#334155"}}/>

        <button
          onClick={() => window.print()}
          style={{
            width:"100%", padding:"10px", border:"none", borderRadius:"10px",
            background:"linear-gradient(135deg,#22c55e,#16a34a)", color:"#fff",
            fontWeight:"bold", cursor:"pointer"
          }}>
          🖨️ Imprimir o guardar PDF
        </button>

        <button
          onClick={() => navigate("/auth/mis-pedidos")}
          style={{
            width:"100%", padding:"10px", border:"none", borderRadius:"10px",
            background:"#334155", color:"#fff", marginTop:"10px"
          }}>
          ← Volver a mis pedidos
        </button>

        {/* ✅ NUEVO BOTÓN AÑADIDO */}
        <button
          onClick={() => navigate("/")}
          style={{
            width:"100%", padding:"10px", border:"none", borderRadius:"10px",
            background:"#1e40af", color:"#fff", marginTop:"10px",
            fontWeight:"bold", cursor:"pointer"
          }}>
          🏠 Volver al inicio
        </button>
      </div>
    </div>
  );
}
