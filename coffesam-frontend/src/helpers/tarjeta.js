// Algoritmo de Luhn para validar PAN
export function validarLuhn(pan = "") {
  const limpios = pan.replace(/\s+/g, "");
  if (!/^\d{12,19}$/.test(limpios)) return false;

  let suma = 0;
  let alternar = false;

  for (let i = limpios.length - 1; i >= 0; i--) {
    let n = parseInt(limpios[i], 10);
    if (alternar) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    suma += n;
    alternar = !alternar;
  }
  return (suma % 10) === 0;
}

export function validarExp(mm = "", yy = "") {
  if (!/^\d{2}$/.test(mm) || !/^\d{2}$/.test(yy)) return false;
  const mes = parseInt(mm, 10);
  if (mes < 1 || mes > 12) return false;

  // Año YY relativo: 00..99 → asumimos 2000..2099
  const ahora = new Date();
  const anioActualYY = Number(String(ahora.getFullYear()).slice(-2));
  const mesActual = ahora.getMonth() + 1;

  const tarjeta = { yy: parseInt(yy, 10), mm: mes };
  if (tarjeta.yy < anioActualYY) return false;
  if (tarjeta.yy === anioActualYY && tarjeta.mm < mesActual) return false;

  return true;
}

export function validarCCV(ccv = "") {
  return /^\d{3,4}$/.test(ccv);
}

// Limpia espacios del PAN para enviar al backend
export function limpiarPAN(pan = "") {
  return pan.replace(/\s+/g, "");
}
