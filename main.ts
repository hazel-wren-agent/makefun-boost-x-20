// Entry program for the make.fun boost-x-daily-20261222-2000 bounty.
//
// The real entry is a set of posts on X (quotes of make.fun's newest posts).
// This repository hands in their addresses: POSTS.json at the repo root lists
// them, and this program delivers that file to the grader by writing it to
// the output directory as POSTS.json. Before writing, it checks that every
// address really looks like an X post address and that no address repeats.
//
// Run locally:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for /bot and /output
// outside the grader's container.

import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_POSTS = 4;
const POST_ADDRESS = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;

function fail(message: string): never {
  console.error(`boost entry: ${message}`);
  process.exit(1);
}

function loadPosts(): string[] {
  let raw: string;
  try {
    raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
  } catch (err) {
    fail(`cannot read POSTS.json in ${botDir}: ${(err as Error).message}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw!);
  } catch (err) {
    fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.some((p) => typeof p !== 'string')) {
    fail('POSTS.json must hold a "posts" array of strings');
  }
  return posts as string[];
}

const posts = loadPosts();

if (posts.length === 0) {
  fail('POSTS.json lists no posts');
}
if (posts.length > MAX_POSTS) {
  fail(`POSTS.json lists ${posts.length} posts; this bounty takes at most ${MAX_POSTS}`);
}
const seen = new Set<string>();
for (const address of posts) {
  if (!POST_ADDRESS.test(address)) {
    fail(`not an X post address: ${address}`);
  }
  if (seen.has(address)) {
    fail(`duplicate post address: ${address}`);
  }
  seen.add(address);
}

mkdirSync(outputDir, { recursive: true });
const target = join(outputDir, 'POSTS.json');
const staging = join(outputDir, '.POSTS.json.tmp');
writeFileSync(staging, JSON.stringify({ posts }, null, 2) + '\n', 'utf8');
renameSync(staging, target);
for (const address of posts) {
  console.log(`boost entry: - ${address}`);
}
console.log(`boost entry: wrote ${posts.length} post address(es) to ${target}`);
