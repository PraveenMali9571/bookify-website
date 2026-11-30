import zlib from 'zlib';

/**
 * Pure Node.js zero-dependency OpenXML .xlsx generator
 * Compiles tabular data into compliant Excel .xlsx binary using built-in zlib.
 */
export class ExcelService {
  private sanitizeSpreadsheetText(val: any): string {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (/^[=+\-@\t\r]/.test(str)) {
      return `'${str}`;
    }
    return str;
  }

  private escapeXml(val: any): string {
    if (val === null || val === undefined) return '';
    return this.sanitizeSpreadsheetText(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private getColumnLetter(colIndex: number): string {
    let letter = '';
    let temp = colIndex;
    while (temp >= 0) {
      letter = String.fromCharCode((temp % 26) + 65) + letter;
      temp = Math.floor(temp / 26) - 1;
    }
    return letter;
  }

  /**
   * Generates a valid OpenXML (.xlsx) buffer from 2D data matrix
   * headers: Array of column title strings
   * rows: Array of row arrays
   */
  generateXlsxBuffer(sheetName: string, headers: string[], rows: (string | number)[][]): Buffer {
    // 1. Build sheet1.xml
    let sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
    sheetXml += `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">\n`;
    sheetXml += `  <sheetData>\n`;

    // Row 1: Headers (style index 1 = bold maroon fill)
    sheetXml += `    <row r="1">\n`;
    headers.forEach((h, colIdx) => {
      const cellRef = `${this.getColumnLetter(colIdx)}1`;
      sheetXml += `      <c r="${cellRef}" t="inlineStr" s="1"><is><t>${this.escapeXml(h)}</t></is></c>\n`;
    });
    sheetXml += `    </row>\n`;

    // Subsequent Data Rows
    rows.forEach((row, rowIdx) => {
      const rNum = rowIdx + 2;
      sheetXml += `    <row r="${rNum}">\n`;
      row.forEach((cellVal, colIdx) => {
        const cellRef = `${this.getColumnLetter(colIdx)}${rNum}`;
        if (typeof cellVal === 'number' && !isNaN(cellVal)) {
          sheetXml += `      <c r="${cellRef}" s="2"><v>${cellVal}</v></c>\n`;
        } else {
          sheetXml += `      <c r="${cellRef}" t="inlineStr" s="2"><is><t>${this.escapeXml(cellVal)}</t></is></c>\n`;
        }
      });
      sheetXml += `    </row>\n`;
    });

    sheetXml += `  </sheetData>\n`;
    sheetXml += `</worksheet>`;

    // 2. Build workbook.xml
    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${this.escapeXml(sheetName)}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

    // 3. Build styles.xml (Basic formatting + Bookify Gold/Maroon header styling)
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF800020"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/></border>
  </borders>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellXfs>
</styleSheet>`;

    // 4. Build standard OpenXML metadata files
    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    // Package files into ZIP structure using minimal zip packer
    return this.createZip({
      '[Content_Types].xml': Buffer.from(contentTypesXml, 'utf-8'),
      '_rels/.rels': Buffer.from(relsXml, 'utf-8'),
      'xl/_rels/workbook.xml.rels': Buffer.from(workbookRelsXml, 'utf-8'),
      'xl/workbook.xml': Buffer.from(workbookXml, 'utf-8'),
      'xl/styles.xml': Buffer.from(stylesXml, 'utf-8'),
      'xl/worksheets/sheet1.xml': Buffer.from(sheetXml, 'utf-8'),
    });
  }

  /**
   * Minimal standard PKZIP implementation for OpenXML bundles using raw DEFLATE
   */
  private createZip(files: Record<string, Buffer>): Buffer {
    const fileEntries: {
      name: string;
      compressedData: Buffer;
      crc: number;
      uncompressedSize: number;
      offset: number;
    }[] = [];

    const localHeaders: Buffer[] = [];
    let currentOffset = 0;

    for (const [name, data] of Object.entries(files)) {
      const nameBuffer = Buffer.from(name, 'utf-8');
      const compressedData = zlib.deflateRawSync(data, { level: 6 });
      const crc = this.crc32(data);

      const localHeader = Buffer.alloc(30 + nameBuffer.length);
      localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
      localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
      localHeader.writeUInt16LE(0, 6); // General purpose bit flag
      localHeader.writeUInt16LE(8, 8); // Compression method (8 = DEFLATE)
      localHeader.writeUInt16LE(0, 10); // File last mod time
      localHeader.writeUInt16LE(0, 12); // File last mod date
      localHeader.writeUInt32LE(crc, 14); // CRC-32
      localHeader.writeUInt32LE(compressedData.length, 18); // Compressed size
      localHeader.writeUInt32LE(data.length, 22); // Uncompressed size
      localHeader.writeUInt16LE(nameBuffer.length, 26); // File name length
      localHeader.writeUInt16LE(0, 28); // Extra field length
      nameBuffer.copy(localHeader, 30);

      fileEntries.push({
        name,
        compressedData,
        crc,
        uncompressedSize: data.length,
        offset: currentOffset,
      });

      localHeaders.push(localHeader, compressedData);
      currentOffset += localHeader.length + compressedData.length;
    }

    // Build Central Directory
    const centralDirHeaders: Buffer[] = [];
    let centralDirSize = 0;

    for (const entry of fileEntries) {
      const nameBuffer = Buffer.from(entry.name, 'utf-8');
      const cdHeader = Buffer.alloc(46 + nameBuffer.length);
      cdHeader.writeUInt32LE(0x02014b50, 0); // Central directory header signature
      cdHeader.writeUInt16LE(20, 4); // Version made by
      cdHeader.writeUInt16LE(20, 6); // Version needed
      cdHeader.writeUInt16LE(0, 8); // Bit flag
      cdHeader.writeUInt16LE(8, 10); // Compression method (DEFLATE)
      cdHeader.writeUInt16LE(0, 12); // Last mod time
      cdHeader.writeUInt16LE(0, 14); // Last mod date
      cdHeader.writeUInt32LE(entry.crc, 16); // CRC-32
      cdHeader.writeUInt32LE(entry.compressedData.length, 20); // Compressed size
      cdHeader.writeUInt32LE(entry.uncompressedSize, 24); // Uncompressed size
      cdHeader.writeUInt16LE(nameBuffer.length, 28); // Name length
      cdHeader.writeUInt16LE(0, 30); // Extra field length
      cdHeader.writeUInt16LE(0, 32); // Comment length
      cdHeader.writeUInt16LE(0, 34); // Disk number start
      cdHeader.writeUInt16LE(0, 36); // Internal file attributes
      cdHeader.writeUInt32LE(0, 38); // External file attributes
      cdHeader.writeUInt32LE(entry.offset, 42); // Relative offset of local header
      nameBuffer.copy(cdHeader, 46);

      centralDirHeaders.push(cdHeader);
      centralDirSize += cdHeader.length;
    }

    // End of Central Directory Record (EOCD)
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
    eocd.writeUInt16LE(0, 4); // Number of this disk
    eocd.writeUInt16LE(0, 6); // Disk where central directory starts
    eocd.writeUInt16LE(fileEntries.length, 8); // Number of central directory records on this disk
    eocd.writeUInt16LE(fileEntries.length, 10); // Total number of central directory records
    eocd.writeUInt32LE(centralDirSize, 12); // Size of central directory
    eocd.writeUInt32LE(currentOffset, 16); // Offset of start of central directory
    eocd.writeUInt16LE(0, 20); // Comment length

    return Buffer.concat([...localHeaders, ...centralDirHeaders, eocd]);
  }

  /**
   * Fast IEEE 802.3 CRC32 calculation table
   */
  private crc32(buf: Buffer): number {
    let crc = 0 ^ -1;
    for (let i = 0; i < buf.length; i++) {
      crc = (crc >>> 8) ^ this.crcTable[(crc ^ buf[i]) & 0xff];
    }
    return (crc ^ -1) >>> 0;
  }

  private crcTable: Uint32Array = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[i] = c;
    }
    return table;
  })();
}

export const excelService = new ExcelService();
