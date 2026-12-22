// The astronomy used by all three pages.
// Formulas: shortened versions of the Sun and Moon series in Jean Meeus, "Astronomical Algorithms".
const DAY = 86400000;
const RAD = Math.PI / 180;
const sin = (deg) => Math.sin(deg * RAD);
const cos = (deg) => Math.cos(deg * RAD);
const wrap = (deg) => ((deg % 360) + 360) % 360;
const julian = (date) => date.getTime() / DAY + 2440587.5;

// Where the Moon is, how far away it is, and its angle from the Sun.
function moonAt(date) {
  const T = (julian(date) + 69 / 86400 - 2451545) / 36525;
  const sunM = 357.52911 + 35999.05029 * T;
  const sunLon = 280.46646 + 36000.76983 * T + 1.914602 * sin(sunM) + 0.019993 * sin(2 * sunM);
  const D = 297.8501921 + 445267.1114034 * T;   // Moon's average angle from the Sun
  const M = 134.9633964 + 477198.8675055 * T;   // Moon's position along its oval orbit
  const F = 93.272095 + 483202.0175233 * T;     // Moon's distance from the Sun's path
  const lon = 218.3164477 + 481267.88123421 * T
    + 6.288774 * sin(M) + 1.274027 * sin(2 * D - M) + 0.658314 * sin(2 * D)
    + 0.213618 * sin(2 * M) - 0.185116 * sin(sunM) - 0.114332 * sin(2 * F)
    + 0.058793 * sin(2 * D - 2 * M) + 0.057066 * sin(2 * D - sunM - M)
    + 0.053322 * sin(2 * D + M) + 0.045758 * sin(2 * D - sunM)
    - 0.040923 * sin(sunM - M) - 0.03472 * sin(D) - 0.030383 * sin(sunM + M)
    + 0.015327 * sin(2 * D - 2 * F) - 0.012528 * sin(M + 2 * F) + 0.01098 * sin(M - 2 * F)
    + 0.010675 * sin(4 * D - M) + 0.010034 * sin(3 * M) + 0.008548 * sin(4 * D - 2 * M);
  const lat = 5.128122 * sin(F) + 0.280602 * sin(M + F) + 0.277693 * sin(M - F) + 0.173237 * sin(2 * D - F);
  const km = 385000.56 - 20905.355 * cos(M) - 3699.111 * cos(2 * D - M) - 2955.968 * cos(2 * D) - 569.925 * cos(2 * M);
  const angle = wrap(lon - sunLon);
  return { angle, lon: wrap(lon), lat, km, lit: (1 - cos(angle)) / 2 };
}

// Find the next time the Moon reaches an angle from the Sun (0 = new, 180 = full).
function nextPhase(target, from) {
  const gap = (time) => ((moonAt(new Date(time)).angle - target + 540) % 360) - 180;
  let low = from.getTime();
  while (!(gap(low) < 0 && gap(low + DAY) >= 0 && gap(low + DAY) - gap(low) < 90)) low += DAY;
  let high = low + DAY;
  while (high - low > 1000) {
    const middle = (low + high) / 2;
    if (gap(middle) < 0) low = middle; else high = middle;
  }
  return new Date(high);
}

const PHASES = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous",
  "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];

// New, quarter and full are moments, so each gets about one day around it.
function phaseName(angle) {
  const nearest = Math.round(angle / 90) % 4;
  const distance = Math.abs(((angle - nearest * 90 + 540) % 360) - 180);
  return distance < 6.5 ? PHASES[nearest * 2] : PHASES[Math.floor(angle / 90) * 2 + 1];
}

