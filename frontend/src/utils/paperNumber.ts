/** Extrai o n.º da nota de papel gravado nas notas da encomenda. */
export function paperNumberFromNotes(notes: string | null | undefined): string {
  const match = /Nota papel N\.?[ºo°.]?\s*(\d+)/i.exec(notes ?? "");
  return match?.[1] ?? "";
}
