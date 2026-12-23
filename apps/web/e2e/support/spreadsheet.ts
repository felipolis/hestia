import { strToU8, zipSync } from 'fflate';

type Cells = Record<string, string | number | boolean>;

const escapeXml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

function sheet(cells: Cells): string {
  const rows = new Map<number, string>();
  for (const [address, value] of Object.entries(cells)) {
    const row = Number(address.slice(1));
    const cell =
      typeof value === 'string'
        ? `<c r="${address}" t="inlineStr"><is><t>${escapeXml(value)}</t></is></c>`
        : `<c r="${address}"${typeof value === 'boolean' ? ' t="b"' : ''}><v>${Number(value)}</v></c>`;
    rows.set(row, (rows.get(row) ?? '') + cell);
  }
  const data = [...rows]
    .sort(([a], [b]) => a - b)
    .map(([row, xml]) => `<row r="${row}">${xml}</row>`);
  return `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${data.join('')}</sheetData></worksheet>`;
}

/** The smallest .xlsx a spreadsheet program would still open. */
export function spreadsheet(tabs: Record<string, Cells>): Buffer {
  const names = Object.keys(tabs);
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const packages = 'http://schemas.openxmlformats.org/package/2006';
  const files: Record<string, string> = {
    '[Content_Types].xml': `<?xml version="1.0"?><Types xmlns="${packages}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${names.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `<?xml version="1.0"?><Relationships xmlns="${packages}/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${office}"><sheets>${names.map((name, index) => `<sheet name="${escapeXml(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0"?><Relationships xmlns="${packages}/relationships">${names.map((_, index) => `<Relationship Id="rId${index + 1}" Type="${office}/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')}</Relationships>`,
  };
  for (const [index, name] of names.entries()) {
    files[`xl/worksheets/sheet${index + 1}.xml`] = sheet(tabs[name] ?? {});
  }
  const bytes = Object.fromEntries(
    Object.entries(files).map(([path, xml]) => [path, strToU8(xml)]),
  );
  return Buffer.from(zipSync(bytes));
}
