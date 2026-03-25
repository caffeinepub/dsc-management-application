import type { DscRecord } from "@/backend";

// ─── Minimal XLSX writer (no external deps) ───────────────────────────────────

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildXlsx(headers: string[], rows: string[][]): Blob {
  const sharedStrings: string[] = [];
  const ssMap = new Map<string, number>();

  function addString(s: string): number {
    if (ssMap.has(s)) return ssMap.get(s)!;
    const idx = sharedStrings.length;
    sharedStrings.push(s);
    ssMap.set(s, idx);
    return idx;
  }

  // Build sheet rows XML
  let sheetRowsXml = "";
  const allRows = [headers, ...rows];
  allRows.forEach((row, rIdx) => {
    const rowNum = rIdx + 1;
    let cellsXml = "";
    row.forEach((cell, cIdx) => {
      const colLetter = String.fromCharCode(65 + cIdx);
      const cellRef = `${colLetter}${rowNum}`;
      const sIdx = addString(cell);
      cellsXml += `<c r="${cellRef}" t="s"><v>${sIdx}</v></c>`;
    });
    sheetRowsXml += `<row r="${rowNum}">${cellsXml}</row>`;
  });

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${sheetRowsXml}</sheetData>
</worksheet>`;

  const ssXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sharedStrings.length}" uniqueCount="${sharedStrings.length}">
${sharedStrings.map((s) => `<si><t>${escapeXml(s)}</t></si>`).join("")}
</sst>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
          xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>
</workbook>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>
</Relationships>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>
</Types>`;

  const relsRoot = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  // ─── ZIP builder (stored, no compression) ──────────────────────────────────

  function str2ab(str: string): Uint8Array {
    return new TextEncoder().encode(str);
  }

  function crc32(data: Uint8Array): number {
    const table = (() => {
      const t = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let j = 0; j < 8; j++)
          c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[i] = c;
      }
      return t;
    })();
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++)
      crc = table[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function u16(v: number): Uint8Array {
    return new Uint8Array([v & 0xff, (v >> 8) & 0xff]);
  }
  function u32(v: number): Uint8Array {
    return new Uint8Array([
      v & 0xff,
      (v >> 8) & 0xff,
      (v >> 16) & 0xff,
      (v >> 24) & 0xff,
    ]);
  }

  function concat(...arrays: Uint8Array[]): Uint8Array {
    const total = arrays.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const a of arrays) {
      out.set(a, off);
      off += a.length;
    }
    return out;
  }

  const files: { name: string; data: Uint8Array }[] = [
    { name: "[Content_Types].xml", data: str2ab(contentTypes) },
    { name: "_rels/.rels", data: str2ab(relsRoot) },
    { name: "xl/workbook.xml", data: str2ab(workbookXml) },
    { name: "xl/_rels/workbook.xml.rels", data: str2ab(workbookRels) },
    { name: "xl/worksheets/sheet1.xml", data: str2ab(sheetXml) },
    { name: "xl/sharedStrings.xml", data: str2ab(ssXml) },
  ];

  const localParts: Uint8Array[] = [];
  const offsets: number[] = [];
  let offset = 0;

  for (const file of files) {
    offsets.push(offset);
    const nameBytes = str2ab(file.name);
    const crc = crc32(file.data);
    const local = concat(
      new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(file.data.length),
      u32(file.data.length),
      u16(nameBytes.length),
      u16(0),
      nameBytes,
      file.data,
    );
    localParts.push(local);
    offset += local.length;
  }

  const centralParts: Uint8Array[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const nameBytes = str2ab(file.name);
    const crc = crc32(file.data);
    centralParts.push(
      concat(
        new Uint8Array([0x50, 0x4b, 0x01, 0x02]),
        u16(20),
        u16(20),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(crc),
        u32(file.data.length),
        u32(file.data.length),
        u16(nameBytes.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offsets[i]),
        nameBytes,
      ),
    );
  }

  const centralData = concat(...centralParts);
  const eocd = concat(
    new Uint8Array([0x50, 0x4b, 0x05, 0x06]),
    u16(0),
    u16(0),
    u16(files.length),
    u16(files.length),
    u32(centralData.length),
    u32(offset),
    u16(0),
  );

  // Concatenate all parts into a single Uint8Array, then copy into a fresh
  // ArrayBuffer to guarantee the type is `ArrayBuffer` (not `SharedArrayBuffer`),
  // which is required by the Blob constructor's BlobPart type.
  const zipBytes = concat(...localParts, centralData, eocd);
  const plainBuffer = new ArrayBuffer(zipBytes.length);
  new Uint8Array(plainBuffer).set(zipBytes);

  return new Blob([plainBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Full DSC export (all columns) ───────────────────────────────────────────

export function downloadDscExcel(records: DscRecord[]) {
  const headers = [
    "Identifier",
    "PAN Number",
    "Aadhaar Number",
    "Email",
    "Phone",
    "Valid From",
    "Valid To",
  ];

  const rows = records.map((r) => [
    r.identifier,
    r.panNumber,
    r.aadhaarNumber,
    r.email,
    r.phone,
    new Date(Number(r.validFrom) / 1_000_000).toLocaleDateString("en-IN"),
    new Date(Number(r.validTo) / 1_000_000).toLocaleDateString("en-IN"),
  ]);

  const blob = buildXlsx(headers, rows);
  triggerDownload(
    blob,
    `DSC_Records_${new Date().toISOString().split("T")[0]}.xlsx`,
  );
}

// ─── Expiring DSC export ──────────────────────────────────────────────────────

export function exportExpiringDscsToExcel(records: DscRecord[]) {
  const headers = [
    "Client Name",
    "DSC Type",
    "Expiry Date",
    "Contact",
    "Email",
    "Status",
  ];

  const rows = records.map((r) => {
    const expiryDate = new Date(Number(r.validTo) / 1_000_000);
    const today = new Date();
    const daysLeft = Math.ceil(
      (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
    const status =
      daysLeft <= 0 ? "Expired" : daysLeft <= 7 ? "Critical" : "Expiring Soon";
    return [
      r.identifier,
      "DSC",
      expiryDate.toLocaleDateString("en-IN"),
      r.phone,
      r.email,
      status,
    ];
  });

  const blob = buildXlsx(headers, rows);
  triggerDownload(
    blob,
    `Expiring_DSC_${new Date().toISOString().split("T")[0]}.xlsx`,
  );
}

// ─── Dashboard summary export (Name, PAN Number, Reason, Date) ───────────────

export interface DscSummaryRow {
  name: string;
  panNumber: string;
  reason: string;
  date: string;
}

export function exportDscSummaryToExcel(
  rows: DscSummaryRow[],
  filename: string,
) {
  const headers = ["Name", "PAN Number", "Reason", "Date"];
  const data = rows.map((r) => [r.name, r.panNumber, r.reason, r.date]);
  const blob = buildXlsx(headers, data);
  triggerDownload(blob, filename);
}
