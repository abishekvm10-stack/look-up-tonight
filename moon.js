// Moon page: a slider, a date box and a month of small moons all show the same chosen day.
const $ = (id) => document.getElementById(id);
const INDIA = { timeZone: "Asia/Kolkata" };
const dayText = (date) => date.toLocaleDateString("en-CA", INDIA);           // 2026-12-22
const ninePm = (text) => new Date(`${text}T21:00:00+05:30`);
const moment = (date) => date.toLocaleString("en-IN", { ...INDIA, day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

const today = dayText(new Date());
let chosen = today;

function drawMonth() {
  const [year, month] = chosen.split("-").map(Number);
  const days = new Date(year, month, 0).getDate();
  $("month-name").textContent = ninePm(chosen).toLocaleDateString("en-IN", { ...INDIA, month: "long", year: "numeric" });
  $("calendar").style.setProperty("--start", new Date(year, month - 1, 1).getDay() + 1);
  $("calendar").replaceChildren(...Array.from({ length: days }, (_, i) => {
    const text = `${chosen.slice(0, 8)}${String(i + 1).padStart(2, "0")}`;
    const { angle } = moonAt(ninePm(text));
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.day = text;
    button.innerHTML = `${moonSvg(angle, false)}${i + 1}`;
    button.setAttribute("aria-label", `${i + 1}: ${phaseName(angle)}`);
    button.onclick = () => { show(text); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    return button;
  }));
}

// Draw the big Moon once, then glide its shadow to the new angle so sliding looks smooth.
let shown, gliding;
function turnTo(angle) {
  if (shown === undefined) { shown = angle; $("moon").innerHTML = moonSvg(angle); return; }
  cancelAnimationFrame(gliding);
  const shade = $("moon").querySelector(".shade path");
  const from = shown, turn = ((angle - from + 540) % 360) - 180, begin = performance.now();
  const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 180;
  const frame = (now) => {
    const part = time ? Math.min(1, Math.max(0, (now - begin) / time)) : 1;
    shown = part === 1 ? angle : (from + turn * (1 - (1 - part) ** 2) + 360) % 360;
    shade.setAttribute("d", moonShade(shown));
    if (part < 1) gliding = requestAnimationFrame(frame);
  };
  gliding = requestAnimationFrame(frame);
}

function show(text) {
  const newMonth = text.slice(0, 7) !== chosen.slice(0, 7) || !$("calendar").children.length;
  chosen = text;
  const date = ninePm(text);
  const moon = moonAt(date);
  turnTo(moon.angle);
  $("phase").textContent = phaseName(moon.angle);
  const day = date.toLocaleDateString("en-IN", { ...INDIA, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  $("summary").textContent = `${text === today ? "Tonight" : day} at 9 pm in India, ${Math.round(moon.lit * 100)}% of the Moon's face is lit.`;
  $("full").textContent = moment(nextPhase(180, date));
  $("new").textContent = moment(nextPhase(0, date));
  $("km").textContent = `${(Math.round(moon.km / 100) * 100).toLocaleString("en-IN")} km`;
  $("date").value = text;
  $("slider").value = Math.round((date - ninePm(today)) / DAY);
  $("slider").setAttribute("aria-valuetext", day);
  if (newMonth) drawMonth();
  document.querySelectorAll("#calendar button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.day === text));
}

$("slider").oninput = (e) => show(dayText(new Date(ninePm(today).getTime() + e.target.value * DAY)));
$("date").onchange = (e) => { if (e.target.value && e.target.checkValidity()) show(e.target.value); };
$("today").onclick = () => show(today);
show(today);
