// Mock vs contract: compares src/mocks/products.json with ProductDto from /v3/api-docs (an extension beyond the course).
// Usage: node notes/checkMocks.mjs <products.json> [api-docs.json or URL]   (default URL: https://aitesters.byst.re/v3/api-docs)
import { readFile } from 'node:fs/promises';
const [productsPath, source = 'https://aitesters.byst.re/v3/api-docs'] = process.argv.slice(2);
const spec = source.startsWith('http') ? await (await fetch(source)).json() : JSON.parse(await readFile(source, 'utf8'));
const report = (i, key, problem) => { report.count = (report.count || 0) + 1; console.log(`[${i}] ${key}: ${problem}`); };
const fits = (value, def) => [def.type].flat().some((t) => t === (Number.isInteger(value) ? 'integer' : typeof value) || (t === 'number' && typeof value === 'number') || (t === 'null' && value === null));

const schema = spec.components.schemas.ProductDto.properties;
const products = JSON.parse(
  await readFile(productsPath, 'utf8'));
for (const [i, product] of products.entries()) {
  for (const key of Object.keys(product))
    if (!schema[key]) report(i, key, 'pole spoza kontraktu');
  for (const key of Object.keys(schema))
    if (!(key in product)) report(i, key, 'brak pola');
    else if (!fits(product[key], schema[key])) report(i, key, 'zły typ');
}
console.log(report.count ? `razem ${report.count} rozbieżności` : `OK: ${products.length} produktów zgodnych z ProductDto`);
