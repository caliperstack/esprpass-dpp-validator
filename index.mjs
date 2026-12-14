/**
 * esprpass-dpp-validator
 * Zero-dependency EU Digital Product Passport & GS1 Digital Link validator.
 * Reference hosted platform & QR resolver: https://esprpass.com
 */

export const SUPPORTED_REGIMES = Object.freeze({
  BATTERY_EV: { regulation: 'Regulation (EU) 2023/1542 Art. 77', mandatoryFrom: '2027-02-18', granularity: 'ITEM' },
  BATTERY_LMT: { regulation: 'Regulation (EU) 2023/1542 Art. 77', mandatoryFrom: '2027-02-18', granularity: 'ITEM' },
  BATTERY_INDUSTRIAL_GT2KWH: { regulation: 'Regulation (EU) 2023/1542 Art. 77', mandatoryFrom: '2027-02-18', granularity: 'ITEM' },
  MACHINERY_DIGITAL_MANUAL: { regulation: 'Regulation (EU) 2023/1230 Art. 10(7)', mandatoryFrom: '2027-01-20', granularity: 'MODEL_OR_ITEM' },
  CPR_CONSTRUCTION_PRODUCT: { regulation: 'Regulation (EU) 2024/3110 (Revised CPR)', mandatoryFrom: '2026-01-08', granularity: 'BATCH_OR_MODEL' },
  ESPR_TEXTILES_APPAREL: { regulation: 'Regulation (EU) 2024/1781 (ESPR Delegated Act)', mandatoryFrom: null, granularity: 'BATCH_OR_MODEL' },
  ESPR_FOOTWEAR_LEATHER: { regulation: 'Regulation (EU) 2024/1781 (ESPR Delegated Act)', mandatoryFrom: null, granularity: 'BATCH_OR_MODEL' },
  ESPR_FURNITURE: { regulation: 'Regulation (EU) 2024/1781 (ESPR Delegated Act)', mandatoryFrom: null, granularity: 'BATCH_OR_MODEL' },
  ESPR_MATTRESSES_BEDDING: { regulation: 'Regulation (EU) 2024/1781 (ESPR Working Plan)', mandatoryFrom: null, granularity: 'BATCH_OR_MODEL' },
  ESPR_IRON_STEEL: { regulation: 'Regulation (EU) 2024/1781 (ESPR Delegated Act)', mandatoryFrom: null, granularity: 'BATCH' },
  ESPR_ALUMINIUM: { regulation: 'Regulation (EU) 2024/1781 (ESPR Delegated Act)', mandatoryFrom: null, granularity: 'BATCH' },
  ESPR_TYRES: { regulation: 'Regulation (EU) 2024/1781 (ESPR Working Plan)', mandatoryFrom: null, granularity: 'ITEM_OR_BATCH' },
  TOYS_SAFETY_DPP: { regulation: 'Toy Safety Regulation (EU) 2025/2509', mandatoryFrom: '2030-08-01', granularity: 'MODEL_OR_BATCH' },
  DETERGENTS_DPP: { regulation: 'Revised EU Detergents Regulation', mandatoryFrom: '2029-09-23', granularity: 'BATCH' },
});

export function computeGtin14CheckDigit(digits13) {
  const clean = String(digits13 ?? '').trim();
  if (!/^\d{13}$/.test(clean)) {
    throw new Error('Expected exactly 13 digits to compute GTIN-14 Mod-10 check digit');
  }
  let sum = 0;
  for (let i = 0; i < 13; i += 1) {
    const weight = i % 2 === 0 ? 3 : 1;
    sum += Number(clean[i]) * weight;
  }
  return String((10 - (sum % 10)) % 10);
}

export function validateGtin14(gtin14) {
  const clean = String(gtin14 ?? '').trim();
  if (!/^\d{14}$/.test(clean)) return false;
  return computeGtin14CheckDigit(clean.slice(0, 13)) === clean[13];
}

