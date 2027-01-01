import type { TFunction } from 'i18next';

const hundredths = (value: number) => Math.round(value * 100);

/** 0..1 as "60%" */
export function percent(t: TFunction, value: number): string {
  return t('value.percent', { amount: hundredths(value) });
}

/** -1..1 as "Center", "30% left" or "100% right" */
export function panText(t: TFunction, pan: number): string {
  const amount = hundredths(Math.abs(pan));
  if (amount === 0) return t('value.center');
  return t(pan < 0 ? 'value.left' : 'value.right', { amount });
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
export function depthText(t: TFunction, depth: number): string {
  return t('value.near', { amount: hundredths(depth) });
}
