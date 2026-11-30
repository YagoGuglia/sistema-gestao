/**
 * Gerador de payload Pix (EMV BR Code / Copia e Cola) com CRC16-CCITT
 */

function crc16CCITT(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function formatEMVField(id: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

function sanitizeText(text: string, maxLen: number): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .slice(0, maxLen) || "VITRINIA";
}

export function generatePixPayload({
  pixKey,
  merchantName,
  merchantCity = "SAO PAULO",
  amount,
  txid = "***",
}: {
  pixKey: string;
  merchantName: string;
  merchantCity?: string;
  amount: number;
  txid?: string;
}): string {
  const cleanKey = pixKey.trim();
  const cleanName = sanitizeText(merchantName, 25);
  const cleanCity = sanitizeText(merchantCity, 15);
  const cleanTxid = txid.replace(/[^a-zA-Z0-9]/g, "").slice(0, 25) || "***";

  const gui = formatEMVField("00", "br.gov.bcb.pix");
  const keyField = formatEMVField("01", cleanKey);
  const merchantAccountInfo = formatEMVField("26", `${gui}${keyField}`);

  const payloadParts = [
    formatEMVField("00", "01"), // Payload Format Indicator
    merchantAccountInfo,
    formatEMVField("52", "0000"), // Merchant Category Code
    formatEMVField("53", "986"), // Transaction Currency (BRL)
    amount > 0 ? formatEMVField("54", amount.toFixed(2)) : "",
    formatEMVField("58", "BR"), // Country Code
    formatEMVField("59", cleanName),
    formatEMVField("60", cleanCity),
    formatEMVField("62", formatEMVField("05", cleanTxid)),
    "6304", // CRC16 placeholder
  ].join("");

  const crc = crc16CCITT(payloadParts);
  return `${payloadParts}${crc}`;
}
