// Entry program for the make.fun boost-x-daily-20261222-2000 bounty.
//
// The real entry is a set of posts on X (quotes of make.fun's newest posts).
// This repository hands in their addresses: POSTS.json at the repo root lists
// them, and this program delivers that file to the grader by writing it to
// the output directory as POSTS.json.
//
// Run locally:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for /bot and /output
// outside the grader's container.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
const parsed = JSON.parse(raw) as { posts: string[] };

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'POSTS.json'), JSON.stringify({ posts: parsed.posts }, null, 2) + '\n', 'utf8');
console.log(`boost entry: wrote ${parsed.posts.length} post address(es)`);
