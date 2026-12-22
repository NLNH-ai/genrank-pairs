(() => {
  // src/deck.mjs
  function deal(cards3, missed2 = [], random = Math.random) {
    const deck = [...cards3];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck.sort((a, b) => Number(missed2.includes(b.name)) - Number(missed2.includes(a.name)));
  }

  // src/note.mjs
  var clean = (s) => s.normalize("NFKC").toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
  function inspect(card2, line) {
    const phrase = clean(line);
    const hits = [card2.name, ...card2.terms.map((t) => t.word)].filter((s) => phrase.includes(clean(s)));
    return { hits, ok: !hits.length && phrase.length >= 6 && new Set(phrase).size >= 3 && line.length <= 80 };
  }
  function stamps(days, today) {
    const dates = new Set(days.filter((d) => Number.isInteger(d) && d <= today && d > today - 365));
    let streak = 0;
    while (dates.has(today - streak)) streak++;
    return { streak, week: Array.from({ length: 7 }, (_, i) => dates.has(today - 6 + i)), days: Array.from(dates) };
  }
  function variant(card2, focus) {
    return focus && card2.focus ? { ...card2, ...card2.focus } : card2;
  }

  // src/letters.mjs
  function koreaDay(now) {
    return Math.floor((now + 9 * 36e5) / 864e5);
  }

  // public/write.mjs
  var $ = (id) => document.getElementById(id);
  var { cards, theme, active, week } = JSON.parse($("deck").textContent);
  var link = "";
  var current = () => variant(cards[active], $("focus")?.getAttribute("aria-pressed") === "true");
  function diary(mark = false) {
    const day = koreaDay(Date.now());
    const albumKey = "jjakkung-stamps-" + theme;
    let album = [];
    try {
      const value = JSON.parse(localStorage.getItem(albumKey));
      if (Array.isArray(value)) album = value;
    } catch {
    }
    const done = new Set(cards.filter((c) => album.includes(c.name)).map((c) => c.name));
    if (mark) {
      done.add(cards[active].name);
      try {
        localStorage.setItem(albumKey, JSON.stringify([...done]));
      } catch {
      }
    }
    $("progress").textContent = done.size === cards.length ? "\uC804\uBD80 \uBD09\uC778\uD588\uC5B4\uC694!" : (theme === "film" ? "\uD55C\uAD6D \uC601\uD654" : "\uBCF4\uB4DC\uAC8C\uC784") + " \uBD09\uC778 " + done.size + " / " + cards.length + "\uC7A5";
    const next = cards.map((_, i) => (active + i + 1) % cards.length).find((i) => !done.has(cards[i].name));
    $("nextBlank").hidden = next === void 0 || next === active;
    $("nextBlank").textContent = "\uBE48 \uCE74\uB4DC\uB85C \u2192";
    $("nextBlank").href = next ? theme + "-card-" + next + ".html" : theme === "film" ? "film-card-0.html" : "games.html";
    const storage = "jjakkung-note-days";
    let days = [];
    try {
      const value = JSON.parse(localStorage.getItem(storage));
      if (Array.isArray(value)) days = value;
    } catch {
    }
    const progress = stamps(mark ? [...days, day] : days, day);
    if (mark) try {
      localStorage.setItem(storage, JSON.stringify(progress.days));
    } catch {
    }
    const index = day % cards.length;
    $("dailyLink").href = index ? theme + "-card-" + index + ".html" : theme === "film" ? "film-card-0.html" : "games.html";
    $("dailyLink").textContent = "\uC624\uB298\uC758 \uCE74\uB4DC \xB7 " + cards[index].name + " \u2197";
    $("streak").textContent = progress.streak + "\uC77C \uC5F0\uC18D";
    $("dates").replaceChildren(...progress.week.map((checked, i) => {
      const date = new Date((day - 6 + i) * 864e5).toISOString().slice(5, 10);
      const d = document.createElement("span");
      d.textContent = checked ? "\u2713" : date.slice(-2);
      d.classList.toggle("stamped", checked);
      d.setAttribute("aria-label", date + (checked ? " \uC644\uB8CC" : " \uBBF8\uC644\uB8CC"));
      return d;
    }));
  }
  diary();
  $("write").onsubmit = (e) => {
    e.preventDefault();
    const line = $("hint").value.trim();
    const { hits, ok } = inspect(current(), line);
    $("notice").textContent = ok ? "\uD1B5\uACFC! \uC624\uB298 \uB3C4\uC7A5\uC744 \uCC0D\uC5C8\uC5B4\uC694. \uCE5C\uAD6C\uC5D0\uAC8C\uB294 \uD78C\uD2B8\uB9CC \uBCF4\uC5EC\uC694." : hits.length ? "\uC774 \uB9D0\uC740 \uBC14\uAFD4 \uBCFC\uAE4C\uC694? " + hits.join(" \xB7 ") : "\uC11C\uB85C \uB2E4\uB978 \uAE00\uC790\uB97C \uC368\uC11C 6\uC790 \uC774\uC0C1\uC73C\uB85C \uC124\uBA85\uD574 \uC8FC\uC138\uC694.";
    $("sealActions").hidden = !ok;
    if (!ok) return;
    diary(true);
    const url = new URL("note.html", location.href);
    url.hash = new URLSearchParams({ w: week, set: theme, n: active, hint: line }).toString();
    if (current() !== cards[active]) url.hash += "&mode=focus";
    link = url.href;
  };
  $("hint").oninput = () => {
    $("manual").hidden = $("sealActions").hidden = true;
    const line = $("hint").value;
    const { hits } = inspect(current(), line);
    $("counter").textContent = line.length + " / 80";
    $("notice").textContent = hits.length ? "\uBC14\uAFC0 \uB9D0 \xB7 " + hits.join(" \xB7 ") : "";
    [...$("words").children].forEach((el) => el.classList.toggle("caught", hits.includes(el.textContent)));
  };
  $("previewHint").onclick = () => location.assign(link);
  $("copyHint").onclick = async () => {
    if (location.protocol === "file:") {
      $("notice").textContent = "\uACF5\uAC1C \uC0AC\uC774\uD2B8\uC5D0\uC11C \uB9C1\uD06C\uB97C \uB9CC\uB4E4\uC5B4 \uC8FC\uC138\uC694.";
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      $("notice").textContent = "\uBCF5\uC0AC\uD588\uC5B4\uC694. \uCE5C\uAD6C\uC5D0\uAC8C \uBD99\uC5EC\uB123\uC5B4 \uBCF4\uB0B4\uC138\uC694.";
    } catch {
      $("manual").hidden = false;
      $("manual").value = link;
      $("manual").select();
      $("notice").textContent = "\uC120\uD0DD\uD55C \uC8FC\uC18C\uB97C \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.";
    }
  };

  // public/health.mjs
  function monitor(byId, date, week3) {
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
        show2(!info?.count || !info.week ? "\uCE21\uC815 \uC815\uBCF4\uAC00 \uBE44\uC5B4 \uC788\uC5B4\uC694" : info.week !== week3 ? "\uB2E4\uB978 \uC8FC\uC758 \uBB38\uC81C\uC608\uC694. \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694" : reason[info.status] ?? "\uCE21\uC815 \uC0C1\uD0DC\uB97C \uC54C \uC218 \uC5C6\uC5B4\uC694");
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
  var $2 = (id) => document.getElementById(id);
  var { cards: cards2, theme: theme2, week: week2, active: active2 } = JSON.parse($2("deck").textContent);
  var card = cards2[active2];
  var key = "word-match-" + theme2;
  var saved;
  var queue;
  var team;
  var perTeam;
  var results;
  var stop;
  var until;
  var current2;
  var buttons = [...document.querySelectorAll("#tokens button")];
  var mask = 7;
  var testSentence = () => {
    const simplify = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
    const line = simplify($2("sentence").value);
    const hits = [card.name, ...card.terms.filter((_, i) => mask & 1 << i).map((t) => t.word)].filter((w) => line.includes(simplify(w)));
    $2("verdict").textContent = !line ? "\uC124\uBA85\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694." : hits.length ? "\uC557, \uC774 \uB9D0\uC744 \uC37C\uC5B4\uC694! " + hits.join(" \xB7 ") : "\uD1B5\uACFC! \uC120\uD0DD\uD55C \uAE08\uC9C0\uC5B4\uC640 \uC815\uB2F5\uC744 \uD53C\uD588\uC5B4\uC694.";
  };
  function refresh() {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", Boolean(mask & 1 << i)));
    const n = card.hits.filter((h) => h & mask).length;
    $2("coverage").textContent = n + "\uAC1C";
    [...$2("marks").children].forEach((dot, j) => dot.classList.toggle("hit", Boolean(card.hits[j] & mask)));
    $2("extra").textContent = "\uAE08\uC9C0\uC5B4\uAC00 \uC5C6\uB294 \uB2F5\uBCC0 " + (card.total - n) + "\uAC1C \xB7 \uAC19\uC740 \uB2F5\uBCC0\uC740 \uD55C \uBC88\uB9CC \uC138\uC694. \uC2E4\uC81C \uB300\uACB0\uC740 \uC138 \uB2E8\uC5B4 \uBAA8\uB450 \uAE08\uC9C0!";
    if ($2("sentence").value) testSentence();
  }
  buttons.forEach((b, i) => b.onclick = () => {
    mask ^= 1 << i;
    refresh();
  });
  if (card.focus) {
    let select = function(focus) {
      card = variant(cards2[active2], focus);
      $2("regular").setAttribute("aria-pressed", !focus);
      $2("focus").setAttribute("aria-pressed", focus);
      $2("modeLabel").textContent = focus ? "\uAD6C\uBCC4" : "\uAE30\uBCF8";
      $2("switchMode").textContent = (focus ? "\uAE30\uBCF8" : "\uAD6C\uBCC4") + " \uC870\uD569\uC73C\uB85C \uCABD\uC9C0 \uC4F0\uAE30 \u2191";
      $2("sourceLine").textContent = "GenRank.com \xB7 \uB2E4\uB978 \uB2F5\uBCC0\uACFC \uACB9\uCE68 " + card.other + " / " + card.otherTotal + " \u2198";
      buttons.forEach((b, i) => {
        const t = card.terms[i];
        b.textContent = t.word + " \xB7 " + t.count + "\uAC74";
        $2("words").children[i].textContent = t.word;
      });
      mask = 7;
      refresh();
      $2("hint").oninput();
    };
    $2("regular").onclick = () => select(false);
    $2("focus").onclick = () => select(true);
    $2("switchMode").onclick = () => {
      select(card === cards2[active2]);
      $2("cardSpace").scrollIntoView({ block: "center" });
      $2("hint").focus({ preventScroll: true });
    };
    select(new URLSearchParams(location.search).get("mode") === "focus");
  }
  $2("practice").onsubmit = (e) => {
    e.preventDefault();
    testSentence();
  };
  $2("sentence").oninput = () => {
    $2("verdict").textContent = "";
  };
  $2("paper").onclick = () => window.print();
  $2("help").onclick = () => $2("rules").showModal();
  $2("close").onclick = () => $2("rules").close();
  monitor($2, week2 + " \uC2DC\uC791 \uC8FC", week2);
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
  }
  var missed = () => cards2.filter((c) => saved?.missed?.includes(c.name));
  function showRecord() {
    $2("saved").textContent = saved ? "\uC9C0\uB09C \uB300\uACB0 " + saved.a + " : " + saved.b + " \xB7 \uB204\uC801 " + saved.rounds + "\uD310" : "";
    $2("retryMiss").hidden = !missed().length;
    $2("retryMiss").textContent = "\uC9C0\uB09C\uBC88 \uB193\uCE5C " + missed().length + "\uC7A5\uBD80\uD130 \uB3C4\uC804 \u2192";
  }
  showRecord();
  var stage = $2("round");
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
    stage.replaceChildren(...children, node("small", "\uCD9C\uCC98: GenRank.com \xB7 " + week2 + " \uC2DC\uC791 \uC8FC"));
    stage.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function close() {
    clearInterval(stop);
    document.body.classList.remove("playing");
    stage.hidden = true;
    showRecord();
    $2("begin").focus({ preventScroll: true });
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
        current2 = 0;
        draw();
      }, "start"),
      button("\uB300\uACB0 \uADF8\uB9CC\uB450\uAE30", close)
    );
  }
  function start(retry) {
    queue = deal(cards2, retry ? saved.missed : []);
    perTeam = Math.floor(queue.length / 2);
    team = 0;
    results = [[], []];
    document.body.classList.add("playing");
    stage.hidden = false;
    handover();
  }
  $2("begin").onclick = () => start(false);
  $2("retryMiss").onclick = () => start(true);
  function tick() {
    const remaining = Math.ceil((until - Date.now()) / 1e3);
    if (remaining <= 0) {
      finish();
      return;
    }
    $2("seconds").textContent = remaining + "\uCD08";
  }
  function draw() {
    const item = queue[team * perTeam + current2];
    const heading = node("div", teamName() + " \xB7 " + (current2 + 1) + " / " + perTeam, "heading");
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
        if (++current2 === perTeam) finish();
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
      sheets.forEach((el, i) => el.hidden = !failures.some((f) => f.name === cards2[i].name));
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
