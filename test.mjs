import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGs1DigitalLink,
  computeGtin14CheckDigit,
  parseGs1DigitalLink,
  validateDppPayload,
  validateGtin14,
} from './index.mjs';

test('GTIN-14 Mod-10 checksum & GS1 Digital Link builder/parser', () => {
  const check = computeGtin14CheckDigit('0560123456789');
  assert.equal(check, '2');
  assert.equal(validateGtin14('05601234567892'), true);
  assert.equal(validateGtin14('05601234567899'), false);

  const link = buildGs1DigitalLink({
    host: 'esprpass.com',
    gtin14: '05601234567892',
    batch: 'LOT-2027-01',
    serial: 'MCH-9001',
  });
  assert.equal(link, 'https://esprpass.com/01/05601234567892/10/LOT-2027-01/21/MCH-9001');
  const parsed = parseGs1DigitalLink(link);
  assert.equal(parsed.validGtin14, true);
  assert.equal(parsed.batch, 'LOT-2027-01');
  assert.equal(parsed.serial, 'MCH-9001');
});

test('Multi-niche EU DPP payload validator blocks PII and validates Machinery 2023/1230 & ESPR', () => {
  const okMachinery = validateDppPayload({
    category: 'MACHINERY_DIGITAL_MANUAL',
    productName: 'Industrial Screw Compressor 15kW',
    gtin14: '05601234567892',
    serialNumber: 'CMP-2027-001',
    euDeclarationOfConformityId: 'EU-DOC-2027-1230-01',
  });
  assert.equal(okMachinery.valid, true);
  assert.equal(okMachinery.mandatoryFrom, '2027-01-20');

  const badPii = validateDppPayload({
    category: 'ESPR_FOOTWEAR_LEATHER',
    productName: 'Porto Goodyear Welted Boot',
    gtin14: '05601234567892',
    batchNumber: 'FW-26',
    customerEmail: 'buyer@example.com',
  });
  assert.equal(badPii.valid, false);
  assert.ok(badPii.errors.some((e) => e.code === 'GDPR_CUSTOMER_PII_PROHIBITED'));
});
