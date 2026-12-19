// XLSX writer for simple, portable data exports. Cells use inline strings and
// ZIP's stored method, so no network request or third-party runtime is needed.
const encoder = new TextEncoder();
const xml = (value) =>
  String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
const column = (index) => {
  let value = index + 1;
  let result = "";
  while (value) {
    value--;
    result = String.fromCharCode(65 + (value % 26)) + result;
    value = Math.floor(value / 26);
  }
  return result;
};
const cell = (value, reference) =>
  typeof value === "number" && Number.isFinite(value)
    ? `<c r="${reference}"><v>${value}</v></c>`
    : `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
const worksheet = (rows) => {
  const count = Math.max(...rows.map((row) => row.length));
  const widths = Array.from({ length: count }, (_, index) =>
    Math.min(
      52,
      Math.max(12, ...rows.map((row) => String(row[index] ?? "").length + 2)),
    ),
  );
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join("")}</cols><sheetData>${rows
    .map(
      (row, index) =>
        `<row r="${index + 1}">${row.map((value, col) => cell(value, `${column(col)}${index + 1}`)).join("")}</row>`,
    )
    .join(
      "",
    )}</sheetData><autoFilter ref="A1:${column(count - 1)}${rows.length}"/></worksheet>`;
};

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit++)
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});
const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};
function zip(files) {
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const [name, content] of files) {
    const filename = encoder.encode(name);
    const bytes = encoder.encode(content);
    const checksum = crc32(bytes);
    const local = new Uint8Array(30 + filename.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0x0800, true);
    view.setUint32(14, checksum, true);
    view.setUint32(18, bytes.length, true);
    view.setUint32(22, bytes.length, true);
    view.setUint16(26, filename.length, true);
    local.set(filename, 30);
    parts.push(local, bytes);
    const central = new Uint8Array(46 + filename.length);
    const dir = new DataView(central.buffer);
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint32(16, checksum, true);
    dir.setUint32(20, bytes.length, true);
    dir.setUint32(24, bytes.length, true);
    dir.setUint16(28, filename.length, true);
    dir.setUint32(42, offset, true);
    central.set(filename, 46);
    directory.push(central);
    offset += local.length + bytes.length;
  }
  const directorySize = directory.reduce((sum, entry) => sum + entry.length, 0);
  const end = new Uint8Array(22);
  const tail = new DataView(end.buffer);
  tail.setUint32(0, 0x06054b50, true);
  tail.setUint16(8, files.length, true);
  tail.setUint16(10, files.length, true);
  tail.setUint32(12, directorySize, true);
  tail.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function createXlsx(state) {
  const en = state.settings?.lang === "en";
  const name = en
    ? ["Profile", "Books", "Courses", "Reading", "Study", "Meetings"]
    : ["Perfil", "Livros", "Cursos", "Leituras", "Estudos", "Reunioes"];
  const profile = state.settings?.profile || {};
  const sheets = [
    [
      name[0],
      [
        [en ? "Field" : "Campo", en ? "Value" : "Valor"],
        [en ? "Name" : "Nome", state.settings?.name || ""],
        [
          en ? "Daily page goal" : "Meta diaria de paginas",
          state.settings?.goal || 3,
        ],
        [en ? "Birth date" : "Data de nascimento", profile.birthDate || ""],
        [en ? "Phone" : "Telefone", profile.phone || ""],
        ["LinkedIn", profile.linkedin || ""],
        [en ? "Portfolio" : "Portfólio", profile.portfolio || ""],
        ["GitHub", profile.github || ""],
        ["Instagram", profile.instagram || ""],
        [
          en
            ? "Photo saved (see JSON backup)"
            : "Foto salva (veja o backup JSON)",
          profile.photo ? "Sim" : "Nao",
        ],
      ],
    ],
    [
      name[1],
      [
        en
          ? [
              "ID",
              "Title",
              "Author",
              "Format",
              "Total pages",
              "Current page",
              "Status",
              "Link",
              "Notes",
            ]
          : [
              "ID",
              "Titulo",
              "Autor",
              "Formato",
              "Total de paginas",
              "Pagina atual",
              "Situacao",
              "Link",
              "Observacoes",
            ],
        ...(state.books || []).map((item) => [
          item.id,
          item.title,
          item.author,
          item.format,
          Number(item.total) || 0,
          Number(item.current) || 0,
          item.status,
          item.link,
          item.notes,
        ]),
      ],
    ],
    [
      name[2],
      [
        en
          ? [
              "ID",
              "Title",
              "Provider",
              "Progress (%)",
              "Status",
              "Link",
              "Notes",
            ]
          : [
              "ID",
              "Titulo",
              "Instituicao",
              "Progresso (%)",
              "Situacao",
              "Link",
              "Observacoes",
            ],
        ...(state.courses || []).map((item) => [
          item.id,
          item.title,
          item.provider,
          Number(item.progress) || 0,
          item.status,
          item.link,
          item.notes,
        ]),
      ],
    ],
    [
      name[3],
      [
        en
          ? ["ID", "Book ID", "Date", "Pages", "Notes"]
          : ["ID", "ID do livro", "Data", "Paginas", "Observacoes"],
        ...(state.sessions || []).map((item) => [
          item.id,
          item.bookId,
          item.date,
          Number(item.pages) || 0,
          item.note,
        ]),
      ],
    ],
    [
      name[4],
      [
        en
          ? ["ID", "Course ID", "Date", "Minutes", "Notes"]
          : ["ID", "ID do curso", "Data", "Minutos", "Observacoes"],
        ...(state.studySessions || []).map((item) => [
          item.id,
          item.courseId,
          item.date,
          Number(item.minutes) || 0,
          item.note,
        ]),
      ],
    ],
    [
      name[5],
      [
        en
          ? [
              "ID",
              "Meeting",
              "Date",
              "Spoke",
              "Asked",
              "Highlighted",
              "Assertive",
              "Notes",
              "Next step",
            ]
          : [
              "ID",
              "Reuniao",
              "Data",
              "Falou",
              "Perguntou",
              "Destacou",
              "Assertivo",
              "Observacoes",
              "Proximo passo",
            ],
        ...(state.growthSessions || []).map((item) => [
          item.id,
          item.meeting,
          item.date,
          item.spoke ? "Sim" : "Nao",
          item.asked ? "Sim" : "Nao",
          item.highlighted ? "Sim" : "Nao",
          item.assertive ? "Sim" : "Nao",
          item.note,
          item.nextStep,
        ]),
      ],
    ],
  ];
  const files = [
    [
      "[Content_Types].xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
    ],
    [
      "_rels/.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map(([title], i) => `<sheet name="${xml(title)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}</Relationships>`,
    ],
    ...sheets.map(([, rows], i) => [
      `xl/worksheets/sheet${i + 1}.xml`,
      worksheet(rows),
    ]),
  ];
  return zip(files);
}
