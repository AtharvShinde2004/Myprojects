export const cities = [
  "Mumbai",
  "Thane",
  "Badlapur",
  "Pune",
  "Nashik",
  "Lonavala",
];
// Approximate road distances, lower triangular matrix in city order
const km = [
  [],
  [24],
  [65, 41],
  [150, 148, 122],
  [168, 145, 151, 210],
  [84, 82, 58, 66, 178],
];
export const fleet = [
  { name: "Asha · Sedan", rate: 14, seats: 4 },
  { name: "Ravi · SUV", rate: 19, seats: 6 },
  { name: "Neel · Van", rate: 24, seats: 9 },
];
export type Trip = {
  from: string;
  to: string;
  start: string;
  vehicle: number;
  pax: number;
};
export function quote(t: Trip) {
  const a = cities.indexOf(t.from),
    b = cities.indexOf(t.to);
  if (a < 0 || b < 0 || a === b) throw Error("Select two different cities.");
  const car = fleet[t.vehicle];
  if (
    !Number.isInteger(t.vehicle) ||
    !car ||
    !Number.isInteger(t.pax) ||
    t.pax < 1 ||
    t.pax > car.seats
  )
    throw Error("Passenger count exceeds capacity or is invalid.");
  if (typeof t.start !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t.start))
    throw Error("Choose a valid pickup time.");
  const [h, m] = t.start.split(":").map(Number),
    begin = h * 60 + m;
  const distance = km[Math.max(a, b)][Math.min(a, b)];
  const end = begin + Math.ceil((distance * 60) / 48) + 20;
  if (end > 1440) throw Error("Trip must finish by midnight.");
  return { ...t, begin, end, distance, fare: 300 + distance * car.rate };
}
export function schedule(trips: Trip[]) {
  if (
    !Array.isArray(trips) ||
    trips.length > 100 ||
    trips.some((t) => !t || typeof t !== "object")
  )
    throw Error("Expected up to 100 trips.");
  const rows = trips.map(quote).sort((a, b) => a.begin - b.begin);
  const busy = new Map<number, number>();
  for (const t of rows) {
    if ((busy.get(t.vehicle) ?? 0) > t.begin)
      throw Error(
        fleet[t.vehicle].name + " is already booked in this time slot.",
      );
    busy.set(t.vehicle, t.end);
  }
  return rows;
}
export default function handler(
  req: { method: string; body: { trips: Trip[] } },
  res: any,
) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  try {
    return res.json({ rows: schedule(req.body?.trips) });
  } catch (e) {
    return res.status(422).json({ error: (e as Error).message });
  }
}
