import { seed } from '../app/data.ts'
import { createSearch } from '../lib/search.ts'
import assert from 'node:assert/strict'
const labels = {
  translate: [
    'headphones|live translation|google translate|headphnes',
    'فين بتاع السماعات|سَمّاعتك|ترجمة جوجل|بترجم',
  ],
  meeting: ['meeting|action plan|meeting notes', 'برومبت|خطة عمل|الاجتماع'],
  audit: ['automation|mini-course|measure', 'تأتمتها|كورس|مهمة'],
  claude: ['Claude|Claide|proposal', 'كلود|قارن نسختين|عرض سعر'],
  obsidian: ['obsidian|project notes|obsidan', 'اوبسيديان|اربط|ملاحظة'],
  chatgpt: ['ChatGPT|checklist', 'شات جي بي تي|قائمة مهام'],
  gemini: ['Gemini|screenshot', 'جيميني|لقطة شاشة'],
  vision: ['VisionMap|contracts', 'العقارات|العقود'],
  command: ['Command Center|telegram', 'تيليجرام|تليجرام'],
  engage: ['social reply', 'تعليقات'],
  sam: ['Sam Sherif|Dubai', 'سام شريف|دبي'],
  none: ['penguin|rhubarb|neptune', 'بطريق|المريخ|بطيخ'],
}
for (const ar of [false, true]) {
  const items = seed.items.map((x) => ({
    ...x,
    title: ar ? x.ar : x.title,
    summary: ar ? x.arDesc : x.desc,
  }))
  const search = createSearch(items)
  let correct = 0,
    total = 0
  for (const [key, queries] of Object.entries(labels))
    for (const q of queries[+ar].split('|')) {
      const ids = search(q).slice(0, 3)
      if (key === 'none') assert.equal(ids.length, 0)
      else {
        total++
        if (ids.includes(key)) correct++
        else console.log('miss', q, ids)
      }
    }
  assert.equal(total, 27)
  assert(correct / total >= 0.9)
  assert(!createSearch(items.filter((x) => x.id !== 'translate'))('headphones').includes('translate'))
  console.log(ar ? 'AR' : 'EN', correct, total)
}
