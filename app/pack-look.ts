export const PACK_IDS = ['html', 'js', 'sql', 'python'] as const
export type PackId = (typeof PACK_IDS)[number]
export const movement = {
  html: [0.16, 4.76, -0.107, -0.023],
  js: [1.87, 5.48, 0.085, 0.017],
  sql: [3.48, 4.19, -0.075, -0.013],
  python: [5.04, 5.93, 0.112, 0.023],
} as const
