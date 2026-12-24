/** Lines on the ellipsoid of WGS 84. */

const RADIANS = Math.PI / 180;
const MAJOR = 6378137;
const FLATTENING = 1 / 298.257223563;
const MINOR = MAJOR * (1 - FLATTENING);

export interface LonLat {
  readonly lon: number;
  readonly lat: number;
}

/**
 * The position at `distance` metres from `start`, in the direction `bearing`:
 * degrees from the north, clockwise. This is the direct formula of Vincenty. The
 * longitude can be beyond 180, so that a line over the antimeridian has no jump.
 */
export function destination(start: LonLat, bearing: number, distance: number): LonLat {
  const azimuth = bearing * RADIANS;
  const sinAzimuth = Math.sin(azimuth);
  const cosAzimuth = Math.cos(azimuth);
  const reduced = Math.atan((1 - FLATTENING) * Math.tan(start.lat * RADIANS));
  const sinU = Math.sin(reduced);
  const cosU = Math.cos(reduced);
  const sigma1 = Math.atan2(sinU, cosU * cosAzimuth);
  const sinAlpha = cosU * sinAzimuth;
  const cos2Alpha = 1 - sinAlpha ** 2;
  const u2 = (cos2Alpha * (MAJOR ** 2 - MINOR ** 2)) / MINOR ** 2;
  const a = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
  const b = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));

  const first = distance / (MINOR * a);
  let sigma = first;
  let cos2M = 0;
  // It converges in a few steps, for every distance.
  for (let step = 0; step < 20; step++) {
    cos2M = Math.cos(2 * sigma1 + sigma);
    const sin = Math.sin(sigma);
    const inner =
      Math.cos(sigma) * (2 * cos2M ** 2 - 1) -
      (b / 6) * cos2M * (4 * sin ** 2 - 3) * (4 * cos2M ** 2 - 3);
    const next = first + b * sin * (cos2M + (b / 4) * inner);
    const change = Math.abs(next - sigma);
    sigma = next;
    if (change < 1e-12) {
      break;
    }
  }

  const sin = Math.sin(sigma);
  const cos = Math.cos(sigma);
  cos2M = Math.cos(2 * sigma1 + sigma);
  const across = sinU * sin - cosU * cos * cosAzimuth;
  const lat = Math.atan2(
    sinU * cos + cosU * sin * cosAzimuth,
    (1 - FLATTENING) * Math.hypot(sinAlpha, across),
  );
  const lambda = Math.atan2(sin * sinAzimuth, cosU * cos - sinU * sin * cosAzimuth);
  const c = (FLATTENING / 16) * cos2Alpha * (4 + FLATTENING * (4 - 3 * cos2Alpha));
  const difference =
    lambda -
    (1 - c) * FLATTENING * sinAlpha * (sigma + c * sin * (cos2M + c * cos * (2 * cos2M ** 2 - 1)));
  return { lon: start.lon + difference / RADIANS, lat: lat / RADIANS };
}
