/** Orchard rows may be `{}` in an otherwise valid export with no orchards. */
export function orchardMapFields(input: unknown): Record<string, unknown>[] {
  if (!Array.isArray(input)) return [];
  return input.flatMap((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return [];
    const row = value as Record<string, unknown>;
    const outlines = Array.isArray(row.outlines) && row.outlines.length > 0
      ? row.outlines : row.outline ? [row.outline] : [];
    return outlines.flatMap((outline: unknown, index: number) => Array.isArray(outline) && outline.length >= 3 ? [{
      id: `orchard-${row.id}-${index}`,
      _orchard: true,
      _orchardRows: row.rows,
      fruitType: row.fruitType,
      fruitMapColor: row.fruitMapColor,
      ownerFarmId: row.farmId,
      outline,
    }] : []);
  });
}
