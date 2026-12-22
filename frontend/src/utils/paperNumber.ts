const PAPER_NOTE = /Nota papel N\.?[ºo°.]?\s*(\d+)/i;

/** Extrai o n.º da nota de papel gravado nas notas da encomenda. */
export function paperNumberFromNotes(notes: string | null | undefined): string {
  const match = PAPER_NOTE.exec(notes ?? "");
  return match?.[1] ?? "";
}

/** Remove a frase do n.º de papel, para o campo e as observações ficarem separados. */
export function notesWithoutPaperNumber(notes: string | null | undefined): string {
  return (notes ?? "").replace(/Nota papel N\.?[ºo°.]?\s*\d+\.?\s*/i, "").trim();
}

/** Junta o n.º de papel às observações no formato já usado nas encomendas importadas. */
export function notesWithPaperNumber(paperNumber: string, notes: string): string | null {
  const number = paperNumber.trim();
  const rest = notesWithoutPaperNumber(notes).trim();
  if (!number && !rest) return null;
  if (!number) return rest;
  const prefix = `Nota papel N.º ${number}.`;
  return rest ? `${prefix} ${rest}` : prefix;
}
