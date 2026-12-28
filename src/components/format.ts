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

/** Seconds as "14:05", or "1:00:00" from an hour */
export function clock(seconds: number): string {
  const two = (value: number) => String(value).padStart(2, '0');
  const minutes = Math.floor(seconds / 60);
  const rest = two(seconds % 60);
  if (minutes < 60) return `${minutes}:${rest}`;
  return `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${rest}`;
}

/** 0..1 as "70% near" */
export function depthText(depth: number): string {
  return `${percent(depth)} near`;
}
