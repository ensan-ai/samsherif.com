# Sam Sherif • private source transfer

نسخة مستقلة من مصدر الموقع v3، مع خطة تنفيذ v6. ابدأ من MASTER-PLAN.md وSTATE.md وdocs/TASKS.md. احتفظ بالمراجعة v5 كسجل تاريخي. تعليمات القالب الأصلي في STARTER.md للتفاصيل الفنية فقط. لا تنشر هذه النسخة على الإنترنت قبل استبدال آلية هوية المضيف.

## التشغيل على الماك

Use Git and Node 24 with npm. The package minimum is Node 22.13. Open this directory in Terminal. Install with the lockfile, then build. This creates dist/server/wrangler.json.

```sh
npm run install:ci
npm run build
```

On a **fresh local database only**, apply the included migration once. Never use --remote.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_flat_gorgon.sql
npm start -- --port 8791
```

Open http://127.0.0.1:8791 and check /api/state. Stop with Control+C. For edits use npm run dev on loopback after the migration. Subsequent runs reuse .wrangler/state. No Cloudflare account is needed to view seed content locally. Do not upload node_modules from another computer.

## Existing GitHub repository and Mac handoff

The authoritative repository is https://github.com/ensan-ai/samsherif.com, main. It is public. Do not create another repository or upload old bundles into Git. The user specified a local folder under the sam home directory. Use the commands in START-HERE-MAC.md to open or clone the exact path safely. If the local tree has uncommitted changes or different history, inspect and preserve them before synchronizing.

Read MASTER-PLAN.md and AGENTS.md, then docs/TASKS.md. The new approved identity/media and avatar files are staged as static assets, with their UI integration scheduled as B01. No production deployment or external provider activation was performed.

## Included

Source, lockfile, starter helpers, Drizzle migration, original local assets, fonts and licenses, default articles and Studio code. The copy omits the hosted project ID and disables owner recognition. It does not carry hosted sessions, uploaded R2 objects, production DB rows, DNS settings, or live subscriptions. Inspect and migrate those independently under separate authorization.

## Local publication database (E06 onward)

After npm run install:ci, use `node --import tsx scripts/local-db.mjs` before npm run build and npm start. This replaces the manual 0000 step on new installations. It also accepts the empty E01 baseline. Only use the isolated default local Wrangler directory. The script tracks SQL migration names and seeds the public handoff fixture. Never point at real data. Run tests with `node --import tsx tests/storage.mjs` and `node --import tsx tests/relations.mjs`.
