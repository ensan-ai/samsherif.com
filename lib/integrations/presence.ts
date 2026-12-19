type Participant = { id: string; verifiedHuman: boolean; active: boolean; consent: boolean }
type Proof = {
  work: boolean
  confirmed: boolean
  active: boolean
  owner: string
  participants: Participant[]
}
const unknown = { kind: 'unknown', expiresAt: 0 }
export function monitor(clock: () => number, verify: () => Promise<Proof>) {
  let last = unknown,
    checked = -Infinity,
    inflight: Promise<typeof unknown> | undefined,
    generation = 0
  return {
    current: () => (clock() < last.expiresAt && clock() >= checked ? last : unknown),
    async check(enabled: boolean, observed: boolean) {
      if (!enabled || !observed) {
        generation++
        inflight = undefined
        last = unknown
        checked = -Infinity
        return unknown
      }
      if (inflight) return inflight
      if (clock() >= checked && clock() - checked < 30) return last
      const started = clock(),
        round = ++generation
      checked = started
      inflight = Promise.resolve()
        .then(verify)
        .then((p) => {
          if (round !== generation || clock() >= started + 60) return unknown
          const active = p.participants.filter((x) => x.active && x.id && x.verifiedHuman)
          return (last =
            p.work &&
            p.confirmed &&
            p.active &&
            active.some((x) => x.id === p.owner) &&
            active.some((x) => x.id !== p.owner && x.consent)
              ? { kind: 'live', expiresAt: started + 60 }
              : unknown)
        })
        .catch(() => {
          if (round === generation) last = unknown
          return unknown
        })
        .finally(() => {
          if (round === generation) inflight = undefined
        })
      return inflight
    },
  }
}
