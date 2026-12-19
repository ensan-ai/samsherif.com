import { problem } from './content/store'
import { reply, type Actor } from './auth/gateway'
export async function health(db: D1Database, actor: Actor) {
  if (actor.role !== 'owner') throw problem(403)
  const [counts, history, seo] = await db.batch([
    db.prepare(`SELECT epoch,
 (SELECT count(*) FROM published) published,
 (SELECT count(*) FROM jobs WHERE state='pending') pending,
 (SELECT count(*) FROM jobs WHERE state='review') review,
 (SELECT count(*) FROM deliveries WHERE state='unknown') uncertain,
 (SELECT count(*) FROM media WHERE status='failed') failed_media,
 (SELECT count(*) FROM grants WHERE role='owner' AND revoked_at IS NULL) owners
 FROM catalog`),
    db.prepare('SELECT action,at,seq FROM audit ORDER BY at DESC LIMIT 10'),
    db.prepare(`SELECT json_extract(payload_json,'$.slug') slug,
 json_type(payload_json,'$.ar') IS NULL AS missing_ar,
 json_type(payload_json,'$.en') IS NULL AS missing_en,
 json_type(payload_json,'$.image') IS NULL AS missing_image
 FROM published ORDER BY first_published_at DESC LIMIT 100`),
  ])
  return reply({ counts: counts.results[0], history: history.results, seo: seo.results })
}
// Clients read the current epoch from D1. Acknowledge only catalog jobs covered
// by a successful projection check. Other job kinds never enter this worker.
export async function drain(db: D1Database, now = Math.floor(Date.now() / 1000)) {
  const jobs = await db
    .prepare(
      `UPDATE jobs SET state='leased',lease_until=?,attempts=attempts+1
 WHERE id IN (SELECT id FROM jobs WHERE kind='catalog' AND attempts<4 AND
 ((state='pending' AND due_at<=?) OR (state='leased' AND lease_until<=?)) ORDER BY due_at,id LIMIT 20)
 RETURNING id,target_ref,attempts`,
    )
    .bind(now + 120, now, now)
    .all<{ id: string; target_ref: string; attempts: number }>()
  if (!jobs.results.length) return 0
  await db.batch(
    jobs.results.map((job) =>
      db
        .prepare(
          `UPDATE jobs SET lease_until=NULL,
 state=CASE WHEN EXISTS(SELECT 1 FROM content c LEFT JOIN published p ON c.id=p.id WHERE c.id=? AND (c.state!='public' OR p.id IS NOT NULL)) THEN 'done' WHEN attempts>=4 THEN 'review' ELSE 'pending' END,
 due_at=? WHERE id=? AND state='leased' AND lease_until=?`,
        )
        .bind(job.target_ref, now + [60, 300, 1800, 0][job.attempts - 1], job.id, now + 120),
    ),
  )
  return jobs.results.length
}
