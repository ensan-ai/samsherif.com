import { write } from './content/store'
const owner = { id: 'local-seed', role: 'owner' }
const reels = [
  {
    slug: 'live-translate-reel',
    en: {
      title: 'Live translation in your headphones',
      summary: 'Open the public Google Translate page, connect headphones, and test a short clip before a meeting.',
    },
    ar: {
      title: 'ترجمة مباشرة في السماعات',
      summary: 'افتح صفحة ترجمة جوجل العامة، وصّل السماعات، وجرّب مقطع قصير قبل الاجتماع.',
    },
    url: 'https://translate.google.com/',
    prompt:
      'Explain the visible Live Translate controls on this public screen. Do not invent buttons that are not shown.',
    steps: [
      'Open Google Translate on the phone.',
      'Connect headphones and look for Live Translate.',
      'Choose the two languages and test a short public clip.',
    ],
    resources: [{ label: 'Google Translate', url: 'https://translate.google.com/' }],
    rights: 'Original SAM resource linked to the official public tool page.',
    keywords: ['translate', 'headphones', 'سماعات', 'ترجمة'],
  },
  {
    slug: 'meeting-prompt-reel',
    en: {
      title: 'Meeting notes to action plan',
      summary: 'Copy the prompt, paste anonymized notes, and check every owner against the original conversation.',
    },
    ar: {
      title: 'من ملاحظات الاجتماع لخطة عمل',
      summary: 'انسخ البرومبت، الصق الملاحظات بعد إخفاء البيانات، وراجع كل مسؤول مع نص الاجتماع.',
    },
    prompt:
      'Turn these notes into a task table. Include each decision, owner, deadline and supporting quote. Mark missing fields as unknown. Separate proposals from confirmed decisions. End with three open questions.\n\nNotes: …',
    steps: [
      'Remove names, phones and private details from the notes.',
      'Paste the cleaned notes under the prompt.',
      'Check each assignment against the original conversation.',
    ],
    rights: 'Original SAM prompt. No private meeting data is stored on this page.',
    keywords: ['meeting', 'prompt', 'اجتماع', 'برومبت'],
  },
]
export async function seedLocal(db: D1Database) {
  const reelCount = await db.prepare("SELECT count(*) n FROM content WHERE kind='reel'").first<number>('n')
  if (!reelCount) {
    for (const reel of reels) {
      const id = crypto.randomUUID()
      await write(db, owner, 'save', id, 0, reel, 'reel')
      await write(db, owner, 'publish', id, 1)
    }
  }
  const course = await db.prepare("SELECT id FROM content WHERE kind='course' LIMIT 1").first()
  if (!course) {
    const courseId = crypto.randomUUID()
    const previewId = crypto.randomUUID()
    const lockedId = crypto.randomUUID()
    await db.batch([
      db.prepare("INSERT INTO content(id,kind,state) VALUES(?,'course','draft')").bind(courseId),
      db
        .prepare('INSERT INTO previews VALUES(?,?,?,?,?)')
        .bind(
          courseId,
          'Lab fixture · Check before you trust',
          0,
          'AED',
          'Private local sample. Not a finished public course.',
        ),
      db
        .prepare('INSERT INTO lessons VALUES(?,?,?,?,?)')
        .bind(previewId, courseId, 1, 'fixtures/lab-preview.mp4', 1),
      db
        .prepare('INSERT INTO lessons VALUES(?,?,?,?,?)')
        .bind(lockedId, courseId, 2, 'private/lab-locked', 0),
    ])
  }
}
