import { writeFile, rename } from 'node:fs/promises';
import { generateTable } from './lumi-api.ts';

if (!process.env.HACKCLUB_AI_KEY) throw new Error('Set HACKCLUB_AI_KEY in the local shell first.');
const table = await generateTable(process.env.HACKCLUB_AI_KEY);
const file = new URL('../src/features/lumi/techniques.json', import.meta.url);
const temp = new URL(file.href + '.tmp');
await writeFile(temp, JSON.stringify(table, null, 2) + '\n');
await rename(temp, file);
