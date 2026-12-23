// Période des fêtes : du 1er décembre au 6 janvier inclus.
export function isFestiveSeason(date = new Date()) {
  const m = date.getMonth()
  return m === 11 || (m === 0 && date.getDate() <= 6)
}
