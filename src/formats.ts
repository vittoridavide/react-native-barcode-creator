export const BarcodeFormat = {
  AZTEC: 'AZTEC',
  CODE128: 'CODE_128',
  PDF417: 'PDF_417',
  QR: 'QR_CODE',
  EAN13: 'EAN_13',
  UPCA: 'UPC_A',
} as const;

export type BarcodeFormatValue =
  (typeof BarcodeFormat)[keyof typeof BarcodeFormat];
