// Die Bewertung der Ziele aus reanchor liefert Zehntelpunkte. Beim
// Leeren eines Zahlenfelds gibt Vue auch mit v-model.number '' zurück.
export const validMarkingScore = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100 && Number.isInteger(n * 10)
