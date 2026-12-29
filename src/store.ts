import Dexie from "dexie";
import { create } from "zustand";
import { Howl } from "howler";
import type { Level } from "./catalog";
const db = new Dexie("CerezaClub");
db.version(1).stores({ data: "id" });
const table = db.table("data");
export type RecordData = {
  score: number;
  stars: number;
  plays: number;
  wins: number;
  shots: number;
  hits: number;
  bestShots?: number;
};
const initial = {
  volume: 0.55,
  vibrate: true,
  effects: true,
  quality: true,
  records: {} as Record<string, RecordData>,
  custom: null as Level | null,
};
const saved = await table.get("profile");
export const useProfile = create<typeof initial>(() => ({
  ...initial,
  ...saved,
}));
useProfile.subscribe((v) => {
  void table.put({ ...v, id: "profile" });
});
const cache = new Map<number, Howl>();
export function sound(freq = 560) {
  const volume = useProfile.getState().volume;
  if (!volume) return;
  if (!cache.has(freq)) {
    const samples = 4200,
      buf = new ArrayBuffer(44 + samples),
      v = new DataView(buf);
    const str = (i: number, s: string) =>
      [...s].forEach((a, j) => v.setUint8(i + j, a.charCodeAt(0)));
    str(0, "RIFF");
    v.setUint32(4, 36 + samples, true);
    str(8, "WAVEfmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, 22050, true);
    v.setUint32(28, 22050, true);
    v.setUint16(32, 1, true);
    v.setUint16(34, 8, true);
    str(36, "data");
    v.setUint32(40, samples, true);
    for (let i = 0; i < samples; i++) {
      const t = i / samples;
      v.setUint8(
        i + 44,
        128 +
          85 *
            (1 - t) ** 3 *
            (freq < 120
              ? Math.random() * 2 - 1
              : Math.sin(i * freq * 0.000285 * (1 + t * 0.65))),
      );
    }
    cache.set(
      freq,
      new Howl({
        src: [
          "data:audio/wav;base64," +
            btoa(String.fromCharCode(...new Uint8Array(buf))),
        ],
      }),
    );
  }
  cache.get(freq)!.volume(volume);
  cache.get(freq)!.play();
}
