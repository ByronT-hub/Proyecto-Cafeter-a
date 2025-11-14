// Luhn + expiración + utilidades básicas

export function validarLuhn(pan = "") {
  const num = pan.replace(/\D/g, "");
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = parseInt(num[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return num.length >= 13 && sum % 10 === 0;
}

export function formatearPAN(value = "") {
  return value
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function validarExp(mmaa = "") {
  // esperado "MM/AA"
  const match = mmaa.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const mm = parseInt(match[1], 10);
  const yy = parseInt(match[2], 10);
  if (mm < 1 || mm > 12) return false;

  // convertir a 20YY (asumiendo rango 2000-2099 para el curso)
  const fullYear = 2000 + yy;

  const hoy = new Date();
  const ultimoDiaMes = new Date(fullYear, mm, 0);
  return ultimoDiaMes >= new Date(hoy.getFullYear(), hoy.getMonth(), 1);
}

export function limpiarExp(value = "") {
  // deja solo dígitos y coloca slash
  const d = value.replace(/\D/g, "").slice(0, 4);
  if (d.length <= 2) return d;
  return d.slice(0, 2) + "/" + d.slice(2);
}

export function validarCVV(value = "") {
  const d = value.replace(/\D/g, "");
  return d.length === 3 || d.length === 4;
}

export function ultimos4(pan = "") {
  const d = pan.replace(/\D/g, "");
  return d.slice(-4);
}

export function detectarMarca(pan = "") {
  const d = pan.replace(/\D/g, "");
  if (/^4/.test(d)) return "visa";
  if (/^5[1-5]/.test(d)) return "mastercard";
  if (/^3[47]/.test(d)) return "amex";
  return "desconocida";
}