// Draw the Moon as SVG. North is up, so the lit side is on the right while it grows.
let moonCount = 0;
function moonSvg(angle, detail = true) {
  const flip = angle > 180 ? ' transform="scale(-1 1)"' : "";
  if (!detail) {
    const crescent = angle < 90 || angle > 270;
    return `<svg viewBox="-104 -104 208 208" aria-hidden="true"><circle r="100" fill="#272d56"/><path d="M0-100A100 100 0 0 1 0 100A${(Math.abs(cos(angle)) * 100).toFixed(1)} 100 0 0 ${crescent ? 0 : 1} 0-100Z"${flip} fill="#f3efe4"/></svg>`;
  }
  // Two layers: the detailed face is drawn once, and only the shadow on top changes with the date.
  const id = `m${moonCount++}`;
  return `<div class="moon-disc"><svg class="face" viewBox="-104 -104 208 208" aria-hidden="true"><defs>
      <radialGradient id="${id}g"><stop offset=".5" stop-color="#f8f5ec"/><stop offset=".85" stop-color="#e6e2d8"/><stop offset="1" stop-color="#bcb9b4"/></radialGradient>
      <filter id="${id}r" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="5" seed="7"/><feDisplacementMap in="SourceGraphic" scale="24" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.7"/></filter>
      <filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="3"/><feColorMatrix values="0 0 0 0 .32 0 0 0 0 .32 0 0 0 0 .36 1.3 0 0 0 -.56"/><feComposite in2="SourceGraphic" operator="in"/></filter>
      <filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>
      <clipPath id="${id}c"><circle r="100"/></clipPath>
    </defs><g clip-path="url(#${id}c)"><circle r="100" fill="url(#${id}g)"/>${MOON_FACE.replaceAll("ID", id)}</g></svg>
    <svg class="shade" viewBox="-104 -104 208 208" aria-hidden="true"><defs>
      <filter id="${id}s" filterUnits="userSpaceOnUse" x="-120" y="-120" width="240" height="240"><feGaussianBlur stdDeviation="2.2"/></filter>
      <clipPath id="${id}d"><circle r="100.6"/></clipPath>
    </defs><g clip-path="url(#${id}d)"><path d="${moonShade(angle)}" fill="#1c2147" opacity=".91" filter="url(#${id}s)"/></g></svg></div>`;
}

// The outline of the part in shadow. It reaches past the Moon's edge, so the blur softens only the inner line.
function moonShade(angle) {
  const side = angle > 180 ? 1 : -1;                       // the shadow is on the left while the Moon grows
  const inner = cos(angle) * 100 * (1 + .06 * cos(angle) ** 8);
  return `M0-100V-114A114 114 0 0 ${side > 0 ? 1 : 0} 0 114V100A${Math.abs(inner).toFixed(2)} 100 0 0 ${(inner > 0) === (side > 0) ? 1 : 0} 0-100Z`;
}

// The Moon's face: dark seas, bright rays from the crater Tycho, and small craters in the southern highlands.
const MOON_FACE = (() => {
  const seas = [[-34, -40, 26, 21], [17, -38, 17, 15], [32, -13, 20, 15], [59, -30, 10, 12], [56, 8, 11, 16], [33, 17, 9, 10], [-62, -4, 19, 36], [-25, 24, 19, 12], [-46, 38, 11, 10], [-10, -12, 18, 8]]
    .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join("");
  const spread = (n) => { const v = Math.abs(sin(n * 7919) * 43758.5); return v - Math.floor(v); };   // looks random, but is the same every time
  const rays = Array.from({ length: 15 }, (_, i) => {
    const turn = i * 24 + spread(i + 1) * 16, long = 38 + spread(i + 50) * 75;
    return `<path d="M-8 66l${(long * cos(turn)).toFixed(1)} ${(long * sin(turn)).toFixed(1)}"/>`;
  }).join("");
  const craters = Array.from({ length: 95 }, (_, i) => {
    const x = spread(i + 100) * 180 - 90, y = spread(i + 300) * 165 - 70, r = .8 + spread(i + 500) ** 3 * 4.2;
    if (x * x + y * y > 8300 || (y < 25 && r > 1.8)) return "";
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${Math.sqrt(1 - (x * x + y * y) / 12000).toFixed(2)} 1)"><circle r="${r.toFixed(1)}" fill="#77757a" opacity=".38"/><circle cx="${(r * .28).toFixed(1)}" cy="${(r * .28).toFixed(1)}" r="${(r * .78).toFixed(1)}" fill="#f4f1ea" opacity=".7"/></g>`;
  }).join("");
  return `<g fill="#6f6e78" opacity=".62" filter="url(#IDr)">${seas}</g><circle r="100" fill="#000" filter="url(#IDn)"/>${craters}
    <g stroke="#fffdf6" stroke-width="2.6" opacity=".6" filter="url(#IDb)">${rays}</g>
    <g fill="#fffdf6" filter="url(#IDb)"><circle cx="-8" cy="66" r="5"/><circle cx="-33" cy="-16" r="5"/><circle cx="-60" cy="-14" r="3.6"/><circle cx="-66" cy="-38" r="3.4"/></g>`;
})();

