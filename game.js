(() => {
  // src/game.mjs
  function pairings([a, ...rest]) {
    if (a === void 0) return [[]];
    return rest.flatMap((b) => pairings(rest.filter((n) => n !== b)).map((tail) => [[a, b], ...tail]));
  }
  var options = pairings([0, 1, 2, 3, 4, 5]);
  function score(board2, pairs) {
    const used = pairs.flat();
    if (pairs.some((p) => p.length !== 2) || new Set(used).size !== used.length || used.some((i) => !Number.isInteger(i) || i < 0 || i >= 6)) throw Error("\uC911\uBCF5\uB418\uAC70\uB098 \uC798\uBABB\uB41C \uC9DD");
    return pairs.reduce((total, [a, b]) => total + board2.weights[a][b], 0);
  }
  function solve(board2, pairs = []) {
    const sorted = options.map((p) => ({ pairs: p, total: score(board2, p) })).sort((a, b) => b.total - a.total);
    const mine = score(board2, pairs);
    const best = sorted[0].total;
    const rank = 1 + sorted.filter((p) => p.total > mine).length;
    return { best, mine, rank, optimal: sorted[0].pairs, ties: sorted.filter((p) => p.total === best).length };
  }
  function bestExchange(board2, pairs) {
    const base = score(board2, pairs);
    if (pairs.length !== 3) throw Error("\uC138 \uC30D\uC744 \uACE8\uB77C\uC57C \uD569\uB2C8\uB2E4");
    let choice = null;
    for (let i = 0; i < 2; i++) {
      for (let j = i + 1; j < 3; j++) {
        for (const b of pairs[j]) {
          const a = pairs[i][1];
          const next = pairs.map((pair) => pair.map((v) => v === a ? b : v === b ? a : v));
          const gain = score(board2, next) - base;
          if (gain > (choice?.gain ?? 0)) choice = { a, b, next, gain };
        }
      }
    }
    return choice;
  }
  function lockPair(board2, pair) {
    if (!pair) {
      const flat = board2.weights.flat();
      const i = flat.indexOf(Math.max(...flat));
      pair = [Math.floor(i / 6), i % 6];
    }
    const value = score(board2, [pair]);
    const free = [0, 1, 2, 3, 4, 5].filter((i) => !pair.includes(i));
    const choices = pairings(free).map((rest) => [pair, ...rest]);
    const best = choices.sort((a, b) => score(board2, b) - score(board2, a))[0];
    return { pair, value, pairs: best, ceiling: score(board2, best) };
  }
  function pick(state2, i) {
    const { pairs, first } = state2;
    if (pairs.some((p) => p.includes(i))) return { first: null, pairs: pairs.filter((p) => !p.includes(i)) };
    if (first === null || first === i) return { pairs, first: first === null ? i : null };
    return { first: null, pairs: [...pairs, [first, i]] };
  }

  // src/rescue.mjs
  function exchange(pairs, a, b) {
    const i = pairs.findIndex((pair) => pair.includes(a));
    const j = pairs.findIndex((pair) => pair.includes(b));
    if (i < 0 || j < 0 || i === j) return null;
    return pairs.map((pair) => pair.map((n) => n === a ? b : n === b ? a : n));
  }
  function readChallenge(board2, code) {
    if (!/^[0-5]{6}$/.test(code) || new Set(code).size !== 6) return null;
    const values = Array.from(code, Number);
    const pairs = [values.slice(0, 2), values.slice(2, 4), values.slice(4, 6)];
    return bestExchange(board2, pairs) ? pairs : null;
  }
  function opening(board2, pairs) {
    const step = bestExchange(board2, pairs);
    if (!step) return null;
    const start = score(board2, pairs);
    return { start, goal: start + step.gain, pairs };
  }

  // src/letters.mjs
  function letter(board2, [a, b]) {
    const both = board2.weights[a][b];
    const totals = [a, b].map((i) => board2.entities?.[i]?.answers);
    if (!both || totals.some((n) => !Number.isSafeInteger(n) || n < both)) return null;
    return { both, pair: [a, b], totals, percent: totals.map((n) => Math.round(100 * both / n)), info: board2.evidence?.[a]?.[b] };
  }
  function dailyLetter(board2, day, skip = []) {
    const options2 = [];
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      if (skip.includes(i) && skip.includes(j)) continue;
      const item = letter(board2, [i, j]);
      if (item && item.both >= 3 && item.percent[0] !== item.percent[1]) options2.push(item);
    }
    if (!options2.length) return null;
    return options2[day % options2.length];
  }
  function recordVote(previous, day, choice, correct) {
    if (previous?.day === day) return previous;
    const streak = previous?.day === day - 1 ? previous.streak + 1 : 1;
    return { day, choice, correct, streak, played: (previous?.played || 0) + 1, wins: (previous?.wins || 0) + Number(correct) };
  }
  function koreaDay(now) {
    return Math.floor((now + 9 * 36e5) / 864e5);
  }

  // public/health.mjs
  var empty = "\uCE21\uC815 \uC815\uBCF4\uAC00 \uBE44\uC5B4 \uC788\uC5B4\uC694";
  var invalid = "\uCE21\uC815 \uC815\uBCF4\uC758 \uD615\uC2DD\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC5B4\uC694";
  function measurementMessage(body, week2) {
    if (!body.trim()) return empty;
    let info;
    try {
      info = JSON.parse(body);
    } catch {
      return invalid;
    }
    if (!info?.count || !info.week) return empty;
    if (!Number.isSafeInteger(info.count) || info.count < 1 || typeof info.week !== "string") return invalid;
    if (info.week !== week2) return "\uCE21\uC815 \uC8FC\uAC00 \uB2EC\uB77C\uC694. \uC774\uBC88 \uD310\uC744 \uB9C8\uCE58\uACE0 \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694";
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
  function monitor(byId2, date2, week2) {
    if (location.protocol === "file:") return;
    const panel = byId2("health"), retry = byId2("retry");
    function show(message) {
      panel.hidden = !message;
      panel.querySelector("span").textContent = message ? message + " \xB7 " + date2 + " \uBB38\uC81C\uB85C \uACC4\uC18D\uD560 \uC218 \uC788\uC5B4\uC694." : "";
    }
    async function checkMeasurement() {
      if (retry.disabled) return;
      window.removeEventListener("online", checkMeasurement);
      retry.disabled = true;
      const controller = new AbortController();
      const slow = setTimeout(() => show("\uCE21\uC815 \uC815\uBCF4 \uD655\uC778\uC774 \uB2A6\uC5B4\uC838\uC694"), 1500);
      const timeout = setTimeout(() => controller.abort(), 6500);
      try {
        const response = await fetch("measurement.txt", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return show("\uCE21\uC815 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC5B4\uC694 (HTTP " + response.status + ")");
        show(measurementMessage(await response.text(), week2));
      } catch {
        if (navigator.onLine === false) show("\uC624\uD504\uB77C\uC778\uC774\uC5D0\uC694. \uC5F0\uACB0\uB418\uBA74 \uB2E4\uC2DC \uD655\uC778\uD574\uC694");
        else if (controller.signal.aborted) show("\uCE21\uC815 \uC815\uBCF4 \uD655\uC778 \uC2DC\uAC04\uC774 \uCD08\uACFC\uB410\uC5B4\uC694");
        else show("\uCE21\uC815 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC5B4\uC694");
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

  // public/sticker.mjs
  var byId = (id2) => document.getElementById(id2);
  var { board, topic, week, round, id, date, traps } = JSON.parse(byId("data").textContent);
  var cards = [...document.querySelectorAll(".card")];
  var query = new URLSearchParams(location.search);
  var target = Number(query.get("beat"));
  var strongest = lockPair(board);
  var shared = query.get("w") === week && readChallenge(board, query.get("rescue"));
  var mission = shared ? opening(board, shared) : traps ? opening(board, strongest.pairs) : null;
  var rescue = !!mission && query.get("mode") !== "duo";
  var intro = byId("intro").cloneNode(true);
  var heading = byId("challenge").textContent;
  var initial = () => ({ pairs: rescue ? mission.pairs : [], first: null });
  var state = initial();
  var result;
  var comparing = false;
  var audio;
  var duo = query.get("mode") === "duo";
  var saved = [];
  var player = 0;
  var swapped = false;
  var pinned = false;
  function modeTitle() {
    byId("rescue").hidden = !mission;
    byId("rescue").setAttribute("aria-pressed", rescue);
    if (byId("finding")) {
      byId("finding").hidden = !rescue && !result;
      if (result) byId("after").after(byId("finding"));
      else byId("insight").after(byId("finding"));
    }
    if (byId("sample")) byId("sample").hidden = !rescue || !!result;
    if (!mission) return;
    byId("challenge").textContent = rescue ? shared ? "\uCE5C\uAD6C\uC758 \uD55C \uC218 \uB3C4\uC804\uC7A5" : heading : "AI\uAC00 \uAC19\uC774 \uB9D0\uD55C \uC9DD\uC740?";
    if (rescue && !shared) byId("intro").replaceChildren(...intro.cloneNode(true).childNodes);
    else byId("intro").textContent = rescue ? "\uCE5C\uAD6C\uAC00 \uB0A8\uAE34 " + mission.start + "\uC810 \uC870\uD569\uC5D0\uC11C \uB450 \uC7A5\uC744 \uBC14\uAFD4 " + mission.goal + "\uC810\uC744 \uB9CC\uB4DC\uC138\uC694." : "\uAC19\uC740 AI \uB2F5\uBCC0\uC5D0 \uC790\uC8FC \uB098\uC628 \uB450 \uC774\uB984\uC744 \uB20C\uB7EC \uC138 \uC30D\uC744 \uC644\uC131\uD558\uC138\uC694.";
  }
  var stampLinks = [...document.querySelectorAll(".stamps a")];
  function updateStamps(mark = false) {
    let done = 0;
    for (const [i, a] of stampLinks.entries()) {
      const key = ["pairs", week, id, i].join("-");
      let completed = mark && round === i;
      try {
        if (completed) localStorage.setItem(key, "1");
        completed = completed || localStorage.getItem(key) === "1";
      } catch {
      }
      if (completed) done++;
      a.classList.toggle("done", completed);
      a.setAttribute("aria-label", i + 1 + "\uD0C4" + (completed ? " \uC644\uB8CC" : ""));
    }
    byId("collected").textContent = done === stampLinks.length ? "\uBAA8\uB450 \uC644\uC131!" : done + " / " + stampLinks.length + " \uC644\uB8CC";
  }
  updateStamps();
  var chips = ["\u2460", "\u2461", "\u2462"];
  function tone(end) {
    if (!audio) return;
    const note = audio.createOscillator(), gain = audio.createGain();
    note.type = "sine";
    note.frequency.value = end;
    note.connect(gain).connect(audio.destination);
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(1e-3, audio.currentTime + 0.14);
    note.start();
    note.stop(audio.currentTime + 0.15);
  }
  function line(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }
  function renderLab(pairs, exchange2) {
    byId("lab").hidden = !result;
    if (!result) return;
    const name = (i) => board.names[i];
    const [left, right] = strongest.pair;
    const gap = result.best - strongest.ceiling;
    byId("trapTitle").textContent = gap ? "\uAC00\uC7A5 \uC13C \uC9DD\uC744 \uACE0\uB974\uBA74 " + gap + "\uC810 \uC190\uD574!" : "\uC774 \uC9DD\uC740 \uB05D\uAE4C\uC9C0 \uC9C0\uCF1C\uB3C4 \uB3FC\uC694";
    byId("trapText").textContent = name(left) + " + " + name(right) + " (" + strongest.value + "\uC810)\uC744 \uACE0\uC815\uD558\uBA74 \uCD5C\uB300 " + strongest.ceiling + "\uC810. " + (gap ? "\uB450 \uC774\uB984\uC744 \uB530\uB85C \uBB36\uC73C\uBA74 \uCD5C\uACE0 " + result.best + "\uC810\uC774\uC5D0\uC694." : "\uC774\uB300\uB85C \uCD5C\uACE0 \uC810\uC218\uC5D0 \uB3C4\uB2EC\uD560 \uC218 \uC788\uC5B4\uC694.");
    byId("pin").textContent = pinned ? "\uC6D0\uB798 \uC870\uD569\uC73C\uB85C" : "\uACE0\uC815\uD55C \uC870\uD569 \uBCF4\uAE30";
    byId("pin").setAttribute("aria-pressed", pinned);
    byId("swap").hidden = !exchange2;
    byId("swap").setAttribute("aria-pressed", swapped);
    byId("swap").textContent = swapped ? "\uC6D0\uB798 \uC870\uD569\uC73C\uB85C" : "\uAD50\uD658\uD574 \uBCF4\uAE30";
    byId("swapText").textContent = exchange2 ? name(exchange2.a) + " \u2194 " + name(exchange2.b) + " \uAD50\uD658 \uC2DC " + result.mine + "\uC810\uC5D0\uC11C " + (result.mine + exchange2.gain) + "\uC810\uC73C\uB85C \uC62C\uB77C\uC694." : result.rank === 1 ? "\uC774\uBBF8 \uCD5C\uACE0\uC758 \uC9DD\uC774\uC5D0\uC694. \uD55C \uC30D\uB3C4 \uBC14\uAFC0 \uD544\uC694\uAC00 \uC5C6\uC5B4\uC694." : "\uD55C \uBC88\uC758 \uAD50\uD658\uC73C\uB85C\uB294 \uC810\uC218\uAC00 \uC624\uB974\uC9C0 \uC54A\uC544\uC694. \uC138 \uC30D\uC744 \uBAA8\uB450 \uBC14\uAFD4 \uBCF4\uC138\uC694.";
    const list = byId("proofRows");
    list.replaceChildren();
    for (const [a, b] of pairs) {
      const info = board.evidence?.[a]?.[b];
      const row = line("p", "");
      for (const i of [a, b]) {
        const slug = board.entities?.[i]?.slug;
        if (i === b) row.append(" + ");
        if (!slug) {
          row.append(name(i));
          continue;
        }
        const link = line("a", name(i));
        link.href = "https://www.genrank.com/ko-kr/e/" + encodeURIComponent(slug);
        link.target = "_blank";
        link.rel = "noopener";
        row.append(link);
      }
      const n = board.weights[a][b];
      const evidence = week === "practice" ? "\uC5F0\uC2B5\uC6A9 \uAC00\uC0C1 \uC218\uCE58" : info ? "\uC9C8\uBB38 " + info.questions + "\uAC1C \xB7 \uCE21\uC815 \uCC44\uB110 " + info.surfaces + "\uAC1C" : "\uACF5\uB3D9 \uC5B8\uAE09 \uC9D1\uACC4";
      row.append(line("span", evidence + " \xB7 \uD568\uAED8 \uB098\uC628 \uB2F5\uBCC0 " + n + "\uAC74"));
      list.append(row);
    }
  }
  function renderDuel() {
    byId("solo").setAttribute("aria-pressed", !duo && !rescue);
    byId("duo").setAttribute("aria-pressed", duo);
    byId("turn").textContent = !duo ? "15\uAC00\uC9C0 \uC870\uD569 \uC911 1\uC704\uC5D0 \uB3C4\uC804!" : result ? "\uB450 \uC0AC\uB78C\uC758 \uACB0\uACFC" : saved.length ? "\uB450 \uBC88\uC9F8 \uC0AC\uB78C \uCC28\uB840" : "\uCCAB \uBC88\uC9F8 \uC0AC\uB78C \uCC28\uB840";
    byId("players").hidden = !duo || !result;
    const next = document.querySelector(".actions a");
    const url = new URL(next.href);
    if (duo) url.searchParams.set("mode", "duo");
    else url.searchParams.delete("mode");
    next.href = url.href;
    byId("check").textContent = !duo ? "\uC810\uC218 \uD655\uC778\uD558\uAE30" : saved.length ? "\uC2B9\uBD80 \uD655\uC778\uD558\uAE30" : "\uAC00\uB9AC\uACE0 \uCE5C\uAD6C\uC5D0\uAC8C \uB118\uAE30\uAE30";
    if (!duo || !result) return;
    const [a, b] = saved.map((p) => score(board, p));
    byId("receiptTitle").textContent = a === b ? "\uBB34\uC2B9\uBD80!" : (a > b ? "\uCCAB \uBC88\uC9F8" : "\uB450 \uBC88\uC9F8") + " \uC0AC\uB78C \uC2B9\uB9AC!";
    for (const [i, n] of [a, b].entries()) {
      const button = byId("p" + (i + 1));
      button.textContent = i + 1 + "\uBC88 \xB7 " + n + "\uC810";
      button.setAttribute("aria-pressed", player === i);
    }
    byId("status").textContent = pinned ? "\uAC00\uC7A5 \uC13C \uC9DD \uACE0\uC815" : comparing ? "\uCD5C\uACE0 \uC870\uD569" : player + 1 + "\uBC88\uC758 " + (swapped ? "\uAD50\uD658 \uC2E4\uD5D8" : "\uC870\uD569 \xB7 15\uAC00\uC9C0 \uC911 " + result.rank + "\uC704");
  }
  function render() {
    modeTitle();
    const exchange2 = result && bestExchange(board, state.pairs);
    const pairs = pinned ? strongest.pairs : comparing ? result.optimal : swapped ? exchange2.next : state.pairs;
    const ready = pairs.length === 3;
    const challenge = query.get("w") === week && query.has("beat") && Number.isSafeInteger(target) && target >= 0 && target <= solve(board).best;
    cards.forEach((card, i) => {
      const k = pairs.findIndex((pair) => pair.includes(i));
      const pressed = state.first === i;
      card.dataset.pair = k + 1;
      card.setAttribute("aria-pressed", pressed || k >= 0);
      card.classList.toggle("picked", pressed);
      card.querySelector("small").textContent = k >= 0 ? chips[k] : pressed ? "\u2713" : "";
      card.setAttribute("aria-label", board.names[i] + (k >= 0 ? " " + (k + 1) + "\uBC88 \uC9DD" : ""));
      card.disabled = !!result;
    });
    byId("hint").textContent = result ? comparing ? "\uCD5C\uACE0 \uC810\uC218 \uC870\uD569\uC744 \uBCF4\uACE0 \uC788\uC5B4\uC694" : swapped ? "\uB450 \uC7A5\uC744 \uB9DE\uBC14\uAFBC \uC870\uD569\uC774\uC5D0\uC694" : duo ? player + 1 + "\uBC88\uC774 \uACE0\uB978 \uC870\uD569\uC774\uC5D0\uC694" : "\uB0B4\uAC00 \uACE0\uB978 \uC870\uD569\uC774\uC5D0\uC694" : ready ? "\uC138 \uC30D \uC644\uC131! \uC810\uC218\uB97C \uD655\uC778\uD558\uC138\uC694." : state.first !== null ? board.names[state.first] + "\uC758 \uC9DD\uC744 \uACE8\uB77C \uC8FC\uC138\uC694" : ["\uCCAB \uBC88\uC9F8", "\uB450 \uBC88\uC9F8", "\uB9C8\uC9C0\uB9C9"][pairs.length] + " \uC9DD\uC744 \uACE8\uB77C \uC8FC\uC138\uC694";
    byId("check").disabled = !ready;
    byId("check").hidden = !!result || rescue;
    byId("after").hidden = !result;
    byId("reset").disabled = !pairs.length && state.first === null;
    byId("receiptTitle").textContent = comparing ? "\uCD5C\uACE0 \uC870\uD569 \uC601\uC218\uC99D" : swapped ? "\uAD50\uD658 \uC601\uC218\uC99D" : "\uB0B4 \uC9DD\uAFCD \uC601\uC218\uC99D";
    byId("status").textContent = swapped ? "\uAD50\uD658\uC73C\uB85C +" + exchange2.gain + "\uC810" : comparing ? "\uB0B4 \uC810\uC218 " + result.mine + "\uC810 \u2192 \uCD5C\uACE0 " + result.best + "\uC810" : result ? (result.rank === 1 ? "\uCD5C\uACE0 \uC870\uD569\uC744 \uCC3E\uC558\uC5B4\uC694!" : "\uB0B4 \uC870\uD569\uC740 15\uAC00\uC9C0 \uC911 " + result.rank + "\uC704") + (challenge ? " \xB7 \uCE5C\uAD6C\uC640 " + (result.mine === target ? "\uB3D9\uC810" : result.mine > target ? "\uB300\uACB0 \uC2B9\uB9AC" : "\uB300\uACB0 \uD328\uBC30") : "") : challenge ? "\uCE5C\uAD6C\uC758 " + target + "\uC810\uC5D0 \uB3C4\uC804\uD558\uC138\uC694" : query.has("w") && week !== query.get("w") ? "\uCE21\uC815 \uC8FC\uAC00 \uBC14\uB00C\uC5B4 \uC0C8 \uBB38\uC81C\uB97C \uC5F4\uC5C8\uC5B4\uC694." : pairs.length + " / 3\uC30D \uC120\uD0DD";
    byId("pairs").replaceChildren();
    for (let i = 0; i < 3; i++) {
      const pair = pairs[i];
      const li = line("li", "");
      li.dataset.pair = pair ? i + 1 : 0;
      li.append(line("b", chips[i]), line("span", pair ? pair.map((j) => board.names[j]).join(" + ") : "\uC9DD\uC744 \uAE30\uB2E4\uB824\uC694"), line("em", pair && (result || rescue) ? score(board, [pair]) + "\uC810" : "\u2014"));
      byId("pairs").append(li);
    }
    byId("total").replaceChildren(line("span", result ? "\uD569\uACC4" : "\uACF5\uB3D9 \uC5B8\uAE09 1\uD68C\uB2F9 1\uC810"), line("b", result || rescue ? score(board, pairs) + "\uC810" : "? \uC810"));
    byId("insight").hidden = !result;
    if (result) {
      const [a, b] = pairs.slice().sort((p, q) => score(board, [q]) - score(board, [p]))[0];
      byId("insight").textContent = board.weights[a][b] === 0 ? "\uC138 \uC30D \uBAA8\uB450 \uD568\uAED8 \uB098\uC628 \uC801\uC774 \uC5C6\uC5B4\uC694. \uC9DD\uC744 \uBC14\uAFD4 \uBCF4\uC138\uC694." : board.names[a] + " \xB7 " + board.names[b] + " \uB450 \uC774\uB984\uC774 " + (week === "practice" ? "\uC5F0\uC2B5 \uB370\uC774\uD130\uC5D0\uC11C " : "4\uC8FC\uAC04 ") + board.weights[a][b] + "\uD68C \uD568\uAED8 \uB098\uC654\uC5B4\uC694.";
    }
    byId("compare").textContent = comparing ? "\uB0B4 \uC870\uD569\uC73C\uB85C \uB3CC\uC544\uAC00\uAE30" : "\uCD5C\uACE0 \uC870\uD569 \uBCF4\uAE30  +" + (result?.best - result?.mine || 0) + "\uC810";
    byId("compare").hidden = result?.rank === 1;
    renderDuel();
    byId("invite").hidden = !result || !exchange2 && !rescue;
    byId("again").hidden = !rescue;
    byId("invite").textContent = rescue ? "\uC774 \uBB38\uC81C\uB85C \uCE5C\uAD6C\uC5D0\uAC8C \uB3C4\uC804" : "\uB0B4 \uC870\uD569\uC73C\uB85C \uB4A4\uC9D1\uAE30 \uCD9C\uC81C";
    if (rescue) {
      const { start, goal } = mission;
      byId("turn").textContent = start + " \u2192 " + goal + "\uC810";
      if (!comparing && !pinned && !swapped) {
        const won = result?.mine === goal;
        byId("receiptTitle").textContent = !result ? "\uAD50\uD658 \uC804 \uC601\uC218\uC99D" : won ? "\uB4A4\uC9D1\uAE30 \uC131\uACF5!" : "\uB2E4\uC2DC \uB3C4\uC804\uD574 \uBCFC\uAE4C\uC694?";
        byId("status").textContent = result ? start + " \u2192 " + result.mine + "\uC810 \xB7 " + (won ? "\uBAA9\uD45C \uB2EC\uC131!" : "\uBAA9\uD45C " + goal + "\uC810") : "\uB450 \uC7A5\uB9CC \uBC14\uAFD4 +" + (goal - start) + "\uC810\uC5D0 \uB3C4\uC804!";
        byId("hint").textContent = result ? won ? "\uC131\uACF5! " + goal + "\uC810 \uC644\uC131" : result.mine + "\uC810! \uB2E4\uC2DC \uACE8\uB77C \uBCF4\uC138\uC694" : state.first === null ? "\uB2E4\uB978 \uC0C9 \uB450 \uC7A5\uC744 \uB20C\uB7EC " + goal + "\uC810 \uB9CC\uB4E4\uAE30" : "\uB2E4\uB978 \uC0C9 \uD55C \uC7A5\uC744 \uB354 \uB20C\uB7EC\uC694";
      }
    }
    if (pinned) {
      byId("hint").textContent = "\u2460\uBC88 \uC9DD\uC744 \uACE0\uC815\uD55C \uCD5C\uACE0 \uC870\uD569\uC774\uC5D0\uC694";
      if (!duo) byId("receiptTitle").textContent = "\uD55C \uC30D \uACE0\uC815 \uC601\uC218\uC99D";
      byId("status").textContent = "\uACE0\uC815 \uC2DC " + strongest.ceiling + "\uC810 \xB7 \uC804\uCCB4 \uCD5C\uACE0 " + result.best + "\uC810";
    }
    if (pinned || swapped) {
      byId("compare").hidden = false;
      byId("compare").textContent = "\uC804\uCCB4 \uCD5C\uACE0 \uC870\uD569 \uBCF4\uAE30";
    }
    renderLab(pairs, exchange2);
  }
  cards.forEach((c, i) => c.addEventListener("click", () => {
    if (result) return;
    if (rescue) {
      const first = state.first;
      if (first === null || first === i) state.first = first === null ? i : null;
      else {
        const pairs = exchange(state.pairs, first, i);
        if (!pairs) {
          byId("hint").textContent = "\uAC19\uC740 \uC9DD\uC774\uC5D0\uC694. \uB2E4\uB978 \uC0C9\uC744 \uACE8\uB77C\uC694";
          return;
        }
        state = { first: null, pairs };
        result = solve(board, pairs);
        if (result.mine === mission.goal) updateStamps(true);
      }
      tone(result ? 740 : 490);
      render();
      if (result && innerWidth <= 760) document.querySelector(".receipt").scrollIntoView({ block: "start" });
      return;
    }
    state = pick(state, i);
    tone(380 + state.pairs.length * 140 + (state.first === null ? 0 : 60));
    render();
    if (state.pairs.length === 3 && innerWidth <= 760) byId("check").scrollIntoView({ block: "nearest" });
  }));
  function reset(clearPlayers = false) {
    if (clearPlayers || result) {
      saved = [];
      player = 0;
    }
    state = initial();
    result = null;
    comparing = false;
    swapped = pinned = false;
    byId("proof").open = false;
    byId("message").textContent = "";
    byId("copy").hidden = true;
    render();
    cards[0].focus({ preventScroll: true });
  }
  byId("reset").onclick = () => reset();
  byId("again").onclick = () => {
    reset();
    byId("challenge").scrollIntoView({ block: "start" });
  };
  for (const mode of ["solo", "duo", "rescue"]) {
    byId(mode).onclick = () => {
      if (duo === (mode === "duo") && rescue === (mode === "rescue")) return;
      rescue = mode === "rescue";
      duo = mode === "duo";
      reset(true);
    };
  }
  byId("pass").oncancel = (e) => e.preventDefault();
  byId("take").onclick = () => {
    byId("pass").close();
    byId("challenge").scrollIntoView({ block: "start" });
    cards[0].focus({ preventScroll: true });
  };
  function showPlayer(i) {
    player = i;
    state = { first: null, pairs: saved[i] };
    result = solve(board, state.pairs);
    pinned = swapped = comparing = false;
    byId("message").textContent = "";
    byId("copy").hidden = true;
    render();
  }
  byId("p1").onclick = () => showPlayer(0);
  byId("p2").onclick = () => showPlayer(1);
  byId("check").onclick = () => {
    if (result || state.pairs.length !== 3) return;
    if (duo) {
      saved.push(state.pairs);
      if (saved.length === 1) {
        reset();
        byId("pass").showModal();
        return;
      }
      showPlayer(1);
    } else result = solve(board, state.pairs);
    updateStamps(true);
    tone(740);
    render();
    document.querySelector(".receipt").scrollIntoView({ block: "nearest" });
  };
  byId("compare").onclick = () => {
    pinned = swapped = false;
    comparing = !comparing;
    render();
    tone(600);
  };
  byId("pin").onclick = () => {
    swapped = comparing = false;
    pinned = !pinned;
    render();
    tone(640);
    if (innerWidth <= 760) document.querySelector(".album").scrollIntoView({ block: "start" });
  };
  byId("swap").onclick = () => {
    pinned = comparing = false;
    swapped = !swapped;
    render();
    tone(660);
    if (innerWidth <= 760) document.querySelector(".album").scrollIntoView({ block: "start" });
  };
  byId("save").onclick = async () => {
    const image = document.createElement("canvas");
    image.width = 1080;
    image.height = 1350;
    const ctx = image.getContext("2d");
    const text = (s, y, size, color = "#163339") => {
      ctx.fillStyle = color;
      ctx.font = "bold " + size + "px Pretendard, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s, 540, y, 885);
    };
    ctx.fillStyle = "#00614f";
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(65, 60, 950, 1230);
    text("\uC9DD\uAFCD\uBB38\uAD6C   /   " + topic + " " + (round + 1) + "\uD0C4", 190, 46);
    text(result.mine + "\uC810", 386, 155, "#00614f");
    text("15\uAC00\uC9C0 \uC870\uD569 \uC911 " + result.rank + "\uC704", 475, 54, "#bc382b");
    text("\uB0B4 \uAE30\uB85D\uC744 \uAE70 \uC218 \uC788\uC744\uAE4C?", 594, 55);
    board.names.forEach((name, i) => {
      const x = 112 + i % 2 * 442, y = 655 + Math.floor(i / 2) * 126;
      ctx.fillStyle = ["#ffe271", "#ffab99", "#a8ccff"][i % 3];
      ctx.fillRect(x, y, 415, 101);
      ctx.fillStyle = "#163339";
      ctx.font = "bold 43px Pretendard, sans-serif";
      ctx.fillText(name, x + 208, y + 65, 382);
    });
    text("\uB450 \uC774\uB984\uC774 \uAC19\uC740 AI \uB2F5\uBCC0\uC5D0 \uB098\uC624\uBA74 1\uC810", 1100, 39);
    text(week === "practice" ? "\uC5F0\uC2B5\uC6A9 \uAC00\uC0C1 \uB370\uC774\uD130" : "\uCD9C\uCC98: GenRank.com  \xB7  " + date, 1195, 34);
    const a = document.createElement("a");
    a.href = image.toDataURL("image/png");
    a.download = "\uC9DD\uAFCD\uBB38\uAD6C-" + id + "-" + (round + 1) + ".png";
    a.click();
  };
  byId("help").onclick = () => byId("guide").showModal();
  function dailyPost() {
    const key = "jjakkung-post-v1";
    const day = koreaDay(Date.now());
    const mail = dailyLetter(board, day, strongest.pair);
    if (!mail) {
      byId("daily").hidden = true;
      return;
    }
    let record, local = true;
    try {
      record = JSON.parse(localStorage.getItem(key));
    } catch {
      local = false;
    }
    const refresh = () => {
      const done = record?.day === day;
      byId("daily").textContent = done ? "\u2709 \uC624\uB298\uC758 \uD3B8\uC9C0 \xB7 " + record.streak + "\uC77C \uC5F0\uC18D \uCC38\uC5EC" : "\u2709 \uC624\uB298\uC758 \uC9DD\uC0AC\uB791 \uD034\uC988 \xB7 \uB9E4\uC77C \uD55C \uD1B5";
      byId("postDate").textContent = new Date(day * 864e5).toISOString().slice(0, 10);
      byId("choices").replaceChildren();
      byId("answer").replaceChildren();
      byId("history").textContent = !local ? "\uC800\uC7A5\uD560 \uC218 \uC5C6\uC5B4 \uC774\uBC88 \uD654\uBA74\uC5D0\uC11C\uB9CC \uBCF4\uC5EC \uB4DC\uB824\uC694." : record ? "\uB204\uC801 " + record.played + "\uC77C \xB7 \uC815\uB2F5 " + record.wins + "\uD68C \xB7 " + record.streak + "\uC77C \uC5F0\uC18D \uCC38\uC5EC" : "\uCCAB \uD3B8\uC9C0\uB97C \uC5F4\uC5B4 \uC5F0\uC18D \uAE30\uB85D\uC5D0 \uB3C4\uC804\uD558\uC138\uC694.";
      if (done) {
        byId("answer").append(line("strong", record.correct ? "\uC815\uB2F5!" : "\uC544\uC26C\uC6CC\uC694. \uB450 \uBE44\uC728\uC744 \uBE44\uAD50\uD574 \uBCF4\uC138\uC694."));
        byId("answer").append(line("p", record.explanation));
        return;
      }
      mail.pair.forEach((i, k) => {
        const vote = line("button", board.names[i]);
        vote.onclick = () => {
          if (day !== koreaDay(Date.now())) {
            dailyPost();
            return;
          }
          record = recordVote(record, day, k, mail.percent[k] > mail.percent[1 - k]);
          record.explanation = mail.pair.map((j, n) => board.names[j] + " " + mail.both + "/" + mail.totals[n] + "\uAC74 (" + mail.percent[n] + "%)").join(" \xB7 ") + " \u2014 \uACF5\uD1B5 \uB2F5\uBCC0 \uC218\uB294 \uAC19\uC544\uB3C4 \uAC01 \uC774\uB984\uC774 \uB4F1\uC7A5\uD55C \uC804\uCCB4 \uB2F5\uBCC0 \uC218\uAC00 \uB2EC\uB77C\uC694.";
          try {
            localStorage.setItem(key, JSON.stringify(record));
          } catch {
            local = false;
          }
          refresh();
        };
        byId("choices").append(vote);
      });
    };
    refresh();
  }
  if (byId("daily")) {
    dailyPost();
    byId("daily").onclick = () => {
      dailyPost();
      byId("letter").showModal();
    };
    byId("seal").onclick = () => byId("letter").close();
  }
  monitor(byId, date, week);
  byId("close").onclick = () => byId("guide").close();
  byId("sound").onclick = async () => {
    if (audio) {
      await audio.close();
      audio = null;
    } else if (window.AudioContext) {
      audio = new AudioContext();
      tone(550);
    }
    byId("sound").textContent = audio ? "\uC18C\uB9AC \uCF2C" : "\uC18C\uB9AC \uB054";
    byId("sound").setAttribute("aria-pressed", !!audio);
  };
  byId("share").onclick = () => sendChallenge(false);
  byId("invite").onclick = () => sendChallenge(true);
  async function sendChallenge(invite) {
    if (location.protocol === "file:") {
      byId("message").textContent = "\uC624\uD504\uB77C\uC778\uC5D0\uC11C\uB294 \uB3C4\uC804\uC7A5 \uC774\uBBF8\uC9C0\uB97C \uC800\uC7A5\uD574 \uBCF4\uB0B4\uC138\uC694.";
      return;
    }
    const link = new URL(id + "-" + (round + 1) + ".html", location.href);
    const puzzle = invite && (rescue ? mission : opening(board, state.pairs));
    link.search = new URLSearchParams(puzzle ? { rescue: puzzle.pairs.flat().join(""), w: week } : { beat: result.mine, w: week });
    const text = puzzle ? "\uC9DD\uAFCD\uBB38\uAD6C \xB7 \uB450 \uC7A5\uB9CC \uBC14\uAFD4 " + puzzle.start + "\uC810\uC744 " + puzzle.goal + "\uC810\uC73C\uB85C \uB9CC\uB4E4 \uC218 \uC788\uC744\uAE4C?" : "\uC9DD\uAFCD\uBB38\uAD6C " + topic + " " + (round + 1) + "\uD0C4\uC5D0\uC11C " + result.mine + "\uC810! \uB0B4 \uAE30\uB85D\uC744 \uB118\uC744 \uC218 \uC788\uC744\uAE4C?";
    const local = ["localhost", "127.0.0.1"].includes(link.hostname);
    try {
      if (navigator.share && !local) await navigator.share({ title: "\uC9DD\uAFCD\uBB38\uAD6C", text, url: link.href });
      else {
        await navigator.clipboard.writeText(text + " " + link.href);
        byId("message").textContent = local ? "\uC774 PC\uC5D0\uC11C\uB9CC \uC5F4\uB9AC\uB294 \uC5F0\uC2B5 \uB9C1\uD06C\uB97C \uBCF5\uC0AC\uD588\uC5B4\uC694." : "\uB3C4\uC804\uC7A5\uC744 \uBCF5\uC0AC\uD588\uC5B4\uC694.";
      }
    } catch (error) {
      if (error.name === "AbortError") return;
      byId("copy").value = link.href;
      byId("copy").hidden = false;
      byId("copy").select();
      byId("message").textContent = "\uC120\uD0DD\uB41C \uC8FC\uC18C\uB97C \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.";
    }
  }
  render();
})();
