import { callApi, type NetworkHint } from '@/api/call';
import { Platform } from 'react-native';

export type LineTest = { probeKbps: number; rttMs: number };

const SMALL_KB = 16;
const LARGE_KB = 256;

// a tiny download for the round trip, then a bigger one for the speed; null when the line can't finish it
export async function measureLine(): Promise<LineTest | null> {
  try {
    const first = Date.now();
    await callApi.probe(SMALL_KB);
    const rttMs = Date.now() - first;
    const second = Date.now();
    const reply = await callApi.probe(LARGE_KB);
    const transferMs = Math.max(1, Date.now() - second - rttMs);
    return { probeKbps: Math.round((reply.bytes.length * 8) / transferMs), rttMs };
  } catch {
    return null;
  }
}

export function lineLabel(line: LineTest | null | undefined) {
  if (line === undefined) return 'Checking your connection…';
  if (line === null) return "Couldn't test your connection. The call adjusts once you're in.";
  if (line.probeKbps < 250) return 'Weak connection. The call will start in a light picture.';
  if (line.probeKbps < 800 || line.rttMs > 700)
    return 'Fair connection. The call will start in standard picture.';
  return 'Good connection for HD video.';
}

export function networkHint(
  network: { kind: string | null | undefined; generation: string | null },
  line: LineTest | null | undefined
): NetworkHint {
  const generation = network.generation;
  return {
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    ...(network.kind ? { networkType: String(network.kind) } : {}),
    ...(generation === '2g' || generation === '3g' || generation === '4g' || generation === '5g'
      ? { cellularGen: generation }
      : {}),
    ...(line ? { probeKbps: line.probeKbps, rttMs: line.rttMs } : {}),
  };
}