// ---------- Stars ----------
// Each star: [right ascension in hours, declination in degrees, brightness, name].
// Lower brightness numbers are brighter. "lines" join stars by their position in the list.
const CONSTELLATIONS = [
  { name: "Orion", local: "Mrigashira", text: "Three stars in a short straight row make the belt. Follow the belt down to the left and you reach Sirius, the brightest star in the night sky.",
    stars: [[5.919,7.41,.5,"Betelgeuse"],[5.419,6.35,1.6],[5.679,-1.94,1.8],[5.604,-1.2,1.7],[5.533,-.3,2.2],[5.796,-9.67,2.1],[5.242,-8.2,.1,"Rigel"]], lines: [[0,1],[0,2],[2,3],[3,4],[4,1],[2,5],[5,6],[6,4]] },
  { name: "Taurus", local: "Vrishabha", text: "Aldebaran, called Rohini in India, is the orange eye of the bull. The small tight cluster nearby is the Pleiades, or Krittika.",
    stars: [[4.599,16.51,.9,"Rohini"],[4.33,15.63,3.6],[4.477,19.18,3.5],[5.438,28.61,1.7],[5.627,21.14,3],[3.791,24.11,2.9,"Krittika"]], lines: [[0,1],[1,2],[2,3],[0,4],[1,5]] },
  { name: "Gemini", local: "Mithuna", text: "Two bright stars side by side, Castor and Pollux, are the heads of the twins.",
    stars: [[7.577,31.89,1.6,"Castor"],[7.755,28.03,1.1,"Pollux"],[7.335,21.98,3.5],[6.629,16.4,1.9],[6.732,25.13,3],[6.383,22.51,2.9]], lines: [[0,1],[0,4],[4,5],[1,2],[2,3]] },
  { name: "Canis Major", local: "Great Dog", text: "Look for Sirius first. It is the brightest star in the whole night sky, and it twinkles strongly when it is low.",
    stars: [[6.752,-16.72,-1.5,"Sirius"],[6.378,-17.96,2],[7.14,-26.39,1.8],[6.977,-28.97,1.5],[7.402,-29.3,2.4]], lines: [[0,1],[0,2],[2,3],[2,4]] },
  { name: "Auriga", local: "Charioteer", text: "A large five-sided shape in the north. Capella is its brightest star.",
    stars: [[5.278,46,.1,"Capella"],[5.992,44.95,1.9],[5.995,37.21,2.6],[5.438,28.61,1.7],[4.95,33.17,2.7]], lines: [[0,1],[1,2],[2,3],[3,4],[4,0]] },
  { name: "Leo", local: "Simha", text: "A backwards question mark forms the lion's head and mane. Regulus is the dot at the bottom.",
    stars: [[10.139,11.97,1.4,"Regulus"],[10.122,16.76,3.5],[10.333,19.84,2],[10.278,23.42,3.4],[9.764,23.77,3],[11.235,20.52,2.6],[11.818,14.57,2.1,"Denebola"],[11.237,15.43,3.3]], lines: [[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[6,7],[7,0],[5,7]] },
  { name: "Ursa Major", local: "Saptarishi", text: "Seven stars shaped like a ladle, known in India as the seven sages. The two stars at the open end of the bowl point to the Pole Star.",
    stars: [[11.062,61.75,1.8],[11.031,56.38,2.4],[11.897,53.69,2.4],[12.257,57.03,3.3],[12.9,55.96,1.8],[13.399,54.93,2.2,"Mizar"],[13.792,49.31,1.9]], lines: [[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]] },
  { name: "Boötes", local: "Herdsman", text: "A kite shape with orange Arcturus, called Swati in India, at its tail. Follow the curve of the Saptarishi handle to find it.",
    stars: [[14.261,19.18,-.05,"Swati"],[14.75,27.07,2.4],[15.258,33.31,3.5],[15.032,40.39,3.5],[14.535,38.31,3],[14.531,30.37,3.6]], lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]] },
  { name: "Virgo", local: "Kanya", text: "Spica, called Chitra in India, is the bright blue-white star. The rest of the pattern is faint.",
    stars: [[13.42,-11.16,1,"Chitra"],[13.578,-.6,3.4],[12.694,-1.45,2.7],[12.927,3.4,3.4],[13.036,10.96,2.8]], lines: [[0,2],[2,3],[3,4],[3,1],[1,0]] },
  { name: "Crux", local: "Trishanku", text: "The Southern Cross. It is small and always low in the south, so the southern half of India gets the best view.",
    stars: [[12.443,-63.1,.8],[12.795,-59.69,1.3],[12.519,-57.11,1.6],[12.252,-58.75,2.8]], lines: [[0,2],[1,3]] },
  { name: "Scorpius", local: "Vrischika", text: "One of the few patterns that looks like its name. Red Antares, called Jyeshtha in India, is the heart, and the tail curls below it.",
    stars: [[16.49,-26.43,1,"Jyeshtha"],[16.091,-19.81,2.6],[16.005,-22.62,2.3],[15.981,-26.11,2.9],[16.598,-28.22,2.8],[16.836,-34.29,2.3],[16.864,-38.05,3],[16.91,-42.36,3.6],[17.203,-43.24,3.3],[17.622,-43,1.9],[17.793,-40.13,3],[17.708,-39.03,2.4],[17.56,-37.1,1.6]], lines: [[1,2],[2,3],[2,0],[0,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12]] },
  { name: "Sagittarius", local: "Dhanu", text: "Eight stars make a teapot. The centre of our galaxy lies just beyond the spout.",
    stars: [[18.403,-34.38,1.8],[18.35,-29.83,2.7],[18.466,-25.42,2.8],[18.761,-26.99,3.2],[18.921,-26.3,2],[19.116,-27.67,3.3],[19.044,-29.88,2.6],[18.097,-30.42,3]], lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3],[6,0],[0,7],[7,1],[1,3]] },
  { name: "Lyra", local: "Harp", text: "Very bright Vega, called Abhijit in India, sits beside a small slanted box of faint stars.",
    stars: [[18.616,38.78,0,"Abhijit"],[18.746,37.61,4.3],[18.835,33.36,3.5],[18.982,32.69,3.2],[18.908,36.9,4.3]], lines: [[0,1],[1,2],[2,3],[3,4],[4,1]] },
  { name: "Cygnus", local: "Swan", text: "A large cross flying along the Milky Way. Deneb marks the tail.",
    stars: [[20.69,45.28,1.3,"Deneb"],[20.37,40.26,2.2],[20.77,33.97,2.5],[19.75,45.13,2.9],[19.512,27.96,3.1]], lines: [[0,1],[1,4],[2,1],[1,3]] },
  { name: "Aquila", local: "Eagle", text: "Altair, called Shravana in India, has a fainter star close by on each side.",
    stars: [[19.846,8.87,.8,"Shravana"],[19.771,10.61,2.7],[19.922,6.41,3.7],[19.09,13.86,3],[19.425,3.11,3.4],[20.188,-.82,3.2]], lines: [[1,0],[0,2],[1,3],[0,4],[2,5]] },
  { name: "Pegasus", local: "Winged Horse", text: "Look for a big, almost empty square. The corner star Alpheratz is shared with Andromeda.",
    stars: [[23.079,15.21,2.5],[23.063,28.08,2.4],[.14,29.09,2.1,"Alpheratz"],[.22,15.18,2.8],[21.736,9.88,2.4]], lines: [[0,1],[1,2],[2,3],[3,0],[0,4]] },
  { name: "Cassiopeia", local: "Queen", text: "Five stars in a W or M shape, low in the north.",
    stars: [[.153,59.15,2.3],[.675,56.54,2.2],[.945,60.72,2.5],[1.43,60.24,2.7],[1.907,63.67,3.4]], lines: [[0,1],[1,2],[2,3],[3,4]] },
];
const OTHER_STARS = [[7.655,5.22,.4,"Procyon"],[6.399,-52.7,-.7,"Agastya"],[1.629,-57.24,.5,"Achernar"],
  [22.961,-29.62,1.2,"Fomalhaut"],[2.53,89.26,2,"Pole Star"],[14.66,-60.83,-.3,"Alpha Centauri"],[14.064,-60.37,.6]];

// Turn a star's fixed address into height above the horizon and compass direction.
function heightAndDirection(raHours, dec, date, lat, lon) {
  const sidereal = 280.46061837 + 360.98564736629 * (julian(date) - 2451545) + lon;
  const H = sidereal - raHours * 15;
  const alt = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H)) / RAD;
  const az = wrap(Math.atan2(-cos(dec) * sin(H), sin(dec) * cos(lat) - cos(dec) * sin(lat) * cos(H)) / RAD);
  return { alt, az };
}

function moonAddress(date) {
  const { lon, lat } = moonAt(date);
  const tilt = 23.437;
  const ra = Math.atan2(sin(lon) * cos(tilt) - Math.tan(lat * RAD) * sin(tilt), cos(lon)) / RAD;
  const dec = Math.asin(sin(lat) * cos(tilt) + cos(lat) * sin(tilt) * sin(lon)) / RAD;
  return [wrap(ra) / 15, dec];
}
