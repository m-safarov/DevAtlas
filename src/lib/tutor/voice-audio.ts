import 'server-only';
import { z } from 'zod';

const SAMPLE_RATE = 24_000;
const MAX_BYTES = SAMPLE_RATE * 2 * 24;

const inlineAudio = z.object({ mimeType: z.string().max(128), data: z.string().min(1) });
export const voiceTurn = z.object({
  parts: z
    .array(z.object({ inlineData: inlineAudio.optional(), thought: z.boolean().optional() }))
    .max(256),
});

/** Wraps raw 16-bit signed mono PCM bytes into a standard RIFF/WAV buffer playable by all browsers. */
function pcm16ToWav(pcm: Buffer, sampleRate = SAMPLE_RATE, channels = 1): Buffer {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

/** Both Google speech transports are configured for mono 24 kHz, signed 16-bit PCM. */
export class VoiceAudio {
  private chunks: Buffer[] = [];
  private bytes = 0;

  append(turn: z.infer<typeof voiceTurn>) {
    for (const { inlineData, thought } of turn.parts) {
      if (!inlineData || thought) continue;
      const { mimeType, data } = inlineData;
      if (!/^audio\/(?:pcm|l16)(?:\s*;\s*(?:codec=pcm|rate=24000|channels=1))*$/i.test(mimeType))
        throw new Error('Unsupported speech format.');
      if (this.chunks.length >= 4096 || data.length > 4 * Math.ceil((MAX_BYTES - this.bytes) / 3))
        throw new Error('Speech is too long.');
      const pcm = Buffer.from(data, 'base64');
      if (!pcm.length || pcm.toString('base64') !== data || this.bytes + pcm.length > MAX_BYTES)
        throw new Error('Invalid speech data.');
      this.bytes += pcm.length;
      this.chunks.push(pcm);
    }
  }

  wav() {
    if (!this.bytes || this.bytes % 2) throw new Error('Incomplete speech data.');
    return pcm16ToWav(Buffer.concat(this.chunks, this.bytes));
  }
}
