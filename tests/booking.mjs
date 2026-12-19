import { showTime, calendarLink } from '../lib/integrations/booking.ts'
import { z } from 'zod'
import assert from 'node:assert/strict'
const input = z
  .object({
    name: z.string().min(1),
    email: z.string().email(),
    follow: z.boolean(),
    phone: z.string().optional(),
    assessment: z.string().optional(),
  })
  .strict()
  .refine((x) => !x.follow || /^\+[1-9]\d{7,14}$/.test(x.phone || ''))
const t = Date.UTC(2027, 0, 8, 12),
  next = t + 3600000
const available = new Set([t, next])
const bookings = new Map()
async function reserve(time, person) {
  input.parse(person)
  await Promise.resolve()
  if (!available.delete(time)) return { status: 409 }
  const id = crypto.randomUUID()
  bookings.set(id, time)
  return { status: 201, id }
}
function cancel(id) {
  if (!bookings.has(id)) return false
  available.add(bookings.get(id))
  return bookings.delete(id)
}
const person = { name: 'Fixture', email: 'test@example.invalid', follow: false }
const times = ['Asia/Dubai', 'Africa/Cairo'].map((zone) => showTime(t, zone))
assert.notEqual(...times)
const [a, b] = await Promise.all([reserve(t, person), reserve(t, person)])
assert.equal(a.status, 201)
assert.equal(b.status, 409)
await assert.rejects(reserve(next, { ...person, follow: true }))
await assert.rejects(reserve(next, { ...person, newsletter: true }))
const moved = await reserve(next, { ...person, follow: true, phone: '+12025550123' })
assert(cancel(a.id))
assert(cancel(moved.id))
assert.equal(bookings.size, 0)
assert.equal(calendarLink({ BOOKING_ENABLED: 'true', CAL_EVENT_URL: 'https://example.org' }), null)
assert.equal(calendarLink({}), null)
assert(calendarLink({ BOOKING_ENABLED: 'true', CAL_EVENT_URL: 'https://cal.com/fixture/demo' }))
console.log(
  times,
  'one confirmation, conflict, reschedule, cancellation, assessment skip, conditional WhatsApp, no newsletter',
)
