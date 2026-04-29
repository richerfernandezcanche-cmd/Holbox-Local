// Hours helpers: shared formatting and "open now" computation.
export type HoursMap = { [day: string]: string }; // mon|tue|wed|thu|fri|sat|sun -> "HH:MM-HH:MM" or "closed" or ""

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayKey = (typeof DAY_KEYS)[number];

// JS Date.getDay() returns 0 for Sunday. Map to our day key.
function todayKey(d: Date = new Date()): DayKey {
  return DAY_KEYS[(d.getDay() + 6) % 7];
}

function parseHHMM(s: string): number | null {
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const mn = parseInt(m[2], 10);
  if (h < 0 || h > 24 || mn < 0 || mn > 59) return null;
  return h * 60 + mn;
}

export function isOpenNow(hours?: HoursMap | null, now: Date = new Date()): { open: boolean; closesAt?: string; opensAt?: string; nextDayKey?: DayKey } {
  if (!hours || typeof hours !== "object") return { open: false };
  const key = todayKey(now);
  const today = (hours[key] || "").trim().toLowerCase();
  if (!today || today === "closed") return findNextOpen(hours, now);
  const [from, to] = today.split("-").map((s) => s.trim());
  const fromMin = parseHHMM(from);
  const toMin = parseHHMM(to);
  if (fromMin == null || toMin == null) return { open: false };
  const cur = now.getHours() * 60 + now.getMinutes();
  // Overnight (e.g., 18:00-02:00)
  if (toMin <= fromMin) {
    if (cur >= fromMin || cur < toMin) return { open: true, closesAt: to };
    return findNextOpen(hours, now);
  }
  if (cur >= fromMin && cur < toMin) return { open: true, closesAt: to };
  if (cur < fromMin) return { open: false, opensAt: from, nextDayKey: key };
  return findNextOpen(hours, now);
}

function findNextOpen(hours: HoursMap, now: Date): { open: boolean; opensAt?: string; nextDayKey?: DayKey } {
  for (let i = 1; i <= 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const k = todayKey(d);
    const v = (hours[k] || "").trim().toLowerCase();
    if (v && v !== "closed") {
      const [from] = v.split("-").map((s) => s.trim());
      return { open: false, opensAt: from, nextDayKey: k };
    }
  }
  return { open: false };
}

// Returns "08:00 - 22:00" or "Cerrado" or "Sin horario"
export function formatHours(value: string | undefined, closedLabel = "Cerrado", emptyLabel = "—"): string {
  const v = (value || "").trim().toLowerCase();
  if (!v) return emptyLabel;
  if (v === "closed") return closedLabel;
  return v.replace("-", " - ");
}
