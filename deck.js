(() => {
  // src/deck.mjs
  function tally(card2, mode = "regular") {
    return card2.folds.reduce((sum, f) => ({ hit: sum.hit + f[mode], total: sum.total + f.total }), { hit: 0, total: 0 });
  }
  function deal(cards4, missed2 = [], random = Math.random) {
    const deck = [...cards4];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck.sort((a, b) => Number(missed2.includes(b.name)) - Number(missed2.includes(a.name)));
  }

  // src/relay.mjs
  var valid = (word) => typeof word === "string" && /^[가-힣]{2,4}$/.test(word) && new Set(word).size > 1;
  var compact = (s) => s.normalize("NFKC").toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
  function available(card2, word) {
    if (!valid(word) || !card2?.name || !Array.isArray(card2.terms)) return false;
    const terms = [...card2.terms, ...card2.focus?.terms ?? []];
    return [card2.name, ...terms.map((t) => t.word)].every((value) => {
      const other = compact(value);
      return !other.includes(word) && !word.includes(other);
    });
  }
  function chooseReply(cards4, index, text) {
    if (!Array.isArray(cards4) || !Number.isInteger(index) || !cards4[index] || typeof text !== "string" || text.length > 80) return null;
    const normalized = text.normalize("NFKC");
    let best = null, rate = 0;
    for (let step = 1; step < cards4.length; step++) {
      const next = (index + step) % cards4.length;
      const card2 = cards4[next];
      if (card2?.name === cards4[index].name) continue;
      for (const { word, count } of card2?.echoes ?? []) {
        if (normalized.includes(word) && available(card2, word) && count / card2.total > rate) {
          rate = count / card2.total;
          best = { index: next, word };
        }
      }
    }
    if (best) return best;
    const tokens = normalized.match(/[가-힣]{2,}/g) ?? [];
    for (const token of tokens) {
      const word = token.replace(/^(.{2,}?)(?:에서|에게|으로|처럼|까지|부터|의|을|를|이|가|은|는|에|와|과|도|로)$/, "$1").slice(0, 4);
      if (!valid(word)) continue;
      for (let step = 1; step < cards4.length; step++) {
        const next = (index + step) % cards4.length;
        if (cards4[next]?.name !== cards4[index].name && available(cards4[next], word)) return { index: next, word };
      }
    }
    return null;
  }
  function readRelay(params2, card2) {
    const words = params2.getAll("ban"), depths = params2.getAll("depth");
    if (!words.length && !depths.length) return { word: "", depth: 1 };
    if (words.length !== 1 || depths.length !== 1 || !/^(?:[2-9]|[1-9]\d)$/.test(depths[0]) || !available(card2, words[0])) return null;
    return { word: words[0], depth: Number(depths[0]) };
  }
  function relayCard(card2, word) {
    return available(card2, word) ? { ...card2, terms: [...card2.terms, { word }] } : card2;
  }

  // src/note.mjs
  var clean = (s) => s.normalize("NFKC").toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
  function cardFile(theme4, index) {
    return index ? theme4 + "-card-" + index + ".html" : theme4 === "film" ? "index.html" : "games.html";
  }
  function inspect(card2, line) {
    const phrase = clean(line);
    const hits = [card2.name, ...card2.terms.map((t) => t.word)].filter((s) => phrase.includes(clean(s)));
    return { hits, ok: !hits.length && phrase.length >= 6 && new Set(phrase).size >= 3 && line.length <= 80 };
  }
  function stamps(days, today) {
    const dates = new Set(days.filter((d) => Number.isInteger(d) && d <= today && d > today - 365));
    let streak = 0;
    const last = dates.has(today) ? today : today - 1;
    while (dates.has(last - streak)) streak++;
    return { streak, week: Array.from({ length: 7 }, (_, i) => dates.has(today - 6 + i)), days: Array.from(dates) };
  }
  function variant(card2, focus2) {
    return focus2 && card2.focus ? { ...card2, ...card2.focus } : card2;
  }

  // src/game.mjs
  function pairings([a, ...rest]) {
    if (a === void 0) return [[]];
    return rest.flatMap((b) => pairings(rest.filter((n) => n !== b)).map((tail) => [[a, b], ...tail]));
  }
  var options = pairings([0, 1, 2, 3, 4, 5]);

  // src/api.mjs
  var categories = {
    food: ["\uC678\uC2DD \uBE0C\uB79C\uB4DC", "services-restaurant-brands"],
    film: ["\uD55C\uAD6D \uC601\uD654", "content-film-korean"],
    play: ["\uBCF4\uB4DC\uAC8C\uC784", "products-baby-boardgames"]
  };

  // src/letters.mjs
  function koreaDay(now) {
    return Math.floor((now + 9 * 36e5) / 864e5);
  }

  // src/daily.mjs
  function dailyPair(day, sizes2 = { film: 11, play: 10 }) {
    if (!Number.isSafeInteger(day)) throw new RangeError("\uB0A0\uC9DC\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
    function index(size) {
      if (!Number.isSafeInteger(size) || size < 1) throw new RangeError("\uCE74\uB4DC \uC218\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
      const offset = day % size;
      return offset < 0 ? size + offset : offset || 0;
    }
    return { film: index(sizes2?.film), play: index(sizes2?.play) };
  }
  function mission(days, today, mark = "") {
    if (!Number.isSafeInteger(today)) throw new RangeError("\uB0A0\uC9DC\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
    const log = /* @__PURE__ */ new Map();
    const stamp = (day) => log.get(day) ?? { day, film: false, play: false };
    for (const entry of Array.isArray(days) ? days : []) {
      const { day, film: film2, play: play2 } = entry ?? {};
      if (!Number.isSafeInteger(day) || day <= today - 365 || day > today) continue;
      if (typeof film2 !== "boolean" || typeof play2 !== "boolean" || !film2 && !play2) continue;
      const previous = stamp(day);
      log.set(day, { day, film: previous.film || film2, play: previous.play || play2 });
    }
    if (mark === "film" || mark === "play") log.set(today, { ...stamp(today), [mark]: true });
    const week3 = Array.from({ length: 7 }, (_, i) => stamp(today - 6 + i));
    const { film, play } = week3[6];
    const complete = film && play;
    const count = Number(film) + Number(play);
    let streak = 0;
    for (let day = complete ? today : today - 1; log.get(day)?.film && log.get(day).play; day--) streak++;
    return { days: [...log.values()].sort((a, b) => a.day - b.day), week: week3, streak, complete, count };
  }

  // src/encore.mjs
  function souvenir(theme4, titles, day) {
    if (!["film", "play"].includes(theme4) || !Number.isSafeInteger(day) || !Array.isArray(titles) || titles.length !== 3) return null;
    if (titles.some((name, i) => typeof name !== "string" || !name.trim() || name.length > 80 || name === titles[i + 1])) return null;
    return { theme: theme4, titles, day };
  }
  function encore(record, roster2, today) {
    if (!record || !Number.isSafeInteger(today) || record.day !== today - 1) return null;
    const { theme: theme4, titles, day } = record;
    if (!souvenir(theme4, titles, day)) return null;
    const choices = roster2[theme4]?.filter((n) => !titles.includes(n));
    if (!choices || choices.length < 2 || titles.some((n) => !roster2[theme4].includes(n))) return null;
    const start2 = Math.abs(today) % choices.length;
    const options2 = [choices[start2], choices[(start2 + 1) % choices.length]];
    options2.splice(Math.abs(today) % 3, 0, titles[1]);
    return { theme: theme4, options: options2, titles };
  }

  // public/album.mjs
  var $ = (id) => document.getElementById(id);
  var { cards, theme, active, roster } = JSON.parse($("deck").textContent);
  var sizes = { film: roster.film.length, play: roster.play.length };
  var ledger = "jjakkung-pairs";
  var historyKey = "jjakkung-note-days";
  var albumKey = "jjakkung-stamps-" + theme;
  var dayNow = () => koreaDay(Date.now());
  var dateText = (day) => new Date(day * 864e5).toISOString().slice(0, 10);
  var designs = ["\uC5F0\uD544", "\uC9C0\uC6B0\uAC1C", "\uAF43", "\uBB3C\uAC10", "\uBCC4", "\uACF5\uCC45", "\uD3B8\uC9C0"];
  var symbol = (day) => $("stampArt").content.children[day % 7].cloneNode(true);
  var memory = /* @__PURE__ */ new Map();
  var available2 = true;
  var renderedDay;
  function fallback() {
    available2 = false;
    $("storageTip").textContent = "\uC800\uC7A5 \uACF5\uAC04\uC744 \uC4F8 \uC218 \uC5C6\uC5B4\uC694. \uD398\uC774\uC9C0\uB97C \uB5A0\uB098\uBA74 \uC0C8 \uAE30\uB85D\uC774 \uC0AC\uB77C\uC9C8 \uC218 \uC788\uC5B4\uC694.";
  }
  function load(key2) {
    if (!available2) return memory.get(key2) || [];
    try {
      const records = JSON.parse(localStorage.getItem(key2));
      const list = Array.isArray(records) ? records : [];
      memory.set(key2, list);
      return list;
    } catch (err) {
      if (!(err instanceof SyntaxError)) fallback();
      return [];
    }
  }
  function save(key2, value) {
    memory.set(key2, value);
    try {
      localStorage.setItem(key2, JSON.stringify(value));
    } catch {
      fallback();
    }
  }
  function blanks(mark) {
    const names = load(albumKey);
    const done = new Set(cards.filter((c) => names.includes(c.name)).map((c) => c.name));
    if (mark) {
      done.add(cards[active].name);
      save(albumKey, [...done]);
    }
    $("progress").textContent = done.size === cards.length ? "\uC804\uBD80 \uBD09\uC778\uD588\uC5B4\uC694!" : (theme === "film" ? "\uD55C\uAD6D \uC601\uD654" : "\uBCF4\uB4DC\uAC8C\uC784") + " \uBD09\uC778 " + done.size + " / " + cards.length + "\uC7A5";
    const next = cards.map((_, i) => (active + i + 1) % cards.length).find((i) => !done.has(cards[i].name));
    $("nextBlank").hidden = next === void 0 || next === active;
    $("nextBlank").textContent = "\uBE48 \uCE74\uB4DC\uB85C \u2192";
    $("nextBlank").href = cardFile(theme, next);
  }
  function drawWeek(week3, progress) {
    $("streak").textContent = progress.streak + "\uC77C \uC5F0\uC18D";
    $("dates").replaceChildren(...week3.map(({ day, film, play }, i) => {
      const stamp = document.createElement("span");
      const date = dateText(day);
      const complete = film && play;
      stamp.textContent = date.slice(-2);
      stamp.classList.toggle("stamped", progress.week[i]);
      stamp.classList.toggle("earned", complete);
      if (complete) stamp.append(symbol(day));
      stamp.setAttribute("aria-label", date + (complete ? " " + designs[day % 7] + " \uC6B0\uD45C" : progress.week[i] ? " \uCABD\uC9C0 \uBD09\uC778" : " \uBBF8\uC644\uB8CC"));
      return stamp;
    }));
  }
  function lastNight(day) {
    const box = $("encore");
    box.hidden = true;
    if (active !== 0 || location.hash) return;
    try {
      if (localStorage.getItem("reel-done") === String(day)) return;
      const round = encore(JSON.parse(localStorage.getItem("reel-" + (day - 1) % 2)), roster, day);
      if (!round) return;
      const heading = document.createElement("h2"), strip2 = document.createElement("p");
      const choices = document.createElement("div"), feedback = document.createElement("span");
      const [first, answer, last] = round.titles;
      heading.textContent = "\uC5B4\uC81C \uB450 \uBC88\uC9F8\uB85C \uB9DE\uD78C \uC81C\uBAA9\uC740?";
      strip2.textContent = first + "  /  \uFF1F  /  " + last;
      feedback.setAttribute("role", "status");
      for (const name of round.options) {
        const b = document.createElement("button");
        b.textContent = name;
        b.onclick = () => {
          if (day !== dayNow()) {
            diary();
            return;
          }
          if (name !== answer) {
            b.disabled = true;
            feedback.textContent = "\uB2E4\uC2DC \uB5A0\uC62C\uB824 \uBD10\uC694.";
            return;
          }
          strip2.textContent = round.titles.join("  /  ");
          feedback.textContent = "\uB9DE\uC558\uC5B4\uC694! \uC5B4\uC81C\uC758 \uB450 \uBC88\uC9F8 \uCE74\uB4DC\uB85C \uC0C8 \uD310\uC744 \uC5F4\uC5B4 \uBCF4\uC138\uC694.";
          const start2 = document.createElement("a");
          start2.href = cardFile(round.theme, roster[round.theme].indexOf(answer)) + "#cardSpace";
          start2.textContent = answer + " \uCABD\uC9C0 \uC4F0\uAE30 \u2192";
          choices.replaceChildren(start2);
          try {
            localStorage.setItem("reel-done", String(day));
          } catch {
          }
        };
        choices.append(b);
      }
      box.replaceChildren(heading, strip2, choices, feedback);
      box.hidden = false;
    } catch {
    }
  }
  function diary(mark = false) {
    const day = dayNow();
    if (renderedDay !== day) lastNight(day);
    renderedDay = day;
    if ($("mail")) {
      let solved = false;
      try {
        solved = localStorage.getItem("jjakkung-inbox") === String(day);
      } catch {
      }
      $("mail").textContent = solved ? "\uC624\uB298 \uCABD\uC9C0 \uBCF5\uC2B5" : "\uC628 \uCABD\uC9C0 \uD480\uAE30";
      $("mail").classList.toggle("solved", solved);
    }
    const pair = dailyPair(day, sizes);
    const earned = mark && pair[theme] === active;
    const result = mission(load(ledger), day, earned ? theme : "");
    const days = load(historyKey);
    const progress = stamps(mark ? [...days, day] : days, day);
    if (mark) {
      save(historyKey, progress.days);
      if (earned) save(ledger, result.days);
    }
    blanks(mark);
    const today = result.week[6];
    for (const kind of ["film", "play"]) {
      const task = $(kind + "Task");
      task.href = cardFile(kind, pair[kind]);
      task.querySelector("b").textContent = roster[kind][pair[kind]];
      task.querySelector("strong").textContent = today[kind] ? "\uC644\uB8CC" : "\uC4F0\uAE30 \u2192";
      task.classList.toggle("written", today[kind]);
      task.onclick = (e) => {
        if (kind !== theme || pair[kind] !== active) return;
        e.preventDefault();
        $("cardSpace").scrollIntoView({ block: "center" });
        $("hint").focus({ preventScroll: true });
      };
    }
    $("todayButton").textContent = result.complete ? "\uC6B0\uD45C \uBC1B\uAE30" : "\uC624\uB298\uC758 \uB450 \uC7A5 " + result.count + "/2";
    $("nextStep").hidden = $("sealActions").hidden || pair[theme] !== active || !today[theme];
    $("nextStep").textContent = result.complete ? "\uC624\uB298\uC758 \uC6B0\uD45C \uBC1B\uAE30 \u2193" : "\uC624\uB298\uC758 \uB0A8\uC740 \uD55C \uC7A5 \uBCF4\uAE30 \u2193";
    $("pairCount").textContent = result.count + " / 2";
    $("pairRun").textContent = result.streak ? "\uC6B0\uD45C " + result.streak + "\uC77C \uC5F0\uC18D" : "\uCD5C\uADFC 7\uC77C";
    $("pairTip").textContent = result.complete ? "\uB450 \uC7A5 \uBAA8\uB450 \uBD09\uC778\uD588\uC5B4\uC694. " + designs[day % 7] + " \uC6B0\uD45C\uB97C \uBC1B\uC558\uC5B4\uC694." : result.count ? "\uD55C \uC7A5\uB9CC \uB354 \uBD09\uC778\uD558\uBA74 \uC624\uB298\uC758 \uC6B0\uD45C\uB97C \uBC1B\uC544\uC694." : "\uC601\uD654\uC640 \uBCF4\uB4DC\uAC8C\uC784 \uD55C \uC7A5\uC529 \uBD09\uC778\uD574 \uC6B0\uD45C\uB97C \uBAA8\uC73C\uC138\uC694.";
    $("tomorrow").textContent = "\uB0B4\uC77C\uC740 " + designs[(day + 1) % 7] + " \uC6B0\uD45C";
    $("downloadStamp").hidden = !result.complete;
    drawWeek(result.week, progress);
  }
  async function download() {
    const day = dayNow();
    if (day !== renderedDay) {
      diary();
      return;
    }
    const pair = dailyPair(day, sizes);
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 880;
    const ctx = canvas.getContext("2d");
    const green = "#005644", cream = "#fff8e6";
    const put = (label, y, size, color = green) => {
      ctx.fillStyle = color;
      ctx.font = "bold " + size + 'px "Malgun Gothic",sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(label, 360, y, 595);
    };
    ctx.fillStyle = cream;
    ctx.fillRect(0, 0, 720, 880);
    ctx.strokeStyle = green;
    ctx.lineWidth = 7;
    ctx.strokeRect(36, 36, 648, 808);
    ctx.fillStyle = "#ffda69";
    ctx.fillRect(60, 140, 600, 488);
    const sticker = symbol(day);
    sticker.setAttribute("width", "460");
    sticker.setAttribute("height", "399");
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(sticker));
    await img.decode();
    ctx.drawImage(img, 130, 175, 460, 399);
    put("\uC9DD\uAFCD\uBB38\uAD6C   /   " + dateText(day).replaceAll("-", "."), 105, 38);
    put(roster.film[pair.film] + "   \xD7   " + roster.play[pair.play], 714, 45);
    put("\uB450 \uC7A5 \uBD09\uC778 \uC644\uB8CC   \xB7   " + designs[day % 7] + " \uC6B0\uD45C", 792, 34, "#b93325");
    ctx.globalCompositeOperation = "destination-out";
    for (let n = 20; n < 880; n += 40) {
      for (const [x, y] of [[0, n], [720, n], ...n < 720 ? [[n, 0], [n, 880]] : []]) {
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "\uC9DD\uAFCD\uBB38\uAD6C-" + dateText(day) + ".png";
    a.click();
  }
  $("downloadStamp").onclick = () => download().catch(() => {
    $("storageTip").textContent = "\uC6B0\uD45C \uD30C\uC77C\uC744 \uB9CC\uB4E4\uC9C0 \uBABB\uD588\uC5B4\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.";
  });
  $("todayButton").onclick = () => {
    $("mission").focus({ preventScroll: true });
    $("mission").scrollIntoView({ block: "center" });
  };
  function schedule() {
    const now = Date.now();
    const midnight = (koreaDay(now) + 1) * 864e5 - 9 * 36e5;
    setTimeout(() => {
      diary();
      schedule();
    }, midnight - now + 50);
  }
  window.addEventListener("pageshow", () => diary());
  window.addEventListener("storage", () => diary());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) diary();
  });
  diary();
  schedule();

  // src/reel.mjs
  function previousFrames(params2, cards4, index, depth) {
    const raw = params2.getAll("frames");
    if (raw.length !== 1 || !/^\d{1,2}(?:,\d{1,2})?$/.test(raw[0])) return [];
    const arr = raw[0].split(",").map(Number);
    if (arr.length >= depth || arr.some((n, i) => !cards4[n] || n === (arr[i + 1] ?? index))) return [];
    return arr;
  }
  var drafts = {
    "\uD5E4\uC5B4\uC9C8 \uACB0\uC2EC": ["\uC548\uAC1C \uC18D\uC5D0\uC11C \uC5EC\uC790\uB97C \uB4A4\uCAD3\uB294 ", "\uD615\uC0AC", "\uACBD\uCC30"],
    "\uADF9\uD55C\uC9C1\uC5C5": ["\uB2ED\uC744 \uD280\uAE30\uBA70 \uAE30\uB2E4\uB9AC\uB294 \uAC74 \uC190\uB2D8\uC774 \uC544\uB2CC ", "\uBC94\uC778"],
    "\uC0B4\uC778\uC758 \uCD94\uC5B5": ["\uBE44 \uC624\uB294 \uB0A0 \uB17C\uB450\uB801\uC5D0\uC11C \uC2DC\uC791\uB41C ", "\uC0AC\uAC74", "\uCD94\uC801"],
    "\uAE30\uC0DD\uCDA9": ["\uBE44\uAC00 \uC3DF\uC544\uC9C0\uB358 \uB0A0 \uBC18\uC9C0\uD558 \uC2DD\uAD6C\uB4E4\uC5D0\uAC8C \uB2E5\uCE5C ", "\uC0AC\uAC74", "\uBC18\uC804"],
    "\uC62C\uB4DC\uBCF4\uC774": ["\uC2ED\uC624 \uB144 \uB3D9\uC548 \uAD70\uB9CC\uB450\uB9CC \uBA39\uC740 \uB0A8\uC790\uC758 ", "\uBCF5\uC218", "\uCD94\uC801"],
    "\uBCA0\uD14C\uB791": ["\uC7AC\uBC8C \uC0BC\uC138\uB97C \uB4A4\uCAD3\uB294 ", "\uACBD\uCC30", "\uC218\uC0AC"],
    "\uBD80\uC0B0\uD589": ["\uB538\uACFC \uD568\uAED8 \uB2EC\uB9AC\uB294 \uAC1D\uC2E4\uC5D0\uC11C \uC0B4\uC544\uB0A8\uC544\uC57C \uD558\uB294 ", "\uC2A4\uB9B4\uB7EC", "\uBBF8\uC2A4\uD130\uB9AC"],
    "\uBA85\uB7C9": ["\uC5F4\uB450 \uCC99\uC758 \uBC30\uB97C \uC774\uB044\uB294 \uC7A5\uAD70\uC758 ", "\uC804\uC7C1", "\uC2B9\uB9AC"],
    "\uD30C\uBB18": ["\uB3C8\uC744 \uBC1B\uACE0 \uBB34\uB364\uC744 \uC62E\uAE30\uB2E4 \uB9CC\uB09C ", "\uC0AC\uAC74", "\uBC18\uC804"],
    "\uACE1\uC131": ["\uB538\uC744 \uC9C0\uD0A4\uB824\uB294 \uC544\uBE60\uAC00 \uC2DC\uC791\uD55C ", "\uC218\uC0AC", "\uCD94\uC801"],
    "\uAD6D\uC81C\uC2DC\uC7A5": ["\uBD80\uC0B0 \uAF43\uBD84\uC774\uB124\uC5D0\uC11C \uC544\uBC84\uC9C0\uB97C \uAE30\uB2E4\uB9AC\uB294 \uD55C \uB0A8\uC790\uC758 ", "\uC5ED\uC0AC", "\uC0AC\uB791"]
  };
  function samples(card2, cards4, index) {
    const [start2, ...ends] = drafts[card2.name] ?? [];
    return ends.flatMap((word) => {
      const text = start2 + word;
      const next = chooseReply(cards4, index, text);
      if (!inspect(card2, text).ok || next?.word !== word || !cards4[next.index].echoes.some((e) => e.word === word)) return [];
      return [{ word, text }];
    });
  }
  function previewRoute(cards4, index, word) {
    if (!Array.isArray(cards4) || !Number.isInteger(index) || !cards4[index] || typeof word !== "string") return null;
    const first = samples(cards4[index], cards4, index).find((s) => s.word === word);
    if (!first) return null;
    const next = chooseReply(cards4, index, first.text);
    const middle = relayCard(cards4[next.index], next.word);
    for (const sample of samples(middle, cards4, next.index)) {
      const last = chooseReply(cards4, next.index, sample.text);
      if (last.index !== index) return { frames: [index, next.index, last.index], words: [word, last.word] };
    }
    return null;
  }

  // public/write.mjs
  var $2 = (id) => document.getElementById(id);
  var { cards: cards2, theme: theme2, active: active2, week } = JSON.parse($2("deck").textContent);
  var params = new URLSearchParams(location.hash.slice(1));
  var relayHash = (q) => q.has("ban") || q.has("depth") || q.has("frames") ? q.toString() : "";
  window.addEventListener("hashchange", () => {
    const next = new URLSearchParams(location.hash.slice(1));
    if (relayHash(params) !== relayHash(next)) location.reload();
  });
  var incoming = readRelay(params, cards2[active2]);
  var valid2 = incoming && (!incoming.word || params.get("w") === week);
  var relay = valid2 ? incoming : { word: "", depth: 1 };
  var focus = () => $2("focus")?.getAttribute("aria-pressed") === "true";
  var current = () => relayCard(variant(cards2[active2], focus()), relay.word);
  var frames = previousFrames(params, cards2, active2, relay.depth);
  function showEdits() {
    const choices = relay.depth === 99 ? [] : samples(current(), cards2, active2);
    const panel = $2("edits");
    const draft = $2("hint").value;
    panel.hidden = !choices.length || Boolean(draft.trim() && !choices.some((c) => c.text === draft));
    const lead = document.createElement("span");
    lead.textContent = choices.length ? choices[0].text.slice(0, -choices[0].word.length) : "";
    panel.replaceChildren(lead);
    for (const { word, text } of choices) {
      const button2 = document.createElement("button");
      button2.type = "button";
      button2.textContent = word;
      button2.onclick = () => {
        $2("hint").value = text;
        $2("hint").oninput();
        $2("write").querySelector(".start").scrollIntoView({ block: "nearest" });
      };
      button2.dataset.sample = text;
      button2.setAttribute("aria-pressed", draft === text);
      panel.append(button2);
    }
  }
  function showRoute(text) {
    const next = relay.depth < 99 && inspect(current(), text).ok && chooseReply(cards2, active2, text);
    $2("quickPick").hidden = true;
    $2("quickPick").removeAttribute("href");
    $2("route").hidden = !next;
    if (!next) return;
    const dest = cards2[next.index];
    const match = dest.echoes.find((e) => e.word === next.word);
    $2("cut").textContent = next.word + " \uAE08\uC9C0";
    $2("target").textContent = "\uB2E4\uC74C \uCABD\uC9C0  \u2192  " + dest.name;
    $2("proof").replaceChildren();
    if (match) {
      if (theme2 === "film" && relay.depth === 1 && !focus() && samples(current(), cards2, active2).some((s) => s.text === text) && previewRoute(cards2, active2, next.word)) {
        $2("quickPick").href = "note.html#" + new URLSearchParams({ pick: active2, word: next.word, w: week });
        $2("quickPick").hidden = false;
      }
      const source = document.createElement("a");
      source.href = "https://www.genrank.com/ko-kr/c/" + categories[theme2][1];
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      source.textContent = "GenRank.com \xB7 " + week + " \uC8FC \xB7 \uAD00\uB828 \uB2F5\uBCC0 " + match.count + "/" + dest.total + "\uAC1C \u2197";
      $2("proof").append(source);
    } else $2("proof").textContent = "\uB2E4\uB978 \uCE74\uB4DC\uC640 \uACB9\uCE5C \uC5F0\uAD00\uC5B4\uAC00 \uC5C6\uC5B4 \uD78C\uD2B8\uC5D0\uC11C \uACE8\uB790\uC5B4\uC694.";
  }
  var link = "";
  if (!valid2) {
    $2("pitchLine").textContent = "\uC720\uD6A8\uD55C \uB2F5\uC7A5 \uB9C1\uD06C\uAC00 \uC544\uB2C8\uC5B4\uC11C \uC77C\uBC18 \uCABD\uC9C0\uB85C \uC5F4\uC5C8\uC5B4\uC694.";
    $2("pitchLine").className = "expired";
  }
  if (relay.word) {
    $2("carry").hidden = false;
    $2("extraWord").textContent = relay.word;
    const card2 = cards2[active2];
    const match = card2.echoes.find((t) => t.word === relay.word);
    if (match) $2("echo").textContent = " \xB7 AI \uB2F5\uBCC0 " + match.count + "/" + card2.total + "\uAC1C";
    $2("headline").firstChild.textContent = "\uB9B4\uB808\uC774 " + relay.depth + "\uBC88\uC9F8,";
    $2("headline").querySelector("em").textContent = "\uB124 \uB2E8\uC5B4 \uAE08\uC9C0!";
    $2("pitchLine").textContent = "\uCE5C\uAD6C\uC758 \uD78C\uD2B8\uC5D0\uC11C \uBC1B\uC740 \uB9D0\uB3C4 \uD53C\uD574\uC11C \uB2F5\uC7A5\uD558\uC138\uC694.";
    $2("hint").placeholder = "\uB2F5\uC7A5 \uD78C\uD2B8 6\uC790 \uC774\uC0C1";
    for (const a of document.querySelectorAll('a[href="#lab"]')) {
      a.onclick = (e) => {
        e.preventDefault();
        $2("lab").scrollIntoView();
      };
    }
  }
  $2("write").onsubmit = (e) => {
    e.preventDefault();
    const line = $2("hint").value.trim();
    const { hits, ok } = inspect(current(), line);
    $2("sealActions").hidden = !ok;
    if (!ok) {
      $2("notice").textContent = hits.length ? "\uC774 \uB9D0\uC740 \uBC14\uAFD4 \uBCFC\uAE4C\uC694? " + hits.join(" \xB7 ") : "\uC11C\uB85C \uB2E4\uB978 \uAE00\uC790\uB97C \uC368\uC11C 6\uC790 \uC774\uC0C1\uC73C\uB85C \uC124\uBA85\uD574 \uC8FC\uC138\uC694.";
      $2("notice").scrollIntoView({ block: "nearest" });
      return;
    }
    diary(true);
    $2("quickPick").hidden = true;
    const next = relay.depth < 99 && chooseReply(cards2, active2, line);
    $2("notice").textContent = "\uBD09\uC778 \uC644\uB8CC! \uC606\uC5D0 \uC788\uB2E4\uBA74 \uD3F0\uC744 \uAC74\uB124\uC138\uC694.";
    const url = new URL("note.html", location.href);
    const q = new URLSearchParams({ w: week, set: theme2, n: active2, hint: line });
    if (focus()) q.set("mode", "focus");
    if (relay.word) {
      q.set("ban", relay.word);
      q.set("depth", relay.depth);
      if (frames.length) q.set("frames", frames.join(","));
    }
    url.hash = q.toString();
    link = url.href;
    $2("hint").blur();
    $2("passPhone").focus({ preventScroll: true });
    $2("sealActions").scrollIntoView({ block: "nearest" });
  };
  $2("nextStep").onclick = () => $2("todayButton").click();
  $2("hint").oninput = () => {
    $2("manual").hidden = $2("sealActions").hidden = $2("nextStep").hidden = true;
    const line = $2("hint").value;
    showRoute(line.trim());
    const choices = [...$2("edits").querySelectorAll("button")];
    const custom = line.trim() && !choices.some((b) => b.dataset.sample === line);
    $2("edits").hidden = !choices.length || Boolean(custom);
    for (const b of choices) b.setAttribute("aria-pressed", line === b.dataset.sample);
    const { hits } = inspect(current(), line);
    $2("counter").textContent = line.length + " / 80";
    $2("notice").textContent = hits.length ? "\uBC14\uAFC0 \uB9D0 \xB7 " + hits.join(" \xB7 ") : "";
    $2("carry").classList.toggle("caught", hits.includes(relay.word));
    [...$2("words").children].forEach((el) => el.classList.toggle("caught", hits.includes(el.textContent)));
  };
  showEdits();
  for (const button2 of document.querySelectorAll(".modes button")) button2.addEventListener("click", () => queueMicrotask(showEdits));
  $2("previewHint").onclick = () => location.assign(link);
  $2("passPhone").onclick = () => {
    const folded = new URL(link);
    folded.hash += "&fold=1";
    location.replace(folded.href);
  };
  if (navigator.share) {
    const share = document.createElement("button");
    share.type = "button";
    share.id = "shareHint";
    share.textContent = "\uB2E4\uB978 \uC571\uC73C\uB85C \uBCF4\uB0B4\uAE30";
    share.onclick = async () => {
      try {
        await navigator.share({ title: "\uC9DD\uAFCD\uBB38\uAD6C", text: "\uD55C \uC904\uB9CC \uBCF4\uACE0 \uB9DE\uD790 \uC218 \uC788\uC5B4?", url: link });
      } catch (error) {
        if (error.name !== "AbortError") $2("notice").textContent = "\uACF5\uC720\uAC00 \uC5F4\uB9AC\uC9C0 \uC54A\uC544\uC694. \uB9C1\uD06C\uB97C \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.";
      }
    };
    $2("sealActions").append(share);
  }
  $2("copyHint").onclick = async () => {
    if (location.protocol === "file:") {
      $2("notice").textContent = "\uACF5\uAC1C \uC0AC\uC774\uD2B8\uC5D0\uC11C \uB9C1\uD06C\uB97C \uB9CC\uB4E4\uC5B4 \uC8FC\uC138\uC694.";
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      $2("notice").textContent = "\uBCF5\uC0AC\uD588\uC5B4\uC694. \uCE5C\uAD6C\uC5D0\uAC8C \uBD99\uC5EC\uB123\uC5B4 \uBCF4\uB0B4\uC138\uC694.";
    } catch {
      $2("manual").hidden = false;
      $2("manual").value = link;
      $2("manual").select();
      $2("notice").textContent = "\uC120\uD0DD\uD55C \uC8FC\uC18C\uB97C \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.";
    }
  };

  // public/health.mjs
  var empty = "\uCE21\uC815 \uC815\uBCF4\uAC00 \uBE44\uC5B4 \uC788\uC5B4\uC694";
  var invalid = "\uCE21\uC815 \uC815\uBCF4\uC758 \uD615\uC2DD\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC5B4\uC694";
  function measurementMessage(body, week3) {
    if (!body.trim()) return empty;
    let info;
    try {
      info = JSON.parse(body);
    } catch {
      return invalid;
    }
    if (!info?.count || !info.week) return empty;
    if (!Number.isSafeInteger(info.count) || info.count < 1 || typeof info.week !== "string") return invalid;
    if (info.week !== week3) return "\uCE21\uC815 \uC8FC\uAC00 \uB2EC\uB77C\uC694. \uC774\uBC88 \uD310\uC744 \uB9C8\uCE58\uACE0 \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694";
    switch (info.status) {
      case "ok":
        return "";
      case "empty":
        return "GenRank \uC0C8 \uCE21\uC815 \uACB0\uACFC\uAC00 \uC5C6\uC5B4\uC694";
      case "slow":
        return "GenRank \uC751\uB2F5\uC774 \uB2A6\uC5B4 \uC774\uC804 \uD310\uC744 \uC5F4\uC5C8\uC5B4\uC694";
      case "failed":
        return "GenRank \uC790\uB8CC \uAC31\uC2E0\uC5D0 \uC2E4\uD328\uD588\uC5B4\uC694";
      default:
        return "\uCE21\uC815 \uC0C1\uD0DC\uB97C \uC54C \uC218 \uC5C6\uC5B4\uC694";
    }
  }
  function monitor(byId, date, week3) {
    if (location.protocol === "file:") return;
    const panel = byId("health"), retry = byId("retry");
    function show2(message) {
      panel.hidden = !message;
      panel.querySelector("span").textContent = message ? message + " \xB7 " + date + " \uBB38\uC81C\uB85C \uACC4\uC18D\uD560 \uC218 \uC788\uC5B4\uC694." : "";
    }
    async function checkMeasurement() {
      if (retry.disabled) return;
      window.removeEventListener("online", checkMeasurement);
      retry.disabled = true;
      const controller = new AbortController();
      const slow = setTimeout(() => show2("\uCE21\uC815 \uC815\uBCF4 \uD655\uC778\uC774 \uB2A6\uC5B4\uC838\uC694"), 1500);
      const timeout = setTimeout(() => controller.abort(), 6500);
      try {
        const response = await fetch("measurement.txt", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return show2("\uCE21\uC815 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC5B4\uC694 (HTTP " + response.status + ")");
        show2(measurementMessage(await response.text(), week3));
      } catch {
        if (navigator.onLine === false) show2("\uC624\uD504\uB77C\uC778\uC774\uC5D0\uC694. \uC5F0\uACB0\uB418\uBA74 \uB2E4\uC2DC \uD655\uC778\uD574\uC694");
        else if (controller.signal.aborted) show2("\uCE21\uC815 \uC815\uBCF4 \uD655\uC778 \uC2DC\uAC04\uC774 \uCD08\uACFC\uB410\uC5B4\uC694");
        else show2("\uCE21\uC815 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC5B4\uC694");
        window.addEventListener("online", checkMeasurement, { once: true });
      } finally {
        clearTimeout(slow);
        clearTimeout(timeout);
        retry.disabled = false;
      }
    }
    retry.onclick = checkMeasurement;
    return checkMeasurement();
  }

  // src/detective.mjs
  function evidence(card2, combo, mode) {
    const hits = combo.hits.filter(Boolean).length;
    const flagged = hits + combo.other;
    return { hits, flagged, words: combo.terms.map((t) => t.word), share: hits / flagged, held: tally(card2, mode) };
  }
  function investigate(cards4) {
    const cases = [];
    for (const [index, card2] of cards4.entries()) {
      if (!card2.total || !card2.covered) continue;
      const basic = evidence(card2, card2, "regular");
      const focus2 = card2.focus ? evidence(card2, card2.focus, "focus") : null;
      const gain = focus2 ? focus2.share - basic.share : 0;
      cases.push({ index, name: card2.name, total: card2.total, basic, focus: focus2, gain });
    }
    const full = cases.filter((c) => c.basic.hits === c.total);
    const noisy = full.filter((c) => c.basic.flagged > 2 * c.basic.hits);
    const pool = full.length ? full : cases;
    const lead = [...pool].sort((a, b) => b.gain - a.gain)[0];
    return { cases, lead, full: full.length, noisy: noisy.length };
  }
  function guesses({ hits, flagged }) {
    const options2 = /* @__PURE__ */ new Set([hits, Math.ceil(flagged / 4), Math.ceil(3 * flagged / 4), Math.ceil(flagged / 2), flagged, 1]);
    return [...options2].slice(0, 3).sort((a, b) => a - b);
  }

  // public/detective.mjs
  function node(tag, text, cls = "") {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = text;
    return n;
  }
  function strip(combo, mode, path) {
    const focus2 = mode === "focus";
    const row = node("div", "", "det-row");
    const dots = node("div", "", "det-dots");
    dots.setAttribute("aria-hidden", "true");
    for (let i = 0; i < combo.flagged; i++) dots.append(node("i", "", i < combo.hits ? "det-hit" : ""));
    const title = node("b", focus2 ? "\uAD6C\uBCC4" : "\uAE30\uBCF8");
    title.append(node("span", combo.words.join(" \xB7 ")));
    const link2 = node("a", (focus2 ? "\uAD6C\uBCC4" : "\uAE30\uBCF8") + " \uC870\uD569\uC73C\uB85C \uCD9C\uC81C \u2192", "det-" + mode);
    link2.href = path + (focus2 ? "?mode=focus" : "") + "#cardSpace";
    row.append(title, dots, node("strong", combo.hits + " / " + combo.flagged + "\uAC1C"), link2);
    return row;
  }
  function method(cases, theme4, full) {
    const details = node("details", "");
    const study = cases.filter((c) => c.basic.hits === c.total);
    details.append(
      node("summary", full ? "\uC5B4\uB5BB\uAC8C \uC14C\uB098\uC694? \xB7 " + full + "\uC7A5 \uAC80\uC0B0\uD558\uAE30" : "\uC5B4\uB5BB\uAC8C \uC14C\uB098\uC694?"),
      node("p", "\uC774\uB984 \uD45C\uC2DC\uB294 GenRank\uAC00 \uCD94\uCD9C\uD55C \uBAA9\uB85D\uC744 \uAE30\uC900\uC73C\uB85C \uD574\uC694. \uBCF8\uBB38\uC5D0 \uC774\uB984\uC774 \uC788\uC5B4\uB3C4 \uBAA9\uB85D\uC5D0\uC11C \uBE60\uC9C8 \uC218 \uC788\uC5B4\uC694. \uB2E8\uC5B4\uB294 \uB2F5\uBCC0 \uC804\uCCB4\uC5D0\uC11C \uCC3E\uACE0 \uC5EC\uB7EC \uBC88 \uB098\uC640\uB3C4 \uD55C \uBC88\uB9CC \uC138\uC694.")
    );
    if (full) {
      details.append(node("p", "\uAD00\uB828 \uB2F5\uBCC0\uC744 \uBAA8\uB450 \uC7A1\uC740 \uCE74\uB4DC\uB9CC \uBAA8\uC558\uC5B4\uC694. \uAE30\uBCF8 \uAE08\uC9C0\uC5B4\uC5D0 \uAC78\uB9B0 \uB2F5\uBCC0 \uC911 \uC774\uB984\uC774 \uD45C\uC2DC\uB41C \uBE44\uC728\uC774\uC5D0\uC694. \uCCAB \uBB38\uC81C\uB294 \uAD6C\uBCC4 \uC870\uD569\uC73C\uB85C \uBC14\uAFC0 \uB54C \uC774 \uBE44\uC728\uC774 \uAC00\uC7A5 \uB9CE\uC774 \uC624\uB978 \uCE74\uB4DC\uC608\uC694."));
      for (const { index, name, basic } of study) {
        const item = node("a", name + " \xB7 " + basic.hits + " / " + basic.flagged);
        item.href = cardFile(theme4, index) + "#cardSpace";
        details.append(item);
      }
    }
    const link2 = node("a", "\uC9C8\uBB38\uBCC4 \uADFC\uAC70 \uBCF4\uAE30 \u2192");
    link2.href = "category-" + theme4 + ".html";
    details.append(link2);
    return details;
  }
  function mountDetective({ cards: cards4, theme: theme4, week: week3 }) {
    const { cases, lead, full, noisy } = investigate(cards4);
    const lab = document.querySelector("#lab .explore");
    if (!lead || !lab) return;
    const section = node("section", "", "detective");
    section.id = "detective";
    section.tabIndex = -1;
    const jump = document.getElementById("toDetective");
    jump.hidden = false;
    jump.onclick = () => {
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: "start" });
    };
    const head = node("div", "", "det-head");
    const [label, slug] = categories[theme4];
    const select = node("select", "");
    select.setAttribute("aria-label", "\uD0D0\uC815 \uD034\uC988 \uC815\uB2F5 \uCE74\uB4DC \uBC14\uAFB8\uAE30");
    for (const c of cases) select.add(new Option(c.name, c.index, false, c === lead));
    head.append(node("small", "\uAE08\uC9C0\uC5B4 \uD0D0\uC815 \xB7 " + label), select);
    const question = node("h2", "");
    const prompt = node("p", "");
    const choices = node("div", "", "det-choices");
    const feedback = node("p", "", "det-score");
    feedback.setAttribute("role", "status");
    const result = node("div", "", "det-result");
    const source = node("a", "GenRank.com \u2197");
    source.href = "https://www.genrank.com/ko-kr/c/" + slug;
    const caption = node("small", week3 + " \uC2DC\uC791 \uC8FC \xB7 \uCD9C\uCC98 ");
    caption.append(source);
    section.append(head, question, prompt, choices, feedback, result, caption);
    lab.before(section);
    function ask(c) {
      const { basic, focus: focus2, name, total, index } = c;
      question.textContent = "\u2018" + name + "\u2019 \uC598\uAE30\uAC00 \uB9DE\uC744\uAE4C?";
      prompt.replaceChildren(node("b", basic.words.join(" \xB7 ")), " \uC911 \uD558\uB098\uB77C\uB3C4 \uC4F4 AI \uB2F5\uBCC0\uC740 " + basic.flagged + "\uAC1C. \uADF8\uC911 \u2018" + name + "\u2019 \uD45C\uC2DC\uAC00 \uC788\uB294 \uB2F5\uBCC0\uC740 \uBA87 \uAC1C\uC77C\uAE4C\uC694?");
      choices.replaceChildren();
      feedback.textContent = "";
      result.hidden = true;
      for (const guess of guesses(basic)) {
        const option = node("button", guess + "\uAC1C");
        choices.append(option);
        option.onclick = () => {
          const correct = guess === basic.hits;
          const outside = basic.flagged - basic.hits;
          feedback.textContent = (correct ? "\uB9DE\uC558\uC5B4\uC694! " : "\uC815\uB2F5\uC740 " + basic.hits + "\uAC1C! ") + "\u2018" + name + "\u2019 \uD45C\uC2DC\uAC00 \uC788\uB294 " + total + "\uAC1C \uC911 " + basic.hits + "\uAC1C\uB97C \uC7A1\uC558\uC5B4\uC694. " + (outside ? "\uD45C\uC2DC \uC5C6\uB294 \uB2F5\uBCC0\uB3C4 " + outside + "\uAC1C \uAC78\uB838\uC5B4\uC694." : "\uD45C\uC2DC \uC5C6\uB294 \uB2F5\uBCC0\uC740 \uBAA8\uB450 \uD53C\uD588\uC5B4\uC694.");
          for (const btn of choices.children) {
            btn.classList.toggle("det-correct", btn.textContent === basic.hits + "\uAC1C");
            btn.disabled = true;
          }
          const path = cardFile(theme4, index);
          result.replaceChildren(node("small", "\uC810 \uD558\uB098\uAC00 \uB2F5\uBCC0 \uD55C \uAC1C \xB7 \uCD08\uB85D\uC0C9\uC740 \uC774\uB984 \uD45C\uC2DC \uC788\uC74C"), strip(basic, "basic", path));
          if (focus2) {
            result.append(strip(focus2, "focus", path));
            if (basic.held.total) result.append(node("p", "\uC9C8\uBB38\uC744 \uD558\uB098\uC529 \uBE7C\uACE0 \uB2E8\uC5B4\uB97C \uB2E4\uC2DC \uACE0\uB974\uBA74? \uBE7C \uB454 \uB2F5\uBCC0 " + basic.held.total + "\uAC1C \uC911 \uAE30\uBCF8\uC740 " + basic.held.hit + "\uAC1C, \uAD6C\uBCC4\uC740 " + focus2.held.hit + "\uAC1C\uB97C \uC7A1\uC544\uC694."));
          }
          if (full) result.append(node("p", "\uAD00\uB828 \uB2F5\uBCC0\uC744 \uBAA8\uB450 \uC7A1\uC740 " + label + " \uCE74\uB4DC " + full + "\uC7A5 \uC911 " + noisy + "\uC7A5\uC740 \uC624\uD788\uB824 \uC815\uB2F5 \uD45C\uC2DC\uAC00 \uC5C6\uB294 \uB2F5\uBCC0\uC774 \uB354 \uB9CE\uC774 \uAC78\uB838\uC5B4\uC694.", "det-fact"));
          result.append(method(cases, theme4, full));
          result.hidden = false;
        };
      }
    }
    select.onchange = () => ask(cases[select.selectedIndex]);
    ask(lead);
  }

  // public/app.mjs
  var $3 = (id) => document.getElementById(id);
  var { cards: cards3, theme: theme3, week: week2, active: active3 } = JSON.parse($3("deck").textContent);
  mountDetective({ cards: cards3, theme: theme3, week: week2 });
  var card = cards3[active3];
  var key = "word-match-" + theme3;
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
    const line = clean($3("sentence").value);
    const hits = [card.name, relay.word, ...card.terms.filter((_, i) => mask & 1 << i).map((t) => t.word)].filter((w) => w && line.includes(clean(w)));
    $3("verdict").textContent = !line ? "\uC124\uBA85\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694." : hits.length ? "\uC557, \uC774 \uB9D0\uC744 \uC37C\uC5B4\uC694! " + hits.join(" \xB7 ") : "\uD1B5\uACFC! \uC120\uD0DD\uD55C \uAE08\uC9C0\uC5B4\uC640 \uC815\uB2F5\uC744 \uD53C\uD588\uC5B4\uC694.";
  };
  function refresh() {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", Boolean(mask & 1 << i)));
    const n = card.hits.filter((h) => h & mask).length;
    $3("coverage").textContent = n + "\uAC1C";
    [...$3("marks").children].forEach((dot, j) => dot.classList.toggle("hit", Boolean(card.hits[j] & mask)));
    $3("extra").textContent = "\uAE08\uC9C0\uC5B4\uAC00 \uC5C6\uB294 \uB2F5\uBCC0 " + (card.total - n) + "\uAC1C \xB7 \uAC19\uC740 \uB2F5\uBCC0\uC740 \uD55C \uBC88\uB9CC \uC138\uC694. \uC2E4\uC81C \uB300\uACB0\uC740 \uC138 \uB2E8\uC5B4 \uBAA8\uB450 \uAE08\uC9C0!";
    if ($3("sentence").value) testSentence();
  }
  buttons.forEach((b, i) => b.onclick = () => {
    mask ^= 1 << i;
    refresh();
  });
  if (card.focus) {
    let select = function(focus2) {
      card = variant(cards3[active3], focus2);
      $3("regular").setAttribute("aria-pressed", !focus2);
      $3("focus").setAttribute("aria-pressed", focus2);
      $3("modeLabel").textContent = focus2 ? "\uAD6C\uBCC4" : "\uAE30\uBCF8";
      $3("switchMode").textContent = (focus2 ? "\uAE30\uBCF8" : "\uAD6C\uBCC4") + " \uC870\uD569\uC73C\uB85C \uCABD\uC9C0 \uC4F0\uAE30 \u2191";
      $3("sourceLine").textContent = "GenRank.com \xB7 \uACB9\uCE68 " + card.other + "/" + card.otherTotal + "\uAC1C \u2198";
      buttons.forEach((b, i) => {
        const t = card.terms[i];
        b.textContent = t.word + " \xB7 " + t.count + "\uAC74";
        $3("words").children[i].textContent = t.word;
      });
      mask = 7;
      refresh();
      $3("hint").oninput();
    };
    $3("regular").onclick = () => select(false);
    $3("focus").onclick = () => select(true);
    $3("switchMode").onclick = () => {
      select(card === cards3[active3]);
      $3("cardSpace").scrollIntoView({ block: "center" });
      $3("hint").focus({ preventScroll: true });
    };
    select(new URLSearchParams(location.search).get("mode") === "focus");
  }
  $3("practice").onsubmit = (e) => {
    e.preventDefault();
    testSentence();
  };
  $3("sentence").oninput = () => {
    $3("verdict").textContent = "";
  };
  $3("paper").onclick = () => window.print();
  $3("help").onclick = () => $3("rules").showModal();
  $3("close").onclick = () => $3("rules").close();
  monitor($3, week2 + " \uC2DC\uC791 \uC8FC", week2);
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
  }
  var missed = () => cards3.filter((c) => saved?.missed?.includes(c.name));
  function showRecord() {
    $3("saved").textContent = saved ? "\uC9C0\uB09C \uB300\uACB0 " + saved.a + " : " + saved.b + " \xB7 \uB204\uC801 " + saved.rounds + "\uD310" : "";
    $3("retryMiss").hidden = !missed().length;
    $3("retryMiss").textContent = "\uC9C0\uB09C\uBC88 \uB193\uCE5C " + missed().length + "\uC7A5\uBD80\uD130 \uB3C4\uC804 \u2192";
  }
  showRecord();
  var stage = $3("round");
  function node2(tag, message, className = "") {
    const item = document.createElement(tag);
    item.textContent = message;
    item.className = className;
    return item;
  }
  function button(label, click, className = "") {
    const btn = node2("button", label, className);
    btn.onclick = click;
    return btn;
  }
  function show(...children) {
    stage.replaceChildren(...children, node2("small", "\uCD9C\uCC98: GenRank.com \xB7 " + week2 + " \uC2DC\uC791 \uC8FC"));
    stage.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function close() {
    clearInterval(stop);
    document.body.classList.remove("playing");
    stage.hidden = true;
    showRecord();
    $3("begin").focus({ preventScroll: true });
  }
  var teamName = () => team ? "\uD30C\uB791 \uD300" : "\uBE68\uAC15 \uD300";
  function handover() {
    show(
      node2("div", teamName() + " \uCC28\uB840", "badge"),
      node2("h2", "\uC124\uBA85\uC790\uB9CC \uBCF4\uC138\uC694!"),
      node2("p", "\uCE5C\uAD6C\uAC00 \uC815\uB2F5\uC744 \uB9DE\uD788\uBA74 1\uC810. \uAE08\uC9C0\uC5B4\uB97C \uB9D0\uD558\uAC70\uB098 \uB118\uAE30\uBA74 0\uC810\uC774\uC5D0\uC694. 60\uCD08 \uC548\uC5D0 " + perTeam + "\uC7A5\uC5D0 \uB3C4\uC804\uD558\uC138\uC694."),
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
    queue = deal(cards3, retry ? saved.missed : []);
    perTeam = Math.floor(queue.length / 2);
    team = 0;
    results = [[], []];
    document.body.classList.add("playing");
    stage.hidden = false;
    handover();
  }
  $3("begin").onclick = () => start(false);
  $3("retryMiss").onclick = () => start(true);
  function tick() {
    const remaining = Math.ceil((until - Date.now()) / 1e3);
    if (remaining <= 0) {
      finish();
      return;
    }
    $3("seconds").textContent = remaining + "\uCD08";
  }
  function draw() {
    const item = queue[team * perTeam + current2];
    const heading = node2("div", teamName() + " \xB7 " + (current2 + 1) + " / " + perTeam, "heading");
    const clock = node2("b", "");
    clock.id = "seconds";
    heading.append(clock);
    const box = node2("div", "", "card");
    box.append(node2("div", "\uC124\uBA85\uD560 \uB9D0", "label"), node2("h2", item.name), node2("div", "\uAE08\uC9C0\uC5B4", "ban"), ...item.terms.map((t) => node2("div", "\xD7 " + t.word, "word")));
    const controls = node2("div", "", "judge");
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
      sheets.forEach((el, i) => el.hidden = !failures.some((f) => f.name === cards3[i].name));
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
      node2("div", "\uBE68\uAC15 " + a + " : " + b + " \uD30C\uB791", "badge"),
      node2("h2", a === b ? "\uBB34\uC2B9\uBD80!" : a > b ? "\uBE68\uAC15 \uD300 \uC2B9\uB9AC!" : "\uD30C\uB791 \uD300 \uC2B9\uB9AC!"),
      node2("p", failures.length ? "\uB2E4\uC2DC \uC5F0\uC2B5\uD560 \uB9D0 \xB7 " + saved.missed.join(", ") : "\uB118\uAE30\uAC70\uB098 \uAE08\uC9C0\uC5B4\uB97C \uC4F4 \uCE74\uB4DC\uAC00 \uC5C6\uC5B4\uC694."),
      next,
      review,
      button("\uCE74\uB4DC \uACE0\uB974\uAE30\uB85C \uB3CC\uC544\uAC00\uAE30", close)
    );
  }
})();
