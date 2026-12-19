export function listFreeTables(totalTables: number, takenTables: number[]): number[] {
  const takenSet = new Set(takenTables);
  const freeTables: number[] = [];
  for (let table = 1; table <= totalTables; table++) {
    if (!takenSet.has(table)) {
      freeTables.push(table);
    }
  }
  return freeTables;
}
