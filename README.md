# Sam Sherif • private source transfer

نسخة محلية مستقلة من مصدر الموقع الخاص v3، مع مراجعة هندسية v5. ابدأ من STATE.md. راجع Sam-Sherif-Engineering-Review.md للقرارات وdocs/TASKS.md للمهام. تعليمات القالب الأصلي في STARTER.md للتفاصيل الفنية فقط. لا تنشر هذه النسخة على الإنترنت قبل استبدال آلية هوية المضيف.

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

## Moving from a ZIP to GitHub

Only if no remote was already created. Prefer restoring the optional included Git bundle from the parent folder. With GitHub CLI authenticated as ensan-ai, check that the target name is still free. Stop if it already exists and compare first.

```sh
git clone sam-sherif-website.bundle sam-sherif-website
cd sam-sherif-website
git remote remove origin
gh auth status
gh repo create ensan-ai/sam-sherif-website --private --source=. --remote=origin --push
gh repo view --json visibility,url
git rev-parse HEAD
git ls-remote origin refs/heads/main
```

The last two hashes must agree and visibility must be PRIVATE. If a remote already exists, clone it instead. Never force push. The ZIP also contains a browsable source snapshot under source/ with identical tracked files. Choose one copy.

## Included

Source, lockfile, starter helpers, Drizzle migration, original local assets, fonts and licenses, default articles and Studio code. The copy omits the hosted project ID and disables owner recognition. It does not carry hosted sessions, uploaded R2 objects, production DB rows, DNS settings, or live subscriptions. Inspect and migrate those independently under separate authorization.
