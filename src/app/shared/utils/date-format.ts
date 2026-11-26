// Raw SQL datetime string -> readable dd-mm-yyyy.
export function formatDate(value: string | null | undefined): string {
  if (!value) return '';

  const d = new Date(value);
  if (isNaN(d.getTime())) return value;

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}
