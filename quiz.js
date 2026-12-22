// Quiz page: eight questions drawn from the same Moon and star data as the other pages.
const $ = (id) => document.getElementById(id);
const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
const options = (right, all) => shuffle([right, ...shuffle(all.filter((x) => x !== right)).slice(0, 3)]);

// Draw one constellation on its own, scaled to fit the box.
function pattern({ stars, lines }) {
  const middle = stars[0][0];
  const turn = (h) => ((h - middle + 36) % 24) - 12;
  const points = stars.map(([ra, dec]) => [-turn(ra) * 15 * cos(stars[0][1]), -dec]);
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const mid = (list) => (Math.max(...list) + Math.min(...list)) / 2;
  const at = points.map(([x, y]) => [150 + (x - mid(xs)) / size * 230, 150 + (y - mid(ys)) / size * 230]);
  return `<svg viewBox="0 0 300 300" role="img" aria-label="A star pattern"><rect width="300" height="300" rx="8" fill="#071822"/>
    ${lines.map(([a, b]) => `<line x1="${at[a][0]}" y1="${at[a][1]}" x2="${at[b][0]}" y2="${at[b][1]}" stroke="#4d7489" stroke-width="1.5"/>`).join("")}
    ${at.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${Math.max(2.2, 7 - stars[i][2] * 1.3)}" fill="#f6ebcd"/>`).join("")}</svg>`;
}

const phaseHelp = {
  "New moon": "The lit side faces away from us, so the Moon looks dark.",
  "Waxing crescent": "Less than half is lit, on the right, and it is growing.",
  "First quarter": "The right half is lit, one week after new moon.",
  "Waxing gibbous": "More than half is lit, on the right, and it is growing.",
  "Full moon": "The whole face is lit.",
  "Waning gibbous": "More than half is lit, on the left, and it is shrinking.",
  "Last quarter": "The left half is lit, one week before new moon.",
  "Waning crescent": "Less than half is lit, on the left, and it is shrinking.",
};
const middles = [0, 50, 90, 130, 180, 230, 270, 310];
let questions, number, score;

function start() {
  const moons = shuffle(PHASES).slice(0, 4).map((name) => ({ ask: "Which phase is this?", picture: moonSvg(middles[PHASES.indexOf(name)]), right: name, options: options(name, PHASES), help: phaseHelp[name] }));
  const stars = shuffle(CONSTELLATIONS).slice(0, 4).map((c) => ({ ask: "Which star pattern is this?", picture: pattern(c), right: c.name, options: options(c.name, CONSTELLATIONS.map((x) => x.name)), help: c.text }));
  questions = shuffle([...moons, ...stars]);
  number = score = 0;
  ask();
}

function ask() {
  const q = questions[number];
  $("progress").textContent = `Question ${number + 1} of ${questions.length}. North is at the top.`;
  $("question").textContent = q.ask;
  $("picture").innerHTML = q.picture;
  $("result").textContent = "";
  $("next").hidden = true;
  $("answers").replaceChildren(...q.options.map((text) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.onclick = () => answer(button, q);
    return button;
  }));
}

function answer(button, q) {
  const correct = button.textContent === q.right;
  if (correct) score++; else button.classList.add("wrong");
  [...$("answers").children].forEach((b) => { b.disabled = true; if (b.textContent === q.right) b.classList.add("right"); });
  $("result").textContent = `${correct ? "Correct." : `It is ${q.right}.`} ${q.help}`;
  $("next").textContent = number + 1 < questions.length ? "Next question" : "See your score";
  $("next").hidden = false;
  $("next").focus();
}

$("next").onclick = () => {
  if (number >= questions.length) return start();
  if (++number < questions.length) return ask();
  $("progress").textContent = "Finished";
  $("question").textContent = `You got ${score} of ${questions.length}`;
  $("picture").innerHTML = $("result").textContent = "";
  $("answers").replaceChildren();
  $("next").textContent = "Play again";
};
start();
