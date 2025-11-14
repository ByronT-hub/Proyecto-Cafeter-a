// src/helpers/pagos.js
export function etiquetaEstadoEs(status) {
  const s = (status || '').toLowerCase();
  if (s === 'approved')  return {text: 'APROBADO',  className: 'bg-green-100 text-green-800'};
  if (s === 'declined')  return {text: 'RECHAZADO', className: 'bg-red-100 text-red-800'};
  if (s === 'completed') return {text: 'COMPLETADO',className: 'bg-sky-100 text-sky-800'};
  return {text: 'PENDIENTE', className: 'bg-gray-100 text-gray-700'};
}

export function motivoEs(reason) {
  const r = (reason || '').toLowerCase();
  const map = {
    insufficient_funds: 'Fondos insuficientes',
    card_blocked: 'Tarjeta bloqueada',
    card_not_found: 'Tarjeta no encontrada',
    card_expired: 'Tarjeta vencida',
    invalid_format: 'Formato inválido',
    monto_incoherente: 'Monto incoherente',
  };
  return map[r] || (reason ? reason : null);
}
