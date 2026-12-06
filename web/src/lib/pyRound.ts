/** round() ala Python: pembulatan nilai biner yang sebenarnya, dan bila
 * tepat di tengah dibulatkan ke angka genap (banker's rounding). */
export function pyRound(x: number, digits = 0): number {
  const f = 10 ** digits;
  const twice = x * f * 2;
  if (Number.isInteger(twice) && Math.abs(twice) % 2 === 1) {
    const lo = Math.floor(x * f);
    return (lo % 2 === 0 ? lo : lo + 1) / f;
  }
  return digits === 0 ? Math.round(x) : Number(x.toFixed(digits));
}
