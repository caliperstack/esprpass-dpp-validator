# esprpass-dpp-validator

[![CI](https://github.com/caliperstack/esprpass-dpp-validator/actions/workflows/ci.yml/badge.svg)](https://github.com/caliperstack/esprpass-dpp-validator/actions/workflows/ci.yml)

Zero-dependency **GS1 Digital Link URI**, **GTIN-14 Mod-10 checksum**, and **EU Digital Product Passport (DPP)** payload validator for Node.js (`>= 18`) and CI/CD pipelines.

Built by **[ESPRPass](https://esprpass.com/en/)** — Self-Serve EU Digital Product Passports & Machinery Digital Instructions QR Hosting across 25 European languages (`€0` Sandbox · `€39` Starter SME).

## Supported EU Regulatory Frameworks

- **EU Machinery Regulation `(EU) 2023/1230` Art. 10(7)** — Digital Instructions & EU DoC QR (`Mandatory 20 January 2027`)
- **EU Battery Regulation `(EU) 2023/1542` Art. 77** — EV, LMT (e-bike/e-scooter) & Industrial `>2 kWh` Passports (`Mandatory 18 February 2027`)
- **Construction Products Regulation `(EU) 2024/3110` (Revised CPR)** — Digital Declaration of Performance & Conformity (`DoPC`)
- **ESPR `(EU) 2024/1781`** — Textiles & Apparel, Footwear & Leather, Furniture, Mattresses, Iron/Steel, Aluminium, Tyres & Electronics
- **EU Toy Safety Regulation `(EU) 2025/2509`** & **Revised EU Detergents Regulation**

## Quick CLI Usage

```bash
npx esprpass-dpp-validator --gtin 05601234567892

npx esprpass-dpp-validator --build \
  --host esprpass.com \
  --gtin 05601234567892 \
  --batch LOT-2027 \
  --serial SN-0001

npx esprpass-dpp-validator --file ./my-passport.json
```

## Programmatic Usage (ESM)

```js
import { validateGtin14, buildGs1DigitalLink, validateDppPayload } from 'esprpass-dpp-validator';

console.log(validateGtin14('05601234567892')); // true

const uri = buildGs1DigitalLink({
  host: 'esprpass.com',
  gtin14: '05601234567892',
  serial: 'CMP-2027-01',
});

const check = validateDppPayload({
  category: 'MACHINERY_DIGITAL_MANUAL',
  productName: 'CNC Spindle Unit 11 kW',
  gtin14: '05601234567892',
  serialNumber: 'CMP-2027-01',
  euDeclarationOfConformityId: 'EU-DOC-2027-88',
});
```

## Live Online Tools & Hosted GS1 Resolver

- [Free 4-Step EU DPP Readiness Checker (Zero Login)](https://esprpass.com/en/#readiness-checker)
- [Interactive EU Digital Product Passport & QR Demo](https://esprpass.com/en/demo/)
- [GS1 Digital Link QR & ISO/IEC 18004 Label Guide](https://esprpass.com/en/gs1-digital-link-qr/)

## License

MIT

> **Disclaimer:** Technical payload, checksum, and GS1 URI format validation only; not a substitute for accredited EU conformity assessment.
