import { readFile, writeFile } from 'node:fs/promises';

const source = new URL('../packages/react/src/tokens.json', import.meta.url);
const destination = new URL('../packages/react/src/tokens.css', import.meta.url);
const tokens = JSON.parse(await readFile(source, 'utf8'));
const declarations = [];
for (const [key, value] of Object.entries(tokens.spacing)) {
  if (!Number.isFinite(value) || value % 4 !== 0) throw new Error(`Spacing token ${key} must be a multiple of 4px`);
  declarations.push(`  --ib-space-${key}: ${value}px;`);
}
// One half-step, reserved for hairline insets and strokes. Layout spacing stays on the 4px grid.
if (tokens.hairline !== 2) throw new Error('Hairline token must be 2px');
declarations.push(`  --ib-space-half: ${tokens.hairline}px;`);
for (const [key, value] of Object.entries(tokens.radius)) declarations.push(`  --ib-radius-${key}: ${value}px;`);
for (const [key, value] of Object.entries(tokens.size)) declarations.push(`  --ib-size-${key}: ${value}px;`);
for (const [key, value] of Object.entries(tokens.shadow)) declarations.push(`  --ib-shadow-${key}: 0 ${value.y}px ${value.blur}px rgb(0 0 0 / ${value.opacity});`);
declarations.push(`  --ib-ease-out: ${tokens.motion.easeOut};`);
declarations.push(`  --ib-ease-in-out: ${tokens.motion.easeInOut};`);
await writeFile(destination, `/* Generated from tokens.json by npm run tokens. */\n:root, :host {\n${declarations.join('\n')}\n}\n`);
