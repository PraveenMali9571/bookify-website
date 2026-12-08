export const PDF_TEMPLATE_VERSION = 1;

export const BOOKIFY_PDF_THEME = {
  colors: {
    maroon: '#800020',
    maroonDark: '#5A0017',
    brown: '#351B1B',
    brownSecondary: '#5A3D3D',
    gold: '#D6A84B',
    cream: '#FFF5E6',
    creamLight: '#FFFBF2',
    surface: '#FFFFFF',
    border: '#E6D2B8',
    textDark: '#1A0D0D',
  },
  page: {
    widthPt: 595.28, // 210mm A4 portrait
    heightPt: 841.89, // 297mm A4 portrait
    marginPt: 22.68, // 8mm printer-safe margin
    bulkGapPt: 11.34, // 4mm cutting gap
  },
} as const;
