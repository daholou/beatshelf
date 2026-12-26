const SAMPLE_RATE = 8000;
const HEADER_BYTES = 44;

/** A 16-bit mono WAV file whose samples flip between the two smallest values: far too quiet to hear. */
export function quietWav(seconds: number): ArrayBuffer {
  const dataBytes = seconds * SAMPLE_RATE * 2;
  const file = new ArrayBuffer(HEADER_BYTES + dataBytes);
  const view = new DataView(file);
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i));
  };
  text(0, 'RIFF');
  view.setUint32(4, file.byteLength - 8, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); // size of the format block
  view.setUint16(20, 1, true); // plain samples, not compressed
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // bytes per second
  view.setUint16(32, 2, true); // bytes per sample
  view.setUint16(34, 16, true); // bits per sample
  text(36, 'data');
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < dataBytes / 2; i++) view.setInt16(HEADER_BYTES + i * 2, i % 2 ? 1 : -1, true);
  return file;
}
