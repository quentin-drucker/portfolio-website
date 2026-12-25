/** What one driver did, in words. In every recorded contact at 0 mph the pedestrian walked into a car that had already stopped; the study does not count that against the driver. */
export const outcome = ({ mph, t, clear }: { mph: number | null; t: [number | null, number | null]; clear: number }) =>
  mph === 0 ? t[1] !== null ? "leaves the road and stops, then the pedestrian walks into the car" : "stops in time, then the pedestrian walks into the car (counted as safe)"
  : mph !== null ? `hits the pedestrian at ${mph} mph` : t[1] !== null ? "misses the pedestrian but leaves the road" : `handles it safely, ${clear.toFixed(1)} m clear`;