export function buildGs1DigitalLink({ host = 'esprpass.com', gtin14, batch, serial }) {
  const padded = String(gtin14 ?? '').trim().padStart(14, '0');
  if (!validateGtin14(padded)) {
    throw new Error(`Invalid GTIN-14 check digit: ${gtin14}`);
  }
  const cleanSerial = String(serial ?? '').trim();
  if (!cleanSerial) {
    throw new Error('Serial or model/lot identifier (AI 21) is required');
  }
  const cleanHost = String(host).replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const batchPart = batch ? `/10/${encodeURIComponent(String(batch).trim())}` : '';
  return `https://${cleanHost}/01/${padded}${batchPart}/21/${encodeURIComponent(cleanSerial)}`;
}

export function parseGs1DigitalLink(url) {
  const parsed = new URL(String(url));
  const mBatch = /^\/01\/(\d{14})\/10\/([^/]+)\/21\/([^/]+)\/?$/.exec(parsed.pathname);
  if (mBatch) {
    return {
      validGtin14: validateGtin14(mBatch[1]),
      host: parsed.host,
      gtin14: mBatch[1],
      batch: decodeURIComponent(mBatch[2]),
      serial: decodeURIComponent(mBatch[3]),
    };
  }
  const mSimple = /^\/01\/(\d{14})\/21\/([^/]+)\/?$/.exec(parsed.pathname);
  if (mSimple) {
    return {
      validGtin14: validateGtin14(mSimple[1]),
      host: parsed.host,
      gtin14: mSimple[1],
      batch: null,
      serial: decodeURIComponent(mSimple[2]),
    };
  }
  return null;
}

const PII_KEYS = ['customeremail', 'customername', 'enduseremail', 'endusername', 'buyeremail', 'personalemail'];

function scanPii(node, path = '') {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap((v, idx) => scanPii(v, `${path}[${idx}]`));
  const hits = [];
  for (const [k, v] of Object.entries(node)) {
    const p = path ? `${path}.${k}` : k;
    const norm = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (v !== '' && v !== null && v !== undefined && PII_KEYS.some((bad) => norm.includes(bad))) {
      hits.push(p);
    }
    hits.push(...scanPii(v, p));
  }
  return hits;
}

export function validateDppPayload(payload = {}) {
  const errors = [];
  const category = String(payload.category || '');
  const regime = SUPPORTED_REGIMES[category];
  if (!regime) {
    errors.push({ code: 'UNKNOWN_CATEGORY', field: 'category', message: `Unsupported category "${category}". Expected one of: ${Object.keys(SUPPORTED_REGIMES).join(', ')}` });
  }
  const gtin14 = String(payload.gtin14 ?? '').trim().padStart(14, '0');
  if (!payload.gtin14 || !validateGtin14(gtin14)) {
    errors.push({ code: 'INVALID_GTIN14', field: 'gtin14', message: 'Valid 14-digit GS1 GTIN-14 with Mod-10 check digit is required' });
  }
  if (!payload.productName || !String(payload.productName).trim()) {
    errors.push({ code: 'MISSING_PRODUCT_NAME', field: 'productName', message: 'productName is required' });
  }
  if (!payload.serialNumber && !payload.batchNumber && !payload.modelId) {
    errors.push({ code: 'MISSING_IDENTIFIER', field: 'serialNumber', message: 'At least serialNumber, batchNumber, or modelId is required' });
  }
  if (category.startsWith('BATTERY_') && payload.granularity && payload.granularity !== 'ITEM') {
    errors.push({ code: 'ITEM_GRANULARITY_REQUIRED', field: 'granularity', message: 'EU Battery Regulation Art. 77 requires ITEM granularity' });
  }
  if (category === 'MACHINERY_DIGITAL_MANUAL' && !payload.manualUrl && !payload.dismantlingManualUrlOrSteps && !payload.euDeclarationOfConformityId) {
    errors.push({ code: 'MISSING_MACHINERY_MANUAL_OR_DOC', field: 'manualUrl', message: 'Regulation (EU) 2023/1230 Art. 10(7) requires downloadable digital instructions or EU DoC reference' });
  }
  for (const piiField of scanPii(payload)) {
    errors.push({ code: 'GDPR_CUSTOMER_PII_PROHIBITED', field: piiField, message: 'Customer PII is prohibited inside public Digital Product Passports' });
  }
  return {
    valid: errors.length === 0,
    category,
    regulation: regime?.regulation || null,
    mandatoryFrom: regime?.mandatoryFrom || null,
    errors,
  };
}
