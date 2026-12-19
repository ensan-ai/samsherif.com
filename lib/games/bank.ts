import bank from './bank.json'
import { z } from 'zod'
const option = z.object({ id: z.enum(['a', 'b', 'c', 'd']), text: z.string().min(1).max(280) })
const locale = z.object({ stem: z.string().min(8).max(280), options: z.array(option).length(4) })
export const question = z.object({
  id: z.string().regex(/^ai-\d{3}$/),
  version: z.number().int().positive(),
  track: z.literal('general'),
  stage: z.enum(['rookie', 'bronze', 'silver', 'gold']),
  mode: z.enum(['knowledge', 'tool', 'prompt', 'life', 'business', 'human', 'tech']),
  difficulty: z.number().int().min(1).max(4),
  status: z.enum(['draft', 'published', 'retired']),
  en: locale,
  ar: locale,
  answer: z.enum(['a', 'b', 'c', 'd']),
  explainEn: z.string().min(8),
  explainAr: z.string().min(8),
  provenance: z.string().min(3),
  reviewedAt: z.number().int().positive(),
})
export type Question = z.infer<typeof question>
export function loadBank() {
  const items = z.array(question).length(200).parse(bank)
  const ids = new Set(items.map((x) => x.id))
  const stems = new Set(items.map((x) => x.en.stem))
  if (ids.size !== 200 || stems.size !== 200) throw Error('duplicate question')
  const answers = { a: 0, b: 0, c: 0, d: 0 }
  for (const item of items) answers[item.answer]++
  if (Object.values(answers).some((n) => n < 30)) throw Error('answer bias')
  return items
}
export function publicQuestion(item: Question, locale: 'en' | 'ar') {
  const copy = locale === 'ar' ? item.ar : item.en
  return {
    id: item.id,
    version: item.version,
    stage: item.stage,
    mode: item.mode,
    stem: copy.stem,
    options: copy.options,
  }
}
export function tierFor(mastered: number) {
  if (mastered >= 200) return 'obsidian'
  if (mastered >= 100) return 'gold'
  if (mastered >= 50) return 'silver'
  if (mastered >= 20) return 'bronze'
  return 'rookie'
}
