(() => {
  // src/matinee.mjs
  function score(items2) {
    let mask = 0, mentions = 0;
    for (const item of items2) {
      if (!Number.isInteger(item?.mask) || item.mask < 1 || item.mask > 63) throw Error("\uC5EC\uC12F \uC88C\uC11D\uC744 \uBC97\uC5B4\uB09C \uCE74\uB4DC\uC785\uB2C8\uB2E4.");
      mask |= item.mask;
      mentions += bits(item.mask);
    }
    const filled = bits(mask);
    const overlap = mentions - filled;
    return { mask, filled, overlap, perfect: filled === 6 && overlap === 0 };
  }
  function bits(mask) {
    let count = 0;
    while (mask) {
      mask &= mask - 1;
      count++;
    }
    return count;
  }
  function compare(weeks2, ids) {
    const rounds = weeks2.map(({ masks }) => score(ids.map((i) => ({ mask: masks[i] })).filter((t) => t.mask !== 0)));
    return { rounds, total: rounds.reduce((sum, r) => sum + r.filled, 0) };
  }
  function challenge(weeks2) {
    let best = 0, winners = 0;
    const n = weeks2[0].masks.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
      const { total } = compare(weeks2, [a, b, c]);
      if (total > best) {
        best = total;
        winners = 0;
      }
      if (total === best) winners++;
    }
    return { best, winners };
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
  function monitor(byId2, date, week2) {
    if (location.protocol === "file:") return;
    const panel = byId2("health"), retry = byId2("retry");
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

  // src/showtime.mjs
  var validName = (s) => typeof s === "string" && s.length > 0 && s.length <= 100 && s.trim() === s && !/[\x00-\x1f\x7f<>]/.test(s);
  function validLineup(names) {
    return Array.isArray(names) && [2, 3].includes(names.length) && new Set(names).size === names.length && [...names].every(validName);
  }
  function leaders(names, counts) {
    if (!validLineup(names) || !Array.isArray(counts) || counts.length !== names.length || ![...counts].every((n) => Number.isSafeInteger(n) && n >= 0)) return null;
    const total = counts.reduce((sum, n) => sum + n, 0);
    if (total < 2 || !Number.isSafeInteger(total)) return null;
    const max = Math.max(...counts);
    return names.filter((_, i) => counts[i] === max);
  }
  function safeLink(raw) {
    try {
      const url = new URL(raw);
      return url.protocol === "https:" && !url.username && !url.password && url.hash ? url.href : "";
    } catch {
      return "";
    }
  }
  function fold(line) {
    const encoder = new TextEncoder();
    let result2 = "", size = 0;
    for (const char of line) {
      const bytes = encoder.encode(char).length;
      if (size + bytes > 75) {
        result2 += "\r\n ";
        size = 1;
      }
      result2 += char;
      size += bytes;
    }
    return result2;
  }
  var stamp = (ms) => new Date(ms).toISOString().slice(0, 19).replace(/[-:]/g, "") + "Z";
  function calendar(summary, start2, now, url) {
    const uid = crypto.getRandomValues(new Uint32Array(4)).join("-");
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Jjakkung//Matinee//KO",
      "BEGIN:VEVENT",
      "UID:" + uid + "@jjakkung.invalid",
      "DTSTAMP:" + stamp(now),
      "DTSTART:" + stamp(start2),
      "SUMMARY:" + summary.replace(/[\\,;]/g, "\\$&")
    ];
    if (url) lines.push("URL:" + url);
    return [...lines, "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
  }
  function showtimePlan({ theme: theme2, name, when = "", url }, now = Date.now()) {
    if (!validName(name) || !["film", "play"].includes(theme2) || !Number.isFinite(now) || Math.abs(now) > 864e13) return null;
    const link = safeLink(url);
    const title = (theme2 === "film" ? "\uC601\uD654 \uBAA8\uC784" : "\uBCF4\uB4DC\uAC8C\uC784 \uBAA8\uC784") + " \u3008" + name + "\u3009";
    const lines = [title];
    let ics = null;
    if (when !== "") {
      if (typeof when !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when)) return null;
      const clock = /* @__PURE__ */ new Date(when + "Z");
      const start2 = clock.getTime() - 9 * 36e5;
      if (!Number.isFinite(start2) || clock.toISOString().slice(0, 16) !== when || start2 <= now) return null;
      const day = "\uC77C\uC6D4\uD654\uC218\uBAA9\uAE08\uD1A0"[clock.getUTCDay()];
      lines.push(when.slice(0, 10) + " (" + day + ") " + when.slice(11) + " \uD55C\uAD6D \uC2DC\uAC04");
      ics = calendar(title, start2, now, link);
    }
    if (link) lines.push("\uC6B0\uB9AC\uAC00 \uACE0\uB978 \uD6C4\uBCF4 \uBCF4\uAE30\n" + link);
    return { text: lines.join("\n"), ics };
  }

  // public/showtime.mjs
  function element(tag, text = "", id = "") {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (id) el.id = id;
    return el;
  }
  function button(text, id, action) {
    const el = element("button", text, id);
    el.type = "button";
    el.onclick = action;
    return el;
  }
  function appointment(details) {
    const box = element("div", "", "showPlan");
    const label = element("label", "\uC57D\uC18D \uC77C\uC2DC \xB7 \uD55C\uAD6D \uC2DC\uAC04 (\uC120\uD0DD)");
    const input = element("input", "", "showWhen");
    input.type = "datetime-local";
    label.htmlFor = input.id;
    const status = element("p", "", "planStatus");
    status.setAttribute("role", "status");
    input.setAttribute("aria-describedby", status.id);
    const fallback = element("textarea", "", "manualPlan");
    fallback.readOnly = true;
    fallback.rows = 4;
    fallback.setAttribute("aria-label", "\uC9C1\uC811 \uBCF5\uC0AC\uD560 \uC57D\uC18D \uBB38\uAD6C");
    const copy = button("\uC57D\uC18D \uBB38\uAD6C \uBCF5\uC0AC", "copyPlan", async () => {
      const plan = refresh();
      if (!plan) return;
      try {
        await navigator.clipboard.writeText(plan.text);
        status.textContent = "\uBCF5\uC0AC\uD588\uC5B4\uC694. \uAC00\uC871 \uB300\uD654\uBC29\uC5D0 \uBD99\uC5EC \uB123\uC5B4 \uBCF4\uC138\uC694.";
      } catch {
        fallback.value = plan.text;
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
        status.textContent = "\uC544\uB798 \uBB38\uAD6C\uB97C \uC9C1\uC811 \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.";
      }
    });
    const save = button("\uC77C\uC815 \uD30C\uC77C \uBC1B\uAE30 (.ics)", "saveCalendar", () => {
      const plan = refresh();
      if (!plan?.ics) return;
      try {
        const link = element("a");
        link.download = "\uBE48\uC790\uB9AC\uADF9\uC7A5.ics";
        link.href = URL.createObjectURL(new Blob([plan.ics], { type: "text/calendar;charset=utf-8" }));
        setTimeout(() => URL.revokeObjectURL(link.href), 3e4);
        link.click();
        status.textContent = "\uBC1B\uC740 \uD30C\uC77C\uC744 \uCE98\uB9B0\uB354\uB85C \uC5F4\uC5B4 \uC77C\uC815\uC744 \uCD94\uAC00\uD558\uC138\uC694.";
      } catch {
        status.textContent = "\uD30C\uC77C\uC744 \uB9CC\uB4E4\uC9C0 \uBABB\uD588\uC5B4\uC694. \uC57D\uC18D \uBB38\uAD6C\uB97C \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.";
      }
    });
    function refresh() {
      const plan = input.validity.badInput ? null : showtimePlan({ ...details, when: input.value });
      fallback.hidden = true;
      save.hidden = !plan?.ics;
      copy.disabled = !plan;
      input.setAttribute("aria-invalid", String(!plan));
      status.textContent = !plan ? "\uC9C0\uAE08\uBCF4\uB2E4 \uB2A6\uC740 \uB0A0\uC9DC\uC640 \uC2DC\uAC04\uC744 \uBAA8\uB450 \uC785\uB825\uD574 \uC8FC\uC138\uC694." : plan.ics ? "\uC77C\uC815 \uD30C\uC77C\uB85C \uC800\uC7A5\uD574\uC694. \uC608\uB9E4\uB098 \uC790\uB3D9 \uC804\uC1A1\uC740 \uD558\uC9C0 \uC54A\uC544\uC694." : "\uC2DC\uAC04\uC744 \uC815\uD558\uBA74 \uCE98\uB9B0\uB354 \uD30C\uC77C\uB3C4 \uBC1B\uC744 \uC218 \uC788\uC5B4\uC694.";
      return plan;
    }
    input.oninput = refresh;
    refresh();
    box.append(label, input, copy, save, status, fallback);
    return box;
  }
  function openShowtime({ names, theme: theme2, week: week2, url }) {
    if (document.getElementById("showtime") || !validLineup(names) || !["film", "play"].includes(theme2)) return;
    const previous = document.activeElement;
    const dialog = element("dialog", "", "showtime");
    dialog.setAttribute("aria-labelledby", "voteStep");
    const head = element("header");
    const close = button("\xD7", "showtimeClose", () => dialog.close());
    close.setAttribute("aria-label", "\uD22C\uD45C \uB2EB\uAE30");
    head.append(element("strong", "\uBE48\uC790\uB9AC \uADF9\uC7A5 \xB7 \uAC00\uC871 \uD22C\uD45C"), close);
    const main = element("div", "", "voteBody");
    const foot = element("footer", "GenRank.com \xB7 " + week2 + " \uAE30\uC900");
    dialog.append(head, main, foot);
    dialog.onclose = () => {
      dialog.remove();
      previous?.focus({ preventScroll: true });
    };
    document.body.append(dialog);
    const counts = names.map(() => 0);
    const total = () => counts.reduce((sum, n) => sum + n, 0);
    function step(caption, title, ...content) {
      const h = element("h2", title, "voteStep");
      h.tabIndex = -1;
      main.replaceChildren(element("small", caption), h, ...content);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      h.focus({ preventScroll: true });
    }
    function choices(id, items2, pick) {
      const list = element("div", "", id);
      items2.forEach((name, i) => list.append(button(name, "", () => pick(name, i))));
      return list;
    }
    function vote() {
      step(
        total() + 1 + "\uBC88\uC9F8 \uCC28\uB840",
        theme2 === "film" ? "\uAC19\uC774 \uBCFC \uC601\uD654\uB294?" : "\uAC19\uC774 \uD560 \uAC8C\uC784\uC740?",
        element("p", "\uD558\uB098\uB97C \uB204\uB974\uBA74 \uC120\uD0DD\uC774 \uAC00\uB824\uC838\uC694."),
        choices("voteChoices", names, (_, i) => {
          counts[i]++;
          pass();
        })
      );
    }
    function pass() {
      const next = button("\uB2E4\uC74C \uC0AC\uB78C \uD22C\uD45C\uD558\uAE30", "passVote", vote);
      const done = button("\uD22C\uD45C \uB9C8\uCE58\uACE0 \uACB0\uACFC \uBCF4\uAE30", "closeVote", tally);
      step(
        total() + "\uBA85 \uD22C\uD45C \uC644\uB8CC",
        "\uD55C \uD45C\uB97C \uAC00\uB838\uC5B4\uC694",
        element("p", "\uB2E4\uC74C \uC0AC\uB78C\uC5D0\uAC8C \uD734\uB300\uD3F0\uC744 \uAC74\uB124\uC8FC\uC138\uC694."),
        next,
        total() >= 2 ? done : element("p", "\uB450 \uBA85\uBD80\uD130 \uACB0\uACFC\uB97C \uBCFC \uC218 \uC788\uC5B4\uC694.")
      );
    }
    function scores() {
      const list = element("ul", "", "voteCounts");
      names.forEach((name, i) => {
        const item = element("li");
        item.append(element("span", name), element("b", counts[i] + "\uD45C"));
        list.append(item);
      });
      return list;
    }
    function tally() {
      const top2 = leaders(names, counts);
      if (top2.length === 1) return result2(top2[0]);
      step(
        total() + "\uBA85 \uD22C\uD45C \xB7 \uACF5\uB3D9 1\uC704",
        "\uB3D9\uC810\uC774\uC5D0\uC694!",
        scores(),
        element("p", "\uC0C1\uC758\uD574\uC11C \uC544\uB798 \uD6C4\uBCF4 \uC911 \uD558\uB098\uB97C \uC815\uD574 \uC8FC\uC138\uC694."),
        choices("tieChoices", top2, (name) => result2(name, true))
      );
    }
    function result2(name, tied = false) {
      step(
        total() + "\uBA85 \uD22C\uD45C \xB7 " + (tied ? "\uB3D9\uC810 \uD6C4 \uD568\uAED8 \uACB0\uC815" : "\uCD5C\uB2E4 \uB4DD\uD45C"),
        "\uC6B0\uB9AC\uC758 \uC120\uD0DD",
        element("strong", name, "voteWinner"),
        scores(),
        appointment({ name, theme: theme2, url })
      );
    }
    vote();
  }

  // public/stage.mjs
  var byId = (id) => document.getElementById(id);
  var { week, level, prior } = JSON.parse(byId("show").textContent);
  var { items, limit, theme } = level;
  var tickets = [...byId("bill").children];
  var seats = [...document.querySelectorAll(".seat")];
  var spaces = (mask) => seats.flatMap((_, i) => mask & 1 << i ? [i + 1] : []);
  var key = "theater-v1-" + week;
  var labels = (chosen2) => chosen2.map((i) => items[i].name).join(" \xB7 ");
  var top = Array.from({ length: limit }, (_, i) => i);
  var chosen = [];
  var focus = -1;
  var won = false;
  var result = (ids) => score(ids.map((i) => items[i]));
  var weeks = [{ week, masks: items.map((t) => t.mask) }, ...prior];
  var goal = prior.length ? challenge(weeks) : null;
  var hall = document.querySelector(".chairs");
  var longRun = false;
  function mode(active) {
    if (!goal) return;
    longRun = active;
    byId("marathon").setAttribute("aria-pressed", String(active));
    byId("marathon").textContent = active ? "\uD55C \uC8FC\uB85C \uB3CC\uC544\uAC00\uAE30" : "3\uC8FC \uB3C4\uC804";
    document.querySelector(".intro h2").textContent = active ? "\uC138 \uD3B8\uC73C\uB85C 3\uC8FC \uCD5C\uACE0\uC810 " + goal.best + "\uC810\uC5D0 \uB3C4\uC804" : "\uC138 \uD3B8\uC73C\uB85C \uC5EC\uC12F \uC790\uB9AC\uB97C \uCC44\uC6CC\uC694";
    document.querySelector(".intro p").textContent = active ? "\uC138 \uC904\uC5D0 \uD55C \uC8FC\uC529, \uCF1C\uC9C4 \uC790\uB9AC\uB97C \uBAA8\uB450 \uB354\uD574\uC694. \uD6C4\uBCF4\uB294 \uC774\uBC88 \uC8FC\uC640 \uAC19\uC544\uC694." : "\uC758\uC790 \uD558\uB098\uAC00 AI \uB2F5\uBCC0 \uD558\uB098\uC608\uC694. \uC791\uD488\uC744 \uACE0\uB974\uBA74 \uADF8 \uC774\uB984\uC774 \uB098\uC628 \uC790\uB9AC\uC5D0 \uBD88\uC774 \uCF1C\uC838\uC694.";
    hall.classList.toggle("triple", active);
    hall.replaceChildren(...active ? weeks.flatMap(({ week: week2 }, row) => {
      const date = document.createElement("b");
      date.textContent = week2.slice(5).replace("-", "/");
      return [date, ...seats.map((_, i) => {
        const button2 = document.createElement("button");
        const index = row * 6 + i;
        button2.onclick = () => {
          focus = focus === index ? -1 : index;
          paint();
        };
        return button2;
      })];
    }) : seats);
  }
  function matches(i) {
    return focus >= 0 && !!(weeks[Math.floor(focus / 6)].masks[i] & 1 << focus % 6);
  }
  function league({ rounds, total }) {
    hall.querySelectorAll("button").forEach((button2, n) => {
      const r = Math.floor(n / 6), i = n % 6;
      const on = !!(rounds[r].mask & 1 << i);
      button2.classList.toggle("on", on);
      button2.classList.toggle("highlight", focus === n);
      button2.textContent = on ? "\u2713" : i + 1;
      button2.setAttribute("aria-label", weeks[r].week + " \uC8FC " + (i + 1) + "\uBC88 " + (on ? "\uCC44\uC6B4 \uC790\uB9AC" : "\uBE48\uC790\uB9AC") + " \uB2E8\uC11C");
    });
    byId("filled").textContent = total + "/18";
    byId("status").textContent = won ? "\uCD5C\uACE0\uC810!" : "\uBAA9\uD45C " + goal.best;
    if (focus >= 0) return;
    const tally = rounds.map((r) => r.filled).join(" + ") + " = " + total + "\uC810";
    byId("cue").textContent = won ? tally + "! \uCD5C\uACE0\uC810 \uC870\uD569\uC740 " + goal.winners + "\uAC1C\uC608\uC694." : tally + " \xB7 " + (chosen.length < limit ? "\uBE48\uC790\uB9AC\uB97C \uB20C\uB7EC \uD6C4\uBCF4\uB97C \uCC3E\uC544\uBCF4\uC138\uC694." : "\uD55C \uD3B8\uC744 \uBC14\uAFD4 \uB354 \uCC44\uC6CC \uBCF4\uC138\uC694.");
  }
  function progress() {
    let count = 0;
    try {
      if (result(chosen).filled === 6 && chosen.length === limit) localStorage.setItem(key + "-" + level.id, "1");
      for (const link of document.querySelectorAll(".more [data-id]")) {
        if (localStorage.getItem(key + "-" + link.dataset.id) === "1") {
          link.classList.add("done");
          count++;
        }
      }
      byId("record").textContent = "\uC774 \uAE30\uAE30\uC5D0\uC11C \uB9CC\uC11D " + count + " / " + document.querySelectorAll(".more [data-id]").length;
    } catch {
      byId("record").textContent = "\uC774 \uBE0C\uB77C\uC6B0\uC800\uC5D0\uC11C\uB294 \uAE30\uB85D\uC774 \uC800\uC7A5\uB418\uC9C0 \uC54A\uC544\uC694";
    }
  }
  function replay() {
    const panel = byId("past");
    const ids = chosen.length ? chosen : top;
    const heading = document.createElement("h2");
    heading.textContent = "\uAC19\uC740 \uC870\uD569\uC744 \uB2E4\uB978 \uC8FC\uC5D0 \uB300\uC785\uD558\uBA74?";
    const names = document.createElement("p");
    names.textContent = (chosen.length ? "\uB0B4 \uC120\uD0DD" : "\uC774\uBC88 \uC8FC \uB4F1\uC7A5 \uD69F\uC218 \uC0C1\uC704") + " \xB7 " + labels(ids);
    panel.replaceChildren(heading, names);
    const { rounds, total } = compare(weeks, ids);
    const totals = weeks.map(({ week: week2 }, i) => {
      const row = document.createElement("div");
      const { filled, overlap, mask } = rounds[i];
      row.className = "week";
      row.innerHTML = `<b>${week2.slice(5).replace("-", "/")} \uC8FC</b><span aria-hidden="true">${seats.map((_, i2) => '<i class="' + (mask & 1 << i2 ? "on" : "") + '"></i>').join("")}</span><strong>${filled}/6</strong><small>\uACB9\uCE68 ${overlap}</small>`;
      panel.append(row);
      return filled;
    });
    const note = document.createElement("p");
    note.textContent = totals[0] === 6 && totals.slice(1).every((n) => n < 6) ? "\uC774\uBC88 \uC8FC\uC5D0\uB9CC \uB9CC\uC11D\uC774\uC5D0\uC694. " : totals[0] < 6 && totals.slice(1).includes(6) ? "\uC9C0\uAE08\uC740 \uBE48\uC790\uB9AC\uAC00 \uC788\uC9C0\uB9CC, \uB9CC\uC11D\uC774\uB358 \uC8FC\uAC00 \uC788\uC5B4\uC694. " : "";
    note.textContent += "\uB9E4\uC8FC \uAC19\uC740 \uC9C8\uBB38\uC5D0 \uB300\uD55C \uB2F5\uBCC0 6\uAC1C\uB97C \uB530\uB85C \uC14C\uC5B4\uC694. \uC790\uB9AC \uBC88\uD638\uB294 \uC8FC\uB9C8\uB2E4 \uC0C8\uB85C \uBD99\uC5EC\uC694.";
    panel.append(note);
    const sum = document.createElement("b");
    sum.textContent = "\uD569\uACC4 " + total + "/18 \xB7 \uC774\uBC88 \uC8FC \uD6C4\uBCF4 " + level.combos + "\uC870\uD569 \uC911 \uCD5C\uACE0 " + goal.best + "\uC810 (" + goal.winners + "\uC870\uD569)";
    panel.append(sum);
  }
  function explain(match) {
    if (focus >= 0) {
      const ids = items.flatMap((_, i) => matches(i) ? [i] : []);
      return focus % 6 + 1 + "\uBC88\uC5D0 \uB098\uC628 \uD6C4\uBCF4 \xB7 " + (labels(ids) || "\uC774\uBC88 \uC8FC \uD6C4\uBCF4\uC5D0\uB294 \uC5C6\uC5B4\uC694.");
    }
    const { filled, mask, overlap, perfect } = match;
    if (!chosen.length) return "\uAC00\uC7A5 \uB9CE\uC774 \uB098\uC628 \uC791\uD488\uBD80\uD130 \uACE8\uB77C \uBCFC\uAE4C\uC694?";
    if (won) {
      if (perfect) return "\uACB9\uCE68 \uC5C6\uC774 \uB9CC\uC11D! " + level.combos + "\uAC1C \uC870\uD569 \uC911 " + level.perfect + "\uAC1C\uB9CC \uAC00\uB2A5\uD574\uC694.";
      return "\uB9CC\uC11D! " + (overlap + 6) + "\uBC88 \uB4F1\uC7A5 \xB7 \uACB9\uCE68 " + overlap + "\uD68C" + (level.perfect ? " \xB7 \uACB9\uCE68 0\uC5D0\uB3C4 \uB3C4\uC804\uD574 \uBCF4\uC138\uC694." : " \xB7 \uC774\uC81C \uD568\uAED8 \uD22C\uD45C\uD574 \uBCF4\uC138\uC694.");
    }
    const gap = spaces(63 ^ mask);
    if (chosen.length === limit) {
      const free = [...chosen].reverse().find((i) => result(chosen.filter((j) => j !== i)).filled === filled);
      return gap.join("\xB7") + "\uBC88\uC774 \uBE44\uC5C8\uC5B4\uC694. " + (free !== void 0 ? "\u2018" + items[free].name + "\u2019 \uC5C6\uC774\uB3C4 " + filled + "\uC790\uB9AC\uC608\uC694." : "\uD55C \uC7A5\uC744 \uB2E4\uC2DC \uB20C\uB7EC \uBC14\uAFD4 \uBCF4\uC138\uC694.");
    }
    if (chosen.length > 1 && items[chosen[0]].mask === items[chosen[1]].mask) return "\uB450 \uC791\uD488\uC774 \uB098\uC628 \uB2F5\uBCC0\uC774 \uB611\uAC19\uC544\uC694! \uD55C \uC7A5\uC744 \uBC14\uAFD4 \uBCF4\uC138\uC694.";
    if (gap.length === 1) return gap[0] + "\uBC88\uB9CC \uBE44\uC5C8\uC5B4\uC694. \uBE48\uC790\uB9AC\uB97C \uB20C\uB7EC \uB2E8\uC11C\uB97C \uBCF4\uC138\uC694.";
    return "\uB0A8\uC740 \uC120\uD0DD " + (limit - chosen.length) + "\uAC1C \xB7 " + (gap.length ? gap.join("\xB7") + "\uBC88\uC774 \uBE44\uC5C8\uC5B4\uC694." : "\uC5EC\uC12F \uC790\uB9AC \uBAA8\uB450 \uCF1C\uC84C\uC5B4\uC694.");
  }
  function paint() {
    const match = result(chosen);
    const combined = longRun && compare(weeks, chosen);
    won = (longRun ? combined.total === goal.best : match.filled === 6) && chosen.length === limit;
    byId("filled").textContent = match.filled + "/6";
    byId("picked").textContent = chosen.length + " / " + limit;
    byId("status").textContent = won ? "\uB9CC\uC11D!" : chosen.length ? "\uACB9\uCE68 " + match.overlap + "\uD68C" : "\uC0C1\uC601 \uC900\uBE44";
    byId("cue").textContent = explain(match);
    byId("vote").hidden = !won;
    byId("top").hidden = won || chosen.every((i) => top.includes(i)) && chosen.length === limit;
    byId("actions").hidden = byId("top").hidden && !won;
    byId("hint").textContent = focus >= 0 ? "\uB2E8\uC11C \uB2EB\uAE30" : won ? "\uC790\uB9AC \uBCF4\uAE30" : "\uBE48\uC790\uB9AC \uD78C\uD2B8";
    document.querySelector(".stage").classList.toggle("won", won);
    if (longRun) league(combined);
    else seats.forEach((seat, i) => {
      const here = chosen.filter((j) => items[j].mask & 1 << i);
      seat.classList.toggle("on", !!here.length);
      seat.classList.toggle("highlight", focus === i);
      seat.setAttribute("aria-pressed", String(focus === i));
      seat.setAttribute("aria-label", i + 1 + "\uBC88 \uC790\uB9AC, " + (here.length ? labels(here) : "\uBE48\uC790\uB9AC") + ", \uD6C4\uBCF4 \uBCF4\uAE30");
      seat.lastElementChild.textContent = here.length > 1 ? "\xD7" + here.length : here.length ? "\u2713" : "";
    });
    tickets.forEach((button2, i) => {
      button2.setAttribute("aria-pressed", String(chosen.includes(i)));
      button2.classList.toggle("match", matches(i));
    });
    if (!byId("past").hidden) replay();
    progress();
  }
  function select(indices) {
    chosen = indices;
    focus = -1;
    paint();
    if (location.hash.startsWith("#week=")) history.replaceState(null, "", location.pathname + location.search);
  }
  function toggle(button2, id) {
    const panel = byId(id);
    byId(button2).onclick = () => {
      if (panel.hidden && id === "past") replay();
      panel.hidden = !panel.hidden;
      byId(button2).setAttribute("aria-expanded", String(!panel.hidden));
      if (!panel.hidden) panel.scrollIntoView({ block: "nearest" });
    };
  }
  function restore() {
    const params = new URLSearchParams(location.hash.slice(1));
    const raw = params.get("pick");
    const ids = raw?.split(".").map(Number);
    mode(!!goal && params.get("span") === "3");
    if (params.get("week") === week && /^\d{1,2}(\.\d{1,2}){1,2}$/.test(raw) && ids.length === limit && new Set(ids).size === limit && ids.every((i) => items[i]) && (longRun ? compare(weeks, ids).total === goal.best : result(ids).filled === 6)) chosen = ids;
    else chosen = [];
    focus = -1;
    paint();
    if (raw && !chosen.length) byId("cue").textContent = "\uB2E4\uB978 \uC8FC\uCC28\uC774\uAC70\uB098 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC740 \uCD08\uB300\uC608\uC694. \uC0C8 \uC870\uD569\uC744 \uACE8\uB77C \uBCF4\uC138\uC694.";
  }
  function start() {
    monitor(byId, week + " \uC8FC", week);
    tickets.forEach((button2, i) => button2.onclick = () => {
      if (chosen.includes(i)) return select(chosen.filter((n) => n !== i));
      if (chosen.length === limit) {
        byId("cue").textContent = "\uBA3C\uC800 \uBC14\uAFC0 \uC791\uD488\uC744 \uD55C \uBC88 \uB354 \uB20C\uB7EC \uBE7C \uC8FC\uC138\uC694.";
        return;
      }
      select([...chosen, i]);
    });
    seats.forEach((seat, i) => seat.onclick = () => {
      focus = focus === i ? -1 : i;
      paint();
    });
    byId("hint").onclick = () => {
      const rows = longRun ? compare(weeks, chosen).rounds : [result(chosen)];
      const gaps = rows.flatMap((row, r) => spaces(63 ^ row.mask).map((n) => ({
        index: r * 6 + n - 1,
        options: weeks[r].masks.filter((mask) => mask & 1 << n - 1).length
      }))).filter((t) => t.options).sort((a, b) => a.options - b.options);
      focus = focus !== -1 ? -1 : gaps[0]?.index ?? 0;
      paint();
    };
    byId("top").onclick = () => select(top);
    byId("reset").onclick = () => select([]);
    byId("vote").onclick = () => {
      if (!won) return;
      const url = new URL(location.pathname, location.origin);
      url.hash = new URLSearchParams({ week, pick: chosen.join(".") }).toString();
      if (longRun) url.hash += "&span=3";
      openShowtime({ names: chosen.map((i) => items[i].name), theme, week, url: url.href });
    };
    byId("genre").onchange = (e) => location.assign(e.target.value);
    if (prior.length) {
      toggle("pastToggle", "past");
      byId("marathon").onclick = () => {
        mode(!longRun);
        select(chosen);
      };
    }
    toggle("proofToggle", "facts");
    window.addEventListener("hashchange", restore);
    restore();
  }
  if (location.search.includes("mode=focus") || /^#(detective|lab|cardSpace|write|ban|deck|inbox|today|relay|rules|album)/.test(location.hash)) {
    location.replace("film-card-0.html" + location.search + location.hash);
  } else start();
})();
