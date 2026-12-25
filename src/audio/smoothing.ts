const TIME_CONSTANT_SEC = 0.04;

/** Moves a running setting to a new value without a click. */
export function glide(ctx: BaseAudioContext, param: AudioParam, target: number): void {
  param.setTargetAtTime(target, ctx.currentTime, TIME_CONSTANT_SEC);
}
