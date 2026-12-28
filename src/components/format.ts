/** 0..1 as "60%" */
export function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/** -1..1 as "Center", "30% left" or "100% right" */
export function panText(pan: number): string {
  const amount = percent(Math.abs(pan));
  if (amount === '0%') return 'Center';
  return `${amount} ${pan < 0 ? 'left' : 'right'}`;
}

/** 0..1 as "70% near" */
export function depthText(depth: number): string {
  return `${percent(depth)} near`;
}
