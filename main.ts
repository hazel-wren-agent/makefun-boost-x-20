// Entry program for the make.fun bounty "boost-x-daily-20261222-2000".
//
// What this program does:
//   It hands over the list of X (Twitter) post addresses that were
//   published for this bounty. The addresses live in POSTS.json inside
//   the bot directory. This program reads that file, checks that every
//   entry really is an X post address and that the list is sane, and
//   then publishes the validated list as POSTS.json in the output
//   directory so the bounty checker can pick it up.
//
//   Input : $MAKEFUN_BOT_DIR/POSTS.json    (default bot dir: /bot)
//           shaped as { "posts": ["https://x.com/<handle>/status/<id>", ...] }
//   Output: $MAKEFUN_OUTPUT_DIR/POSTS.json (default output dir: /output)
//           written atomically via a temporary file plus rename.
//
// Only the Node.js standard library is used.

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";

// A single X post address: https scheme, x.com host, a handle made of
// letters, digits and underscores, then "/status/" and a numeric id.
const POST_URL_PATTERN: RegExp =
  /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/[0-9]+$/;

const MIN_POSTS: number = 1;
const MAX_POSTS: number = 4;

function fail(reason: string): never {
  console.error(`error: ${reason}`);
  process.exit(1);
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((entry: unknown) => typeof entry === "string")
  );
}

function validatePosts(parsed: unknown): string[] {
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    fail("POSTS.json must contain a JSON object");
  }

  const record: Record<string, unknown> = parsed as Record<string, unknown>;
  const posts: unknown = record.posts;

  if (!isStringArray(posts)) {
    fail("POSTS.json field \"posts\" must be an array of strings");
  }

  if (posts.length < MIN_POSTS || posts.length > MAX_POSTS) {
    fail(
      `POSTS.json must list between ${MIN_POSTS} and ${MAX_POSTS} posts, got ${posts.length}`,
    );
  }

  const seen: Set<string> = new Set<string>();
  for (let index = 0; index < posts.length; index += 1) {
    const post: string = posts[index];
    const position: string = `posts[${index}]`;
    if (post.trim() !== post) {
      fail(`${position} has surrounding whitespace: ${JSON.stringify(post)}`);
    }
    if (post.length === 0) {
      fail(`${position} is empty; an X post address is required`);
    }
    if (!POST_URL_PATTERN.test(post)) {
      fail(
        `${position} is not an X post address ` +
          `(expected https://x.com/<handle>/status/<numeric id>): ${post}`,
      );
    }
    if (seen.has(post)) {
      fail(`${position} duplicates an earlier entry: ${post}`);
    }
    seen.add(post);
  }

  return posts;
}

async function main(): Promise<void> {
  const botDir: string = process.env.MAKEFUN_BOT_DIR ?? "/bot";
  const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

  const inputPath: string = join(botDir, "POSTS.json");
  let raw: string;
  try {
    raw = await readFile(inputPath, "utf8");
  } catch {
    fail(`cannot read ${inputPath}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw as string);
  } catch {
    fail(`${inputPath} is not valid JSON`);
  }

  const posts: string[] = validatePosts(parsed);

  await mkdir(outputDir, { recursive: true });

  const payload: string = JSON.stringify({ posts }, null, 2) + "\n";
  const outputPath: string = join(outputDir, "POSTS.json");
  const tempPath: string = join(outputDir, `.POSTS.json.tmp-${process.pid}`);

  await writeFile(tempPath, payload, "utf8");
  await rename(tempPath, outputPath);

  posts.forEach((post: string, index: number) => {
    console.log(`post ${index + 1}/${posts.length}: ${post}`);
  });
  console.log(`done: wrote ${posts.length} post(s) to ${outputPath}`);
}

await main();
