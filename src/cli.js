#!/usr/bin/env node
import fs from 'node:fs/promises';
import { pullUser } from './reddit.js';

function parseArgs(argv) {
  const args = { type: 'all', limit: 25, sort: 'desc', json: false, out: null, username: '', fresh: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--type' || a === '-t') args.type = argv[++i] || 'all';
    else if (a === '--limit' || a === '-l') args.limit = Number(argv[++i]) || 25;
    else if (a === '--sort' || a === '-s') args.sort = argv[++i] || 'desc';
    else if (a === '--json' || a === '-j') args.json = true;
    else if (a === '--out' || a === '-o') args.out = argv[++i] || null;
    else if (a === '--fresh' || a === '-f') args.fresh = true;
    else if (!a.startsWith('-') && !args.username) args.username = a;
  }
  return args;
}

function formatDate(utc) {
  if (!utc) return '';
  return new Date(utc * 1000).toISOString().slice(0, 16).replace('T', ' ');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.username) {
    console.log('Usage: node src/cli.js <username> [--type all|posts|comments] [--limit 25] [--sort desc|asc] [--json] [--out file.json]');
    process.exit(1);
  }

  const data = await pullUser(args.username, {
    type: args.type,
    limit: args.limit,
    sort: args.sort,
    useCache: !args.fresh,
  });

  if (args.out) {
    await fs.writeFile(args.out, JSON.stringify(data, null, 2), 'utf8');
    console.log(`Saved ${data.posts.length} posts and ${data.comments.length} comments for u/${data.username} to ${args.out} (${data.elapsedMs}ms)`);
    return;
  }

  if (args.json) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  console.log(`\nu/${data.username} — ${data.posts.length} posts, ${data.comments.length} comments (${data.elapsedMs}ms)\n`);

  if (data.posts.length) {
    console.log('=== POSTS ===');
    for (const p of data.posts) {
      const del = p.is_deleted ? ' [DELETED]' : '';
      console.log(`[r/${p.subreddit}]${del} (${p.score} pts, ${p.num_comments} cmts) ${formatDate(p.created_utc)} — ${p.title}`);
      console.log(`  ${p.permalink}`);
    }
    console.log('');
  }

  if (data.comments.length) {
    console.log('=== COMMENTS ===');
    for (const c of data.comments) {
      const del = c.is_deleted ? ' [DELETED]' : '';
      const snippet = c.body.replace(/\s+/g, ' ').slice(0, 110);
      console.log(`[r/${c.subreddit}]${del} (${c.score} pts) ${formatDate(c.created_utc)} — ${snippet}${c.body.length > 110 ? '...' : ''}`);
      console.log(`  ${c.permalink}`);
    }
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
