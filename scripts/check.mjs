import { spawnSync } from 'node:child_process'
const browser = process.argv.includes('--browser')
const suites = browser
  ? ['browser', 'routes', 'privacy', 'home', 'private-ui', 'newsletter-ui', 'quality', 'games']
  : [
      'storage',
      'operations',
      'media',
      'relations',
      'search',
      'booking',
      'presence',
      'access',
      'studio',
      'imports',
      'news',
      'community',
      'consent',
      'mail',
      'preview',
      'v7',
    ]
for (const suite of suites) {
  const args = ['--import', 'tsx', 'tests/' + suite + '.mjs']
  if (suite === 'browser') args.push('E17')
  const result = spawnSync(process.execPath, args, {
    stdio: 'inherit',
    timeout: suite === 'games' || suite === 'quality' || suite === 'browser' ? 180000 : 120000,
    env: { ...process.env, PORT: process.env.PORT || '8791' },
  })
  if (result.status !== 0) throw Error(suite + ' failed')
}
