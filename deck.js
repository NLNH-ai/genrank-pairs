(() => {
  // src/deck.mjs
  function deal(cards2, missed2 = [], random = Math.random) {
    const deck = [...cards2];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck.sort((a, b) => Number(missed2.includes(b.name)) - Number(missed2.includes(a.name)));
  }

  // public/health.mjs
  function monitor(byId, date, week2) {
    async function checkMeasurement() {
      const panel = byId("health"), retry = byId("retry");
      const show2 = (message) => {
        panel.hidden = !message;
        panel.querySelector("span").textContent = message ? message + " \xB7 " + date + " \uBB38\uC81C\uB85C \uACC4\uC18D\uD560 \uC218 \uC788\uC5B4\uC694." : "";
      };
      retry.disabled = true;
      const controller = new AbortController();
      const slow = setTimeout(() => show2("\uCE21\uC815 \uC815\uBCF4 \uD655\uC778\uC774 \uB2A6\uC5B4\uC838\uC694"), 1500);
      const timeout = setTimeout(() => controller.abort(), 6500);
      try {
        const response = await fetch("measurement.txt", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw Error();
        const info = await response.json();
        const reason = { ok: "", empty: "GenRank \uC0C8 \uCE21\uC815 \uACB0\uACFC\uAC00 \uC5C6\uC5B4\uC694", slow: "GenRank \uC751\uB2F5\uC774 \uB2A6\uC5B4 \uC774\uC804 \uD310\uC744 \uC5F4\uC5C8\uC5B4\uC694", failed: "GenRank \uAC31\uC2E0\uC5D0 \uC2E4\uD328\uD588\uC5B4\uC694" };
        show2(!info?.count || !info.week ? "\uCE21\uC815 \uC815\uBCF4\uAC00 \uBE44\uC5B4 \uC788\uC5B4\uC694" : info.week !== week2 ? "\uB2E4\uB978 \uC8FC\uC758 \uBB38\uC81C\uC608\uC694. \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694" : reason[info.status] ?? "\uCE21\uC815 \uC0C1\uD0DC\uB97C \uC54C \uC218 \uC5C6\uC5B4\uC694");
      } catch {
        show2("\uCE21\uC815 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC5B4\uC694");
      } finally {
        clearTimeout(slow);
        clearTimeout(timeout);
        retry.disabled = false;
      }
    }
    byId("retry").onclick = checkMeasurement;
    if (location.protocol !== "file:") checkMeasurement();
  }

  // public/deck.mjs
  var $ = (id) => document.getElementById(id);
  var { cards, theme, week, active } = JSON.parse($("deck").textContent);
  var card = cards[active];
  var key = "word-match-" + theme;
  var saved;
  var queue;
  var team;
  var perTeam;
  var results;
  var stop;
  var until;
  var current;
  var buttons = [...document.querySelectorAll("#tokens button")];
  var mask = 7;
  var testSentence = () => {
    const simplify = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
    const line = simplify($("sentence").value);
    const hits = [card.name, ...card.terms.filter((_, i) => mask & 1 << i).map((t) => t.word)].filter((w) => line.includes(simplify(w)));
    $("verdict").textContent = !line ? "\uC124\uBA85\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694." : hits.length ? "\uC557, \uC774 \uB9D0\uC744 \uC37C\uC5B4\uC694! " + hits.join(" \xB7 ") : "\uD1B5\uACFC! \uC120\uD0DD\uD55C \uAE08\uC9C0\uC5B4\uC640 \uC815\uB2F5\uC744 \uD53C\uD588\uC5B4\uC694.";
  };
  buttons.forEach((b, i) => b.onclick = () => {
    mask ^= 1 << i;
    b.setAttribute("aria-pressed", Boolean(mask & 1 << i));
    const n = card.hits.filter((h) => h & mask).length;
    $("coverage").textContent = n + "\uAC1C";
    [...$("marks").children].forEach((dot, j) => dot.classList.toggle("hit", Boolean(card.hits[j] & mask)));
    $("extra").textContent = "\uAE08\uC9C0\uC5B4\uAC00 \uC5C6\uB294 \uB2F5\uBCC0 " + (card.total - n) + "\uAC1C \xB7 \uAC19\uC740 \uB2F5\uBCC0\uC740 \uD55C \uBC88\uB9CC \uC138\uC694. \uC2E4\uC81C \uB300\uACB0\uC740 \uC138 \uB2E8\uC5B4 \uBAA8\uB450 \uAE08\uC9C0!";
    if ($("sentence").value) testSentence();
  });
  $("practice").onsubmit = (e) => {
    e.preventDefault();
    testSentence();
  };
  $("sentence").oninput = () => {
    $("verdict").textContent = "";
  };
  $("paper").onclick = () => window.print();
  $("help").onclick = () => $("rules").showModal();
  $("close").onclick = () => $("rules").close();
  monitor($, week + " \uC2DC\uC791 \uC8FC", week);
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
  }
  var missed = () => cards.filter((c) => saved?.missed?.includes(c.name));
  function showRecord() {
    $("saved").textContent = saved ? "\uC9C0\uB09C \uB300\uACB0 " + saved.a + " : " + saved.b + " \xB7 \uB204\uC801 " + saved.rounds + "\uD310" : "";
    $("retryMiss").hidden = !missed().length;
    $("retryMiss").textContent = "\uC9C0\uB09C\uBC88 \uB193\uCE5C " + missed().length + "\uC7A5\uBD80\uD130 \uB3C4\uC804 \u2192";
  }
  showRecord();
  var stage = $("round");
  function node(tag, message, className = "") {
    const item = document.createElement(tag);
    item.textContent = message;
    item.className = className;
    return item;
  }
  function button(label, click, className = "") {
    const btn = node("button", label, className);
    btn.onclick = click;
    return btn;
  }
  function show(...children) {
    stage.replaceChildren(...children, node("small", "\uCD9C\uCC98: GenRank.com \xB7 " + week + " \uC2DC\uC791 \uC8FC"));
    stage.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function close() {
    clearInterval(stop);
    document.body.classList.remove("playing");
    stage.hidden = true;
    showRecord();
    $("begin").focus({ preventScroll: true });
  }
  var teamName = () => team ? "\uD30C\uB791 \uD300" : "\uBE68\uAC15 \uD300";
  function handover() {
    show(
      node("div", teamName() + " \uCC28\uB840", "badge"),
      node("h2", "\uC124\uBA85\uC790\uB9CC \uBCF4\uC138\uC694!"),
      node("p", "\uCE5C\uAD6C\uAC00 \uC815\uB2F5\uC744 \uB9DE\uD788\uBA74 1\uC810. \uAE08\uC9C0\uC5B4\uB97C \uB9D0\uD558\uAC70\uB098 \uB118\uAE30\uBA74 0\uC810\uC774\uC5D0\uC694. 60\uCD08 \uC548\uC5D0 " + perTeam + "\uC7A5\uC5D0 \uB3C4\uC804\uD558\uC138\uC694."),
      button("\uC900\uBE44 \uC644\uB8CC \xB7 60\uCD08 \uC2DC\uC791", () => {
        until = Date.now() + 6e4;
        stop = setInterval(tick, 200);
        current = 0;
        draw();
      }, "start"),
      button("\uB300\uACB0 \uADF8\uB9CC\uB450\uAE30", close)
    );
  }
  function start(retry) {
    queue = deal(cards, retry ? saved.missed : []);
    perTeam = Math.floor(queue.length / 2);
    team = 0;
    results = [[], []];
    document.body.classList.add("playing");
    stage.hidden = false;
    handover();
  }
  $("begin").onclick = () => start(false);
  $("retryMiss").onclick = () => start(true);
  function tick() {
    const remaining = Math.ceil((until - Date.now()) / 1e3);
    if (remaining <= 0) {
      finish();
      return;
    }
    $("seconds").textContent = remaining + "\uCD08";
  }
  function draw() {
    const item = queue[team * perTeam + current];
    const heading = node("div", teamName() + " \xB7 " + (current + 1) + " / " + perTeam, "heading");
    const clock = node("b", "");
    clock.id = "seconds";
    heading.append(clock);
    const box = node("div", "", "card");
    box.append(node("div", "\uC124\uBA85\uD560 \uB9D0", "label"), node("h2", item.name), node("div", "\uAE08\uC9C0\uC5B4", "ban"), ...item.terms.map((t) => node("div", "\xD7 " + t.word, "word")));
    const controls = node("div", "", "judge");
    for (const label of ["\uB118\uAE30\uAE30", "\uAE08\uC9C0\uC5B4", "\uC815\uB2F5"]) {
      controls.append(button(label, () => {
        if (Date.now() >= until) {
          finish();
          return;
        }
        results[team].push({ name: item.name, label });
        if (++current === perTeam) finish();
        else draw();
      }));
    }
    show(heading, box, controls);
    tick();
  }
  function finish() {
    clearInterval(stop);
    if (!team) {
      team = 1;
      handover();
      return;
    }
    const [a, b] = results.map((list) => list.filter((r) => r.label === "\uC815\uB2F5").length);
    const failures = results.flat().filter((r) => r.label !== "\uC815\uB2F5");
    const review = button("\uB193\uCE5C \uCE74\uB4DC\uB9CC A4 \uC778\uC1C4", () => {
      const sheets = [...document.querySelectorAll("#sheet section")];
      sheets.forEach((el, i) => el.hidden = !failures.some((f) => f.name === cards[i].name));
      window.print();
      sheets.forEach((el) => el.hidden = false);
    });
    review.hidden = !failures.length;
    saved = { a, b, missed: failures.map((f) => f.name), rounds: (saved?.rounds || 0) + 1 };
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
    }
    const next = failures.length ? button("\uB193\uCE5C \uCE74\uB4DC\uBD80\uD130 \uC7AC\uB300\uACB0", () => start(true), "start") : button("\uB2E4\uC2DC \uC11E\uACE0 \uD55C \uD310 \uB354", () => start(false), "start");
    show(
      node("div", "\uBE68\uAC15 " + a + " : " + b + " \uD30C\uB791", "badge"),
      node("h2", a === b ? "\uBB34\uC2B9\uBD80!" : a > b ? "\uBE68\uAC15 \uD300 \uC2B9\uB9AC!" : "\uD30C\uB791 \uD300 \uC2B9\uB9AC!"),
      node("p", failures.length ? "\uB2E4\uC2DC \uC5F0\uC2B5\uD560 \uB9D0 \xB7 " + saved.missed.join(", ") : "\uB118\uAE30\uAC70\uB098 \uAE08\uC9C0\uC5B4\uB97C \uC4F4 \uCE74\uB4DC\uAC00 \uC5C6\uC5B4\uC694."),
      next,
      review,
      button("\uCE74\uB4DC \uACE0\uB974\uAE30\uB85C \uB3CC\uC544\uAC00\uAE30", close)
    );
  }
})();
