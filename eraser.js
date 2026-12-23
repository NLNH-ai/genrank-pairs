(() => {
  // src/eraser.mjs
  function record(log2, index2, choice, answer2) {
    const safe = { ...log2 };
    if (![0, 1].includes(safe[index2]) && [0, 1].includes(choice)) safe[index2] = Number(choice === answer2);
    return safe;
  }

  // src/letters.mjs
  function koreaDay(now) {
    return Math.floor((now + 9 * 36e5) / 864e5);
  }

  // public/health.mjs
  var empty = "\uCE21\uC815 \uC815\uBCF4\uAC00 \uBE44\uC5B4 \uC788\uC5B4\uC694";
  var invalid = "\uCE21\uC815 \uC815\uBCF4\uC758 \uD615\uC2DD\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC5B4\uC694";
  function measurementMessage(body, week) {
    if (!body.trim()) return empty;
    let info;
    try {
      info = JSON.parse(body);
    } catch {
      return invalid;
    }
    if (!info?.count || !info.week) return empty;
    if (!Number.isSafeInteger(info.count) || info.count < 1 || typeof info.week !== "string") return invalid;
    if (info.week !== week) return "\uCE21\uC815 \uC8FC\uAC00 \uB2EC\uB77C\uC694. \uC774\uBC88 \uD310\uC744 \uB9C8\uCE58\uACE0 \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694";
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
  function monitor(byId, date, week) {
    if (location.protocol === "file:") return;
    const panel = byId("health"), retry = byId("retry");
    function show(message) {
      panel.hidden = !message;
      panel.querySelector("span").textContent = message ? message + " \xB7 " + date + " \uBB38\uC81C\uB85C \uACC4\uC18D\uD560 \uC218 \uC788\uC5B4\uC694." : "";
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
        show(measurementMessage(await response.text(), week));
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

  // public/eraser.mjs
  var $ = (id) => document.getElementById(id);
  var { c, index } = JSON.parse($("case").textContent);
  var key = "question-eraser-" + c.week;
  var links = [...document.querySelectorAll("nav a")];
  var answer = Number(c.clue.hits[1] > 0);
  var words = [...document.querySelectorAll("#terms button")];
  var slot = koreaDay(Date.now()) % links.length;
  $("daily").href = links[slot].href;
  var log = {};
  try {
    log = JSON.parse(localStorage.getItem(key)) || {};
  } catch {
  }
  function progress() {
    let done = 0, right = 0, next;
    for (let i = 1; i <= links.length; i++) {
      const k = (index + i) % links.length;
      if ([0, 1].includes(log[k])) {
        links[k].dataset.mark = log[k] ? "\u2713" : "\xD7";
        done++;
        right += log[k];
      } else if (!next) next = links[k];
    }
    $("progress").textContent = "\uD574\uACB0 " + done + " / " + links.length + "\uAC74\u3000\xB7\u3000\uCCAB \uCD94\uB9AC \uC815\uB2F5 " + right + "\uAC74";
    if (next) $("next").href = next.href;
    else $("next").textContent = right + "\uAC1C \uC815\uB2F5 \xB7 \uB2E4\uC2DC \uD480\uAE30";
  }
  function inspect(t) {
    $("outcome").textContent = "\u2018" + t.word + "\u2019  " + t.hits[0] + " \uB300 " + t.hits[1];
    words.forEach((el) => el.setAttribute("aria-pressed", el.textContent === t.word));
    document.querySelectorAll(".proof").forEach((row, i) => {
      const n = c.sides[i].n, h = t.hits[i];
      row.querySelector("b").textContent = h + " / " + n;
      row.querySelector(".score div").replaceChildren(...Array.from({ length: n }, (_, j) => {
        const dot = document.createElement("i");
        if (j < h) dot.className = "hit";
        return dot;
      }));
    });
    const gap = Math.round(t.gap * 100);
    const tip = t.echo ? "\uC9C8\uBB38\uC5D0\uB3C4 \uC801\uD78C \uD45C\uD604\uC774\uB77C \uCD9C\uC81C\uC5D0\uC11C \uBE90\uC5B4\uC694." : t.hits.includes(0) ? "\uC9C8\uBB38\uC5D0 \uC5C6\uB294 \uB9D0\uC778\uB370 \uD55C\uCABD\uC5D0\uB9CC \uB4F1\uC7A5\uD588\uC5B4\uC694." : "\uB450 \uCABD\uC5D0 \uBAA8\uB450 \uB4F1\uC7A5\uD55C \uD45C\uD604\uC774\uC5D0\uC694.";
    $("fact").textContent = "\uB4F1\uC7A5 \uBE44\uC728 \uCC28\uC774 " + gap + "%p \xB7 " + tip;
  }
  document.querySelectorAll("[data-pick]").forEach((el, i) => el.onclick = () => {
    log = record(log, index, i, answer);
    try {
      localStorage.setItem(key, JSON.stringify(log));
    } catch {
    }
    progress();
    $("choices").hidden = true;
    $("result").hidden = false;
    $("verdict").textContent = (answer === i ? "\uB9DE\uD614\uC5B4\uC694!" : "\uC544\uC26C\uC6CC\uC694!") + " \uC815\uB2F5\uC740 " + (answer ? "B" : "A") + "\uC608\uC694.";
    inspect(c.clue);
    $("result").focus({ preventScroll: true });
    $("result").scrollIntoView({ block: "nearest" });
  });
  words.forEach((el, i) => el.onclick = () => inspect(c.terms[i]));
  $("share").onclick = async () => {
    const link = location.href.split("#")[0];
    try {
      await navigator.clipboard.writeText("\uB450 \uC9C8\uBB38 \uBAA8\uB450 " + c.name + " \uB4F1\uC7A5! AI\uAC00 \u2018" + c.clue.word + "\u2019\uAE4C\uC9C0 \uC4F4 \uAC74 \uC5B4\uB290 \uCABD\uC77C\uAE4C? " + link);
      $("share").textContent = "\uBCF5\uC0AC \uC644\uB8CC!";
    } catch {
      $("link").hidden = false;
      $("link").value = link;
      $("link").select();
    }
  };
  progress();
  monitor($, c.week + " \uC2DC\uC791 \uC8FC", c.week);
})();
