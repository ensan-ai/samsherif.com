import { fixtures } from './access.mjs'
import { v1Route } from '../lib/v1.ts'
import { issueToken } from '../lib/agent.ts'
import { loadBank, tierFor } from '../lib/games/bank.ts'
import { publicRoute } from '../lib/content/routes.ts'
import assert from 'node:assert/strict'

const bank = loadBank()
assert.equal(bank.length, 200)
assert.equal(tierFor(19), 'rookie')
assert.equal(tierFor(20), 'bronze')
assert.equal(tierFor(50), 'silver')
assert.equal(tierFor(100), 'gold')
assert.equal(tierFor(200), 'obsidian')
assert.equal(
  JSON.stringify(bank).includes('"answer"') && bank.every((q) => q.en.options.length === 4),
  true,
)

await fixtures(async ({ db, login, env, request }) => {
  env.GAMES_RANKED = 'true'
  env.LEADERBOARD = 'true'
  env.AGENT_API = 'true'
  const call = (user, path, method = 'GET', input, headers = {}) =>
    v1Route(request(user, path, method, input, headers), env)
  const member = await login('member')
  const other = await login('other')
  const started = await (await call(null, '/api/v1/games/sessions', 'POST', { size: 5, locale: 'en' })).json()
  assert.equal(started.question.options.length, 4)
  assert.equal('answer' in started.question, false)
  const html = JSON.stringify(started)
  assert.equal(html.includes('explainEn'), false)
  const guest = await (
    await call(null, '/api/v1/games/sessions/' + started.id + '/answers', 'POST', {
      questionId: started.question.id,
      optionId: started.question.options[0].id,
      locale: 'en',
      idempotencyKey: 'guest-key-1',
    })
  ).json()
  assert.equal(typeof guest.correct, 'boolean')
  assert.equal(guest.awarded, 0)

  const session = await (await call(member, '/api/v1/games/sessions', 'POST', { size: 5, locale: 'ar' })).json()
  const solution = await db
    .prepare('SELECT solution_json FROM game_questions WHERE id=?')
    .bind(session.question.id)
    .first('solution_json')
  const answer = JSON.parse(solution).answer
  const first = await (
    await call(member, '/api/v1/games/sessions/' + session.id + '/answers', 'POST', {
      questionId: session.question.id,
      optionId: answer,
      locale: 'ar',
      idempotencyKey: 'member-key-1',
    })
  ).json()
  assert.equal(first.correct, true)
  assert.equal(first.awarded, 10)
  const replay = await (
    await call(member, '/api/v1/games/sessions/' + session.id + '/answers', 'POST', {
      questionId: session.question.id,
      optionId: answer,
      locale: 'ar',
      idempotencyKey: 'member-key-1',
    })
  ).json()
  assert.equal(replay.awarded, 10)
  const rank = await (await call(member, '/api/v1/me/game-rank')).json()
  assert.equal(rank.xp, 10)
  const race = await (await call(member, '/api/v1/games/sessions', 'POST', { size: 5, locale: 'en' })).json()
  const raceAnswer = JSON.parse(
    await db.prepare('SELECT solution_json FROM game_questions WHERE id=?').bind(race.question.id).first('solution_json'),
  ).answer
  const raced = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      call(member, '/api/v1/games/sessions/' + race.id + '/answers', 'POST', {
        questionId: race.question.id,
        optionId: raceAnswer,
        locale: 'en',
        idempotencyKey: 'race-key-' + i,
      }),
    ),
  )
  assert.equal(raced.filter((x) => x.status === 200).length >= 1, true)
  const after = await (await call(member, '/api/v1/me/game-rank')).json()
  assert.equal(after.xp, 20)
  assert.equal((await call(other, '/api/v1/games/sessions/' + session.id)).status, 403)
  assert.equal(
    (
      await call(member, '/api/v1/games/sessions/' + session.id + '/answers', 'POST', {
        questionId: session.question.id,
        optionId: answer === 'a' ? 'b' : 'a',
        locale: 'ar',
        idempotencyKey: 'member-key-1',
      })
    ).status,
    409,
  )

  await db.prepare('UPDATE members SET leaderboard_opt_in=1, alias=? WHERE id=?').bind('لاعب', member.id).run()
  const board = await (await call(null, '/api/v1/games/leaderboard')).json()
  assert.equal(board.items[0].alias, 'لاعب')
  assert.equal(JSON.stringify(board).includes(member.id), false)

  const issued = await issueToken(db, ['drafts:write'])
  const draftReq = request(null, '/api/v1/agent/drafts', 'POST', {
    kind: 'reel',
    slug: 'agent-draft-reel',
    localeContent: {
      en: { title: 'Live translation reel', summary: 'Open the public translate page and check the result.' },
      ar: { title: 'ريل الترجمة', summary: 'افتح صفحة الترجمة العامة وراجع النتيجة.' },
    },
    idempotencyKey: 'draft-key-1',
  }, { authorization: 'Bearer ' + issued.token })
  const created = await v1Route(draftReq, env)
  assert.equal(created.status, 201)
  const draft = await created.json()
  assert.equal(draft.public, false)
  const again = await v1Route(
    request(null, '/api/v1/agent/drafts', 'POST', {
      kind: 'reel',
      slug: 'agent-draft-reel',
      localeContent: {
        en: { title: 'Live translation reel', summary: 'Open the public translate page and check the result.' },
        ar: { title: 'ريل الترجمة', summary: 'افتح صفحة الترجمة العامة وراجع النتيجة.' },
      },
      idempotencyKey: 'draft-key-1',
    }, { authorization: 'Bearer ' + issued.token }),
    env,
  )
  assert.equal((await again.json()).draftId, draft.draftId)
  const leaked = await publicRoute(db, new URL('https://test.invalid/reels/agent-draft-reel'))
  assert.equal(leaked.status, 404)
  const daily = await (await call(null, '/api/v1/games/daily?locale=en')).json()
  assert.equal(daily.available, true)
  assert.equal('answer' in daily.question, false)
  const preview = await v1Route(
    request(null, '/api/v1/agent/drafts/' + draft.draftId + '/preview', 'GET', undefined, {
      authorization: 'Bearer ' + issued.token,
    }),
    env,
  )
  assert.equal(preview.status, 200)
  assert.equal((await preview.json()).public, false)
  await db.prepare('UPDATE agent_tokens SET revoked_at=unixepoch() WHERE id=?').bind(issued.id).run()
  const revoked = await v1Route(
    request(null, '/api/v1/agent/jobs/' + draft.jobId, 'GET', undefined, {
      authorization: 'Bearer ' + issued.token,
    }),
    env,
  )
  assert.equal(revoked.status, 401)
})
console.log('v7 services passed')
