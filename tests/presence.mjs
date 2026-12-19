import { monitor } from '../lib/integrations/presence.ts'
import assert from 'node:assert/strict'
const owner = { id: 'one', verifiedHuman: true, active: true, consent: true },
  guest = { ...owner, id: 'two' }
let time = 0,
  participants = [],
  count = 0,
  outage = false
const service = monitor(
  () => time,
  async () => {
    count++
    if (outage) throw Error()
    return { owner: owner.id, active: true, work: true, confirmed: true, participants }
  },
)
const check = () => service.check(true, true)
for (participants of [
  [owner],
  [guest],
  [owner, owner],
  [owner, { ...guest, verifiedHuman: false }],
  [owner, { ...guest, id: '' }],
  [owner, { ...guest, consent: false }],
]) {
  time += 30
  assert.equal((await check()).kind, 'unknown')
}
participants = [owner, guest]
time += 30
const prior = count
await Promise.all([check(), check()])
assert.equal(count, prior + 1)
assert.equal(service.current().kind, 'live')
time += 60
assert.equal(service.current().kind, 'unknown')
await check()
time += 30
participants.pop()
assert.equal((await check()).kind, 'unknown')
participants.push(guest)
time += 30
await check()
time += 30
outage = true
assert.equal((await check()).kind, 'unknown')
assert.equal((await service.check(false, true)).kind, 'unknown')
console.log('PASS participant filtering, concurrent check, stale, leave, outage and kill switch')
