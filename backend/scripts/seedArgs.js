/**
 * Opciones de `npm run db:seed`: `--stock N`, `--stock=N` y `--sin-campana`.
 * En PowerShell, `npm run db:seed -- --stock 5` llega como solo `5` (PowerShell
 * se come el `--stock`): un número suelto también se toma como stock.
 */
export function parseSeedArgs(argv = []) {
  let raw;
  const eq = argv.find(a => a.startsWith('--stock='));
  const i = argv.indexOf('--stock');
  if (eq) raw = eq.slice('--stock='.length);
  else if (i >= 0) raw = argv[i + 1];
  else raw = argv.find(a => /^\d+$/.test(a));
  const stock = raw === undefined ? 0 : Number(raw);
  if (!Number.isInteger(stock) || stock < 0 || stock > 1000) {
    throw new Error('--stock debe ser un número entero entre 0 y 1000');
  }
  return { stock, withCampaign: !argv.includes('--sin-campana') };
}
