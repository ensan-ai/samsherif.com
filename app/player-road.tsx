'use client'
import { useMemo } from 'react'
type Step = {
  id: string
  title: string
  note: string
  href: string
  done: boolean
  cheer?: string
}
export default function PlayerRoad({
  ar,
  academy,
  rounds,
  packs,
  mastered,
}: {
  ar: boolean
  academy: string
  rounds: number
  packs: number
  mastered: number
}) {
  const t = (en: string, arabic: string) => (ar ? arabic : en)
  const steps: Step[] = useMemo(() => {
    const line = (en: string, arabic: string) => (ar ? arabic : en)
    return [
      {
        id: 'level',
        title: line('Check your level', 'اعرف مستواك'),
        note: line(
          'Answer short judgement questions — we see if you are still exploring AI or ready for harder calls.',
          'جاوب أسئلة حكم قصيرة — نشوف لو لسه بتستكشف الذكاء الاصطناعي ولا جاهز لمواقف أصعب.',
        ),
        href: '#play-challenges',
        done: rounds > 0 || mastered > 0,
        cheer: line('No shame in learning — only in guessing without checking.', 'مفيش عيب في التعلّم — العيب إنك تخمّن من غير ما تتأكد.'),
      },
      {
        id: 'learn',
        title: line('Study in the Lab', 'ذاكر في المعمل'),
        note: line(
          'Lessons and paths when you want structure — not a race to ship code.',
          'دروس ومسارات لما تحب تتعلّم بترتيب — مش سباق تطلع كود.',
        ),
        href: academy,
        done: mastered > 10,
        cheer: line('Understanding beats collecting tools.', 'الفهم أهم من جمع الأدوات.'),
      },
      {
        id: 'unlock',
        title: line('Open a teaching pack', 'افتح باك تعليمي'),
        note: line(
          'Still new to AI? Do the questions first. Comfortable already? Open a pack and learn three coding ideas hands-on.',
          'لسه جديد على AI؟ الأسئلة الأول. مرتاح؟ افتح باك وتعلّم تلات أفكار كود بالتجربة.',
        ),
        href: '#code-games',
        done: packs > 0,
        cheer: line('Three wins, then you know what you kept.', 'تلات انتصارات، وبعدها تعرف إيه اللي فضل معاك.'),
      },
      {
        id: 'repeat',
        title: line('Come back and level up', 'ارجع وارتقِ'),
        note: line(
          'Play rounds, save progress when you sign in, read Wire, explore Reels — all teaching, no fake hustle.',
          'العب جولات، احفظ تقدّمك لما تسجّل، اقرأ الأخبار، واستكشف الريلز — كله تعليم، من غير ضغط وهمي.',
        ),
        href: ar ? '/ar/account' : '/account',
        done: false,
        cheer: line('The goal is to know more next week than today.', 'الهدف تعرف أكتر الأسبوع الجاي من النهارده.'),
      },
    ]
  }, [ar, academy, rounds, packs, mastered])
  const active = steps.findIndex((s) => !s.done)
  const focus = active === -1 ? steps.length - 1 : active
  const cheer = steps[focus]?.cheer || ''
  return (
    <section className="player-road" aria-label={t('Your learning road', 'طريق تعلّمك')}>
      <div className="player-road-head">
        <p className="sam-eyebrow">{t('Teaching first', 'التعليم الأول')}</p>
        <h2 className="player-road-title">{t('Learn · check level · practise · return', 'اتعلّم · اعرف مستواك · تمرّن · ارجع')}</h2>
        <p className="sam-lede player-road-lede">
          {t(
            'This is not a builder playground. We ask, you answer, you see where you stand — then packs and the Lab help you study for real.',
            'دي مش ساحة بناء. بنسألك، تجاوب، تشوف مكانك — وبعدها الباكات والمعمل يساعدوك تذاكر فعلاً.',
          )}
        </p>
      </div>
      <ol className="player-road-steps">
        {steps.map((step, i) => (
          <li key={step.id} className={i < focus ? 'is-done' : i === focus ? 'is-now' : ''}>
            <a href={step.href} className="player-road-step">
              <span className="player-road-num" aria-hidden>
                {i + 1}
              </span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.note}</p>
              </div>
              {i < focus && <span className="player-road-check" aria-hidden>✓</span>}
            </a>
          </li>
        ))}
      </ol>
      <p className="player-road-cheer" key={cheer} role="status">
        {cheer}
      </p>
    </section>
  )
}