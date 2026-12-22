// Sky map page: work out where each star is for a city, date and time, then draw it.
const $ = (id) => document.getElementById(id);
const CITIES = { Coimbatore: [11.02, 76.96], Bengaluru: [12.97, 77.59], Chennai: [13.08, 80.27], Delhi: [28.61, 77.21],
  Hyderabad: [17.39, 78.49], Kochi: [9.93, 76.27], Kolkata: [22.57, 88.36], Mumbai: [19.08, 72.88] };
let picked = "";

$("city").innerHTML = Object.keys(CITIES).map((name) => `<option>${name}</option>`).join("");
const indiaNow = new Date(Date.now() + 5.5 * 3600000);
if (indiaNow.getUTCHours() < 5) indiaNow.setTime(indiaNow.getTime() - DAY);   // after midnight, stay on last evening
$("day").value = indiaNow.toISOString().slice(0, 10);

// Straight up is the centre. East is on the left because you are looking up, not down at a map.
function place({ alt, az }) {
  const r = (90 - alt) / 90 * 280;
  return [300 - r * sin(az), 300 - r * cos(az)];
}

const dot = (x, y, mag) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(1.2, 4.6 - mag * .95).toFixed(1)}" fill="#f3efe4"/>`;
const label = (x, y, text) => {
  const left = x > 430;
  return `<text class="label" x="${(x + (left ? -9 : 9)).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${left ? "end" : "start"}">${text}</text>`;
};

function draw() {
  if (!$("day").value || !$("day").checkValidity()) return;
  const [lat, lon] = CITIES[$("city").value];
  const hour = Number($("hour").value);
  const date = new Date(new Date(`${$("day").value}T00:00:00+05:30`).getTime() + hour * 3600000);
  const time = date.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
  $("time").textContent = hour >= 24 ? `${time}, next morning` : time;
  $("hour").setAttribute("aria-valuetext", $("time").textContent);

  const find = (star) => heightAndDirection(star[0], star[1], date, lat, lon);
  const up = [];
  let art = "";
  for (const item of CONSTELLATIONS) {
    const spots = item.stars.map(find);
    if (spots.filter((s) => s.alt > 0).length * 2 < spots.length) continue;
    up.push(item);
    const xy = spots.map(place);
    const lines = item.lines.filter(([a, b]) => spots[a].alt > 0 && spots[b].alt > 0)
      .map(([a, b]) => ["", ' class="hit"'].map((c) => `<line${c} x1="${xy[a][0]}" y1="${xy[a][1]}" x2="${xy[b][0]}" y2="${xy[b][1]}"/>`).join("")).join("");
    const stars = item.stars.map((s, i) => spots[i].alt > 0 ? dot(...xy[i], s[2]) + (s[3] && (s[2] < 1.2 || item.name === picked) ? label(...xy[i], s[3]) : "") : "").join("");
    art += `<g class="group${item.name === picked ? " on" : ""}" data-name="${item.name}"><title>${item.name}</title>${lines}${stars}</g>`;
  }
  for (const star of OTHER_STARS) {
    const spot = find(star);
    if (spot.alt > 0) art += dot(...place(spot), star[2]) + (star[3] ? label(...place(spot), star[3]) : "");
  }
  const moonSpot = find(moonAddress(date));
  if (moonSpot.alt > 0) {
    const [x, y] = place(moonSpot);
    art += `<svg x="${x - 14}" y="${y - 14}" width="28" height="28" viewBox="0 0 28 28">${moonSvg(moonAt(date).angle, false).replace("<svg", '<svg width="28" height="28"')}</svg>${label(x + (x > 430 ? -8 : 8), y, "Moon")}`;
  }

  const ticks = Array.from({ length: 72 }, (_, i) => `<line x1="300" y1="${i % 6 ? 15 : 10}" x2="300" y2="20" transform="rotate(${i * 5} 300 300)"/>`).join("");
  $("map").innerHTML = `<svg viewBox="-26 -26 652 652" role="img" aria-label="Star map for ${$("city").value} at ${$("time").textContent}">
    <defs><radialGradient id="dome"><stop offset="0" stop-color="#080a1a"/><stop offset=".7" stop-color="#0d1027"/><stop offset="1" stop-color="#20264f"/></radialGradient></defs>
    <circle cx="300" cy="300" r="280" fill="url(#dome)"/><g class="ring"><circle cx="300" cy="300" r="93.3"/><circle cx="300" cy="300" r="186.7"/><path d="M300 20V580M20 300H580"/></g>
    <g class="ticks" fill="none">${ticks}<circle cx="300" cy="300" r="280"/><circle cx="300" cy="300" r="290"/></g>${art}
    <g class="way" text-anchor="middle"><text class="way" x="300" y="-3">North</text><text class="way" x="300" y="615">South</text>
    <text class="way" transform="translate(-3 300) rotate(-90)">East</text><text class="way" transform="translate(603 300) rotate(90)">West</text></g></svg>`;

  if (!up.some((c) => c.name === picked)) picked = "";
  $("list").replaceChildren(...up.map((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.name;
    button.setAttribute("aria-pressed", item.name === picked);
    button.onclick = () => { pick(item.name); [...$("list").children].find((b) => b.textContent === item.name)?.focus(); };
    return button;
  }));
  const item = CONSTELLATIONS.find((c) => c.name === picked);
  $("about").innerHTML = item ? `<h2>${item.name} <small>(${item.local})</small></h2><p>${item.text}</p>`
    : "<p>Choose a star pattern on the map or in the list to see how to find it.</p>";
}

function pick(name) { picked = picked === name ? "" : name; draw(); }
$("map").onclick = (e) => { const group = e.target.closest(".group"); if (group) pick(group.dataset.name); };
["city", "day", "hour"].forEach((id) => { $(id).oninput = draw; });
draw();
