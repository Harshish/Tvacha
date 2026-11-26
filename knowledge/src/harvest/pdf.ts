// Text of a PDF with positions, so column layouts can be read back in order. y grows downwards from the page top.

export type TextItem = { x: number; y: number; size: number; text: string };
export type PdfPage = { number: number; width: number; height: number; items: TextItem[] };

export async function readPdf(data: Uint8Array): Promise<PdfPage[]> {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await getDocument({ data, verbosity: 0, useSystemFonts: false }).promise;
  const pages: PdfPage[] = [];
  for (let number = 1; number <= doc.numPages; number++) {
    const page = await doc.getPage(number);
    const { width, height } = page.getViewport({ scale: 1 });
    const { items } = await page.getTextContent();
    pages.push({
      number, width, height,
      items: items.flatMap((item) => 'str' in item && item.str.trim()
        ? [{ x: item.transform[4], y: height - item.transform[5], size: item.height, text: item.str }] : []),
    });
  }
  await doc.destroy();
  return pages;
}

/** Items grouped into lines (within `tolerance` of the same y), each line's items joined left to right. */
export function lines(items: readonly TextItem[], tolerance = 3): { x: number; y: number; text: string }[] {
  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const out: { x: number; y: number; parts: TextItem[] }[] = [];
  for (const item of sorted) {
    const line = out.find((l) => Math.abs(l.y - item.y) <= tolerance);
    if (line) line.parts.push(item);
    else out.push({ x: item.x, y: item.y, parts: [item] });
  }
  return out.map(({ y, parts }) => {
    parts.sort((a, b) => a.x - b.x);
    return { x: parts[0].x, y, text: parts.map((p) => p.text.trim()).join(' ') };
  }).sort((a, b) => a.y - b.y);
}
