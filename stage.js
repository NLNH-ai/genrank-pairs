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
  function compare(weeks2, ids2) {
    const rounds = weeks2.map(({ masks }) => score(ids2.map((i) => ({ mask: masks[i] })).filter((t) => t.mask !== 0)));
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
        show2(measurementMessage(await response.text(), week2));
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
  function reminder(week2, url, now = Date.now()) {
    const link = safeLink(url);
    if (!link || !/^\d{4}-\d\d-\d\d$/.test(week2)) return null;
    const start2 = Date.parse(week2 + "T19:30:00+09:00") + 3 * 864e5;
    if (!Number.isFinite(start2) || start2 <= now) return null;
    return calendar("\uBE48\uC790\uB9AC \uADF9\uC7A5 \xB7 \uC6B0\uB9AC \uAC00\uC871 \uC601\uD654\uC758 \uC0C8 \uCD94\uCC9C \uD655\uC778", start2, now, link);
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
  function saveChoice(onWinner, name) {
    let message;
    try {
      message = onWinner(name);
    } catch {
      message = "\uC774 \uAE30\uAE30\uC5D0 \uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694. \uC57D\uC18D \uBB38\uAD6C\uB294 \uBCF5\uC0AC\uD560 \uC218 \uC788\uC5B4\uC694.";
    }
    const note = element("p", typeof message === "string" && message.trim() ? message : "\uC800\uC7A5 \uC5EC\uBD80\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC5B4\uC694.", "savedChoice");
    note.setAttribute("role", "status");
    return note;
  }
  function openShowtime({ names, theme: theme2, week: week2, url, onWinner, onReturn }) {
    if (document.getElementById("showtime") || !validLineup(names) || !["film", "play"].includes(theme2)) return;
    const savesChoice = typeof onWinner === "function";
    let finished = false, returnToHall = false;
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
      if (returnToHall) {
        try {
          return onReturn();
        } catch {
        }
      }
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
      const privacy = savesChoice && !total() ? [element("p", "\uCD5C\uC885 \uC120\uD0DD\uB9CC \uC774 \uAE30\uAE30\uC5D0 \uC800\uC7A5\uD574\uC694. \uAC01\uC790\uC758 \uD45C\uB294 \uB0A8\uC9C0 \uC54A\uC544\uC694.", "votePrivacy")] : [];
      step(
        total() + 1 + "\uBC88\uC9F8 \uCC28\uB840",
        theme2 === "film" ? "\uAC19\uC774 \uBCFC \uC601\uD654\uB294?" : "\uAC19\uC774 \uD560 \uAC8C\uC784\uC740?",
        element("p", "\uD558\uB098\uB97C \uB204\uB974\uBA74 \uC120\uD0DD\uC774 \uAC00\uB824\uC838\uC694."),
        choices("voteChoices", names, (_, i) => {
          counts[i]++;
          pass();
        }),
        ...privacy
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
    function scores(winner) {
      const list = element("ul", "", "voteCounts");
      names.forEach((name, i) => {
        const item = element("li");
        if (winner === name) item.className = "picked";
        const bar = element("progress");
        bar.max = total();
        bar.value = counts[i];
        bar.setAttribute("aria-hidden", "true");
        item.append(element("span", name), bar, element("b", counts[i] + "\uD45C"));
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
      if (finished) return;
      finished = true;
      const ticket = element("div", "", "winnerTicket");
      ticket.append(element("strong", name, "voteWinner"), scores(name));
      const content = [ticket];
      if (savesChoice) content.push(saveChoice(onWinner, name));
      content.push(appointment({ name, theme: theme2, url }));
      if (typeof onReturn === "function") content.push(button("\uAC00\uC871 \uAE30\uB85D \uBCF4\uAE30", "returnToHall", () => {
        returnToHall = true;
        dialog.close();
      }));
      step(total() + "\uBA85 \uD22C\uD45C \xB7 " + (tied ? "\uB3D9\uC810 \uD6C4 \uD568\uAED8 \uACB0\uC815" : "\uCD5C\uB2E4 \uB4DD\uD45C"), "\uC6B0\uB9AC\uC758 \uC120\uD0DD", ...content);
    }
    vote();
  }

  // src/family.mjs
  var ids = ["family", "horror"];
  var validTitle = (s) => typeof s === "string" && s.length <= 150 && s.trim() === s && !!s && !/[<>\x00-\x1f]/.test(s);
  var validWeek = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
  var validCount = (n) => Number.isInteger(n) && n >= 1 && n <= 6;
  var storageKey = "jjakkung-family-v1";
  function nextWeek(week2) {
    if (!validWeek(week2)) return null;
    return new Date(Date.parse(week2) + 6048e5).toISOString().slice(0, 10);
  }
  function valid(record) {
    return ids.includes(record?.id) && validWeek(record.week) && validTitle(record.name) && (validCount(record.count) || record.count === 0 && record.names?.length === 1) && typeof record.watched === "boolean" && Array.isArray(record.names) && (record.names.length === (record.id === "family" ? 3 : 2) || record.names.length === 1) && record.names.includes(record.name) && record.names.every(validTitle) && new Set(record.names).size === record.names.length;
  }
  function sameChoice(a, b) {
    return a.id === b.id && a.week === b.week && a.name === b.name;
  }
  function collection(storage = () => window.localStorage) {
    function read() {
      try {
        const saved = JSON.parse(storage().getItem(storageKey) ?? "[]");
        if (Array.isArray(saved)) return saved.filter(valid).slice(0, 24);
      } catch {
      }
      return [];
    }
    function write(records) {
      try {
        if (records.length) storage().setItem(storageKey, JSON.stringify(records.slice(0, 24)));
        else storage().removeItem(storageKey);
        return true;
      } catch {
        return false;
      }
    }
    function save({ id, week: week2, name, names, count }) {
      const records = read();
      const watched = records.some((t) => t.id === id && t.name === name && t.watched);
      const record = { id, week: week2, name, names, count, watched };
      if (!valid(record)) return false;
      const old = records.find((t) => sameChoice(t, record));
      if (names.length === 1 && old?.names.length > 1) record.names = old.names;
      return write([record, ...records.filter((t) => !sameChoice(t, record))]);
    }
    function watch(record) {
      const records = read();
      return records.some((t) => sameChoice(t, record)) && write(records.map((t) => sameChoice(t, record) ? { ...t, watched: !t.watched } : t));
    }
    function remove(record) {
      const records = read();
      return records.some((t) => sameChoice(t, record)) && write(records.filter((t) => !sameChoice(t, record)));
    }
    return { read, save, watch, remove };
  }
  function validTable(t) {
    if (!t || typeof t !== "object" || Array.isArray(t)) return false;
    const pairs = Object.entries(t);
    return !!pairs.length && pairs.length <= 300 && pairs.every(([n, c]) => validTitle(n) && validCount(c));
  }
  function follow(record, feed, history2 = []) {
    if (!valid(record)) return null;
    const target = nextWeek(record.week);
    const weeks2 = feed?.version === 1 && Array.isArray(feed.weeks) ? feed.weeks : [];
    const tables = weeks2.filter((w) => validWeek(w?.week) && validTable(w.counts?.[record.id]));
    const pending = { target, after: null, latest: null, picks: [] };
    const newer = tables.filter((w) => w.week >= target).sort((a, b) => a.week.localeCompare(b.week));
    if (!newer.length) return pending;
    const { id, name } = record;
    const count = (t) => Object.hasOwn(t, name) ? t[name] : 0;
    const row = newer.find((w) => w.week === target);
    const last = newer.at(-1), table = last.counts[id];
    const seen = new Set(history2.filter((t) => t.watched && t.id === id).map((t) => t.name));
    seen.add(name);
    const picks = Object.entries(table).filter(([s, n]) => n >= 2 && !seen.has(s)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko")).slice(0, 3);
    return { target, after: row ? count(row.counts[id]) : null, latest: { week: last.week, count: count(table) }, picks };
  }

  // public/family.mjs
  var md = (s) => s.slice(5).replace("-", "/");
  var get = (id) => document.getElementById(id);
  function make(tag, text, id) {
    const el = document.createElement(tag);
    if (id) el.id = id;
    if (text) el.textContent = text;
    return el;
  }
  function button2(label, id, action) {
    const b = make("button", label, id);
    b.type = "button";
    b.onclick = action;
    return b;
  }
  function meter(week2, count, id) {
    const area = make("div");
    area.className = "meter";
    area.append(make("small", md(week2) + " \uC8FC"), make("strong", count == null ? "\uB300\uAE30" : count + "/6", id));
    const strip = make("span");
    strip.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 6; i++) strip.append(make("i", i < count ? "\u25CF" : "\u25CB"));
    area.append(strip);
    return area;
  }
  function calendarFile(data, message) {
    try {
      const a = make("a");
      a.download = "\uAC00\uC871\uC601\uD654-\uCD94\uCC9C\uD655\uC778.ics";
      a.href = URL.createObjectURL(new Blob([data], { type: "text/calendar;charset=utf-8" }));
      setTimeout(() => URL.revokeObjectURL(a.href), 3e4);
      a.click();
      message.textContent = "\uD30C\uC77C\uC744 \uB2EC\uB825 \uC571\uC5D0\uC11C \uC5F4\uC5B4 \uCD94\uAC00\uD574 \uC8FC\uC138\uC694.";
    } catch {
      message.textContent = "\uC77C\uC815 \uD30C\uC77C\uC744 \uB9CC\uB4E4\uC9C0 \uBABB\uD588\uC5B4\uC694.";
    }
  }
  function setupFamily({ week: week2, level: level2, weekly, back, previous }, apply) {
    const store = collection(), shelf = get("familyShelf");
    let feed = { version: 1, weeks: weekly }, selected = null, expanded = false, failed = false, loading = false;
    const currentOnly = () => store.read().filter((t) => t.id === level2.id);
    function show2() {
      if (previous) {
        location.assign(back + "#familyShelf");
        return;
      }
      shelf.focus({ preventScroll: true });
      shelf.scrollIntoView({ block: "start" });
    }
    function onWinner(name, names) {
      const count = level2.items.find((t) => t.name === name)?.count;
      if (!store.save({ week: week2, id: level2.id, name, names, count })) return "\uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694. \uBE0C\uB77C\uC6B0\uC800 \uC800\uC7A5 \uACF5\uAC04\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.";
      selected = null;
      expanded = false;
      render();
      return previous ? "\uC774 \uAE30\uAE30\uC5D0 \uC800\uC7A5\uD588\uC5B4\uC694. \uB2E4\uC74C \uC8FC\uC640 \uBE44\uAD50\uD574 \uBCF4\uC138\uC694." : "\uC774 \uAE30\uAE30\uC5D0 \uC800\uC7A5\uD588\uC5B4\uC694. \uB2E4\uC74C \uC8FC\uC5D0 \uCD94\uCC9C \uBCC0\uD654\uB97C \uD655\uC778\uD558\uC138\uC694.";
    }
    function fresh(list) {
      const el = get("fresh");
      el.hidden = true;
      el.replaceChildren();
      const newest = feed.weeks.filter((w) => w.week > week2 && /^\d{4}-\d\d-\d\d$/.test(w.week) && validTable(w.counts?.[level2.id])).sort((a, b) => b.week.localeCompare(a.week))[0];
      if (!newest || previous) return;
      const unseen = Object.entries(newest.counts[level2.id]).filter(([s, n]) => n >= 2 && !list.some((t) => t.name === s && (t.watched || t.week === newest.week))).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko")).slice(0, 3);
      if (!unseen.length) return;
      el.hidden = false;
      const details = make("details");
      details.append(make("summary", md(newest.week) + " \uC8FC \uC0C8 \uCD94\uCC9C\uC774 \uC654\uC5B4\uC694"));
      details.append(make("p", "GenRank.com \uB2F5\uBCC0 6\uAC1C \uC911 \uB4F1\uC7A5 \uD69F\uC218\uC608\uC694. \uBCF8 \uC601\uD654\uC640 \uC774\uBBF8 \uACE0\uB978 \uD6C4\uBCF4\uB97C \uBE90\uC5B4\uC694. \uB2E4\uC74C \uC8FC\uC640 \uBE44\uAD50\uD560 \uD55C \uD3B8\uC744 \uB20C\uB7EC \uC800\uC7A5\uD558\uC138\uC694."));
      const msg = make("p");
      for (const [name, count] of unseen) {
        details.append(button2(name + " \xB7 " + count + "\uD68C  \uFF0B", "", () => {
          if (!store.save({ id: level2.id, week: newest.week, name, names: [name], count })) {
            msg.textContent = "\uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694.";
            return;
          }
          selected = null;
          render();
          show2();
        }));
      }
      details.append(msg);
      el.append(details);
    }
    function render() {
      const list = currentOnly(), record = list.find((t) => selected && sameChoice(t, selected)) || list[0];
      fresh(list);
      shelf.hidden = !record || previous;
      shelf.replaceChildren();
      if (shelf.hidden) return;
      const report = follow(record, feed, list);
      const { target, after, latest, picks } = report;
      const main = make("div", null, "admit"), info = make("div", null, "selection");
      const title = make("h2", record.name);
      const tag = make("span", level2.title + "  /  \uC6B0\uB9AC \uAC00\uC871\uC758 \uC120\uD0DD");
      const watched = button2(record.watched ? "\u2713 \uBD24\uC5B4\uC694" : "\uBCF8 \uC601\uD654\uB85C \uD45C\uC2DC", "watched", () => {
        if (store.watch(record)) {
          render();
          get("watched").focus({ preventScroll: true });
        } else message.textContent = "\uAD00\uB78C \uD45C\uC2DC\uB97C \uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694.";
      });
      watched.setAttribute("aria-pressed", String(record.watched));
      info.append(tag, title, watched);
      const meters = make("div", null, "meters");
      meters.append(meter(record.week, record.count, "changeBefore"), make("span", "\u2192"), meter(target, after, "changeAfter"));
      main.append(info, meters);
      const body = make("div", null, "admitBody");
      const diff = after - record.count;
      const summary = after == null ? make("p", md(target) + " \uC2DC\uC791 \uC8FC \xB7 " + (latest ? "\uD574\uB2F9 \uC8FC \uBE44\uAD50 \uC790\uB8CC\uAC00 \uC5C6\uC5B4\uC694." : failed ? "\uC0C8 \uC790\uB8CC\uB97C \uD655\uC778\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694." : "\uC0C8 \uCE21\uC815 \uACB0\uACFC\uB97C \uAE30\uB2E4\uB9AC\uACE0 \uC788\uC5B4\uC694."), "waiting") : make("p", "\uB2F5\uBCC0 6\uAC1C \uC911 \uC774 \uC601\uD654\uAC00 \uB098\uC628 \uD69F\uC218\uAC00 " + (diff === 0 ? "\uADF8\uB300\uB85C\uC608\uC694." : Math.abs(diff) + "\uD68C " + (diff > 0 ? "\uB298\uC5C8\uC5B4\uC694." : "\uC904\uC5C8\uC5B4\uC694.")));
      body.append(summary);
      if (latest && latest.week !== target) body.append(make("p", "\uAC00\uC7A5 \uCD5C\uADFC " + md(latest.week) + " \uC8FC\uC5D0\uB294 " + latest.count + "/6\uD68C \uB4F1\uC7A5\uD588\uC5B4\uC694."));
      const message = make("p", "", "familyNote");
      message.setAttribute("role", "status");
      const sourceUrl = document.querySelector('link[rel="canonical"]').href;
      const remind = reminder(target, new URL(back + "#familyShelf", sourceUrl).href);
      if (remind && after == null && !latest) {
        const date = md(new Date(Date.parse(target) + 2592e5).toISOString().slice(0, 10));
        body.append(button2(date + " 19:30 \uD55C\uAD6D \uC2DC\uAC04 \xB7 \uD655\uC778 \uC77C\uC815 \uBC1B\uAE30", "remind", () => calendarFile(remind, message)));
      }
      if (failed) body.append(button2("\uB2E4\uC2DC \uD655\uC778", "retryFamily", update));
      const indices = record.names.map((name) => level2.items.findIndex((t) => t.name === name)).filter((i) => i >= 0);
      if (indices.length && record.names.length === level2.limit) {
        const count = score(indices.map((i) => level2.items[i])).filled;
        const label = indices.length !== level2.limit ? "\uB0A8\uC544 \uC788\uB294 " + indices.length + "\uD3B8\uC73C\uB85C \uB3C4\uC804" : week2 === record.week ? "\uC774 \uC870\uD569 \uB2E4\uC2DC \uC5F4\uAE30" : md(week2) + " \uC8FC\uC5D0 \uB2E4\uC2DC \uB9DE\uCD94\uAE30";
        body.append(button2(label + "  \xB7  " + count + "/6 \u2192", "restoreCast", () => apply(indices)));
      }
      const tools = make("div", null, "historyTools");
      const more = button2("\uAE30\uB85D " + list.length + "\uAC74 " + (expanded ? "\uC811\uAE30 \u2212" : "\uBCF4\uAE30 \uFF0B"), "historyToggle", () => {
        expanded = !expanded;
        render();
        get("historyToggle").focus({ preventScroll: true });
      });
      more.setAttribute("aria-expanded", String(expanded));
      const erase = button2("\uC774 \uAE30\uB85D \uC0AD\uC81C", "forgetFilm", () => {
        const ask = make("div", "", "forgetAsk");
        ask.append(
          make("span", record.name + " \uAE30\uB85D\uC744 \uC9C0\uC6B8\uAE4C\uC694?"),
          button2("\uCDE8\uC18C", "keepRecord", () => {
            ask.replaceWith(erase);
            erase.focus();
          }),
          button2("\uC0AD\uC81C", "confirmForget", () => {
            if (!store.remove(record)) {
              message.textContent = "\uAE30\uB85D\uC744 \uC9C0\uC6B0\uC9C0 \uBABB\uD588\uC5B4\uC694.";
              return;
            }
            selected = null;
            render();
            (shelf.hidden ? get("genre") : get("historyToggle")).focus({ preventScroll: true });
          })
        );
        erase.replaceWith(ask);
        get("keepRecord").focus({ preventScroll: true });
      });
      tools.append(more, erase);
      body.append(message, tools);
      shelf.append(main, body);
      if (expanded) {
        const past = make("section", "", "library");
        past.append(make("h3", "\uC774 \uAE30\uAE30\uC758 " + level2.title + " \uAE30\uB85D"));
        for (const entry of list) {
          const b = button2(entry.week.slice(2).replaceAll("-", ".") + "   " + entry.name + (entry.watched ? "   \u2713 \uAD00\uB78C" : ""), "", () => {
            selected = entry;
            expanded = false;
            render();
            show2();
          });
          b.setAttribute("aria-pressed", String(sameChoice(record, entry)));
          past.append(b);
        }
        past.append(make("small", "\uC774 \uBE0C\uB77C\uC6B0\uC800\uC5D0 \uCD5C\uADFC 24\uAC74\uAE4C\uC9C0 \uC800\uC7A5\uD574\uC694. \uAE30\uB85D\uC744 \uC9C0\uC6B0\uBA74 \uB2E4\uC74C \uC8FC \uBE44\uAD50\uB3C4 \uC0AC\uB77C\uC838\uC694."));
        shelf.append(past);
      }
      if (picks.length && latest.week === week2) {
        const more2 = make("details", "", "nextPicks");
        more2.append(make("summary", md(latest.week) + " \uC8FC \uB2E4\uB978 \uD6C4\uBCF4 " + picks.length + "\uD3B8"));
        more2.append(make("p", "\uC120\uD0DD\uD55C \uC601\uD654\uC640 \uBCF8 \uC601\uD654\uB97C \uBE7C\uACE0, \uB450 \uBC88 \uC774\uC0C1 \uB098\uC628 \uC601\uD654\uB97C \uD69F\uC218 \uC21C\uC73C\uB85C \uACE8\uB790\uC5B4\uC694. \uB204\uB974\uBA74 \uB2E4\uC74C \uBE44\uAD50\uC5D0 \uC800\uC7A5\uB3FC\uC694."));
        for (const [name, count] of picks) more2.append(button2(name + " \xB7 " + count + "\uD68C   \uFF0B", "", () => {
          if (!store.save({ week: latest.week, name, names: [name], id: record.id, count })) {
            message.textContent = "\uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694.";
            return;
          }
          selected = null;
          render();
          show2();
        }));
        shelf.append(more2);
      }
      const source = make("a", "GenRank.com \xB7 \uAC19\uC740 \uC9C8\uBB38\uC758 \uC8FC\uBCC4 \uB2F5\uBCC0 \uBE44\uAD50 \u2197");
      source.href = "https://www.genrank.com/ko-kr/q/" + level2.slug;
      shelf.append(source);
    }
    async function update() {
      if (loading || previous || location.protocol === "file:") return;
      loading = true;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7e3);
      try {
        const response = await fetch("weekly.txt", { cache: "no-store", signal: ctrl.signal });
        if (!response.ok) throw Error();
        const remote = await response.json();
        if (remote?.version !== 1 || !Array.isArray(remote.weeks) || !remote.weeks.some((w) => validTable(w?.counts?.[level2.id]))) throw Error();
        const rows = new Map(weekly.map((w) => [w.week, w]));
        for (const w of remote.weeks) if (validTable(w?.counts?.[level2.id])) rows.set(w.week, w);
        const next = { version: 1, weeks: [...rows.values()] };
        if (failed || JSON.stringify(feed) !== JSON.stringify(next)) {
          feed = next;
          failed = false;
          render();
        }
      } catch {
        failed = true;
        render();
      } finally {
        loading = false;
        clearTimeout(timer);
      }
    }
    window.addEventListener("storage", () => {
      render();
      update();
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) {
        render();
        update();
      }
    });
    window.addEventListener("online", update);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) update();
    });
    render();
    update();
    return { onWinner, onReturn: () => {
      if (previous || !shelf.hidden) show2();
      update();
    } };
  }

  // public/stage.mjs
  var byId = (id) => document.getElementById(id);
  var show = JSON.parse(byId("show").textContent);
  var { week, level, prior } = show;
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
  var result = (ids2) => score(ids2.map((i) => items[i]));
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
    document.querySelector(".intro p").textContent = active ? "\uD55C \uC904\uC5D0 \uD55C \uC8FC\uC529, \uCF1C\uC9C4 \uC790\uB9AC\uB97C \uBAA8\uB450 \uB354\uD574\uC694." : "\uC758\uC790 \uD558\uB098\uB294 AI \uB2F5\uBCC0 \uD558\uB098\uC608\uC694. \uB9CC\uC11D\uC774\uBA74 \uAC00\uC871 \uD22C\uD45C\uAC00 \uC5F4\uB824\uC694.";
    hall.classList.toggle("triple", active);
    hall.replaceChildren(...active ? weeks.flatMap(({ week: week2 }, row) => {
      const date = document.createElement("b");
      date.textContent = week2.slice(5).replace("-", "/");
      return [date, ...seats.map((_, i) => {
        const button3 = document.createElement("button");
        const index = row * 6 + i;
        button3.onclick = () => {
          focus = focus === index ? -1 : index;
          paint();
        };
        return button3;
      })];
    }) : seats);
  }
  function matches(i) {
    return focus >= 0 && !!(weeks[Math.floor(focus / 6)].masks[i] & 1 << focus % 6);
  }
  function league({ rounds, total }) {
    hall.querySelectorAll("button").forEach((button3, n) => {
      const r = Math.floor(n / 6), i = n % 6;
      const on = !!(rounds[r].mask & 1 << i);
      button3.classList.toggle("on", on);
      button3.classList.toggle("highlight", focus === n);
      button3.textContent = on ? "\u2713" : i + 1;
      button3.setAttribute("aria-label", weeks[r].week + " \uC8FC " + (i + 1) + "\uBC88 " + (on ? "\uCC44\uC6B4 \uC790\uB9AC" : "\uBE48\uC790\uB9AC") + " \uB2E8\uC11C");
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
    const ids2 = chosen.length ? chosen : top;
    const heading = document.createElement("h2");
    heading.textContent = "\uAC19\uC740 \uC870\uD569\uC744 \uB2E4\uB978 \uC8FC\uC5D0 \uB300\uC785\uD558\uBA74?";
    const names = document.createElement("p");
    names.textContent = (chosen.length ? "\uB0B4 \uC120\uD0DD" : "\uC774\uBC88 \uC8FC \uB4F1\uC7A5 \uD69F\uC218 \uC0C1\uC704") + " \xB7 " + labels(ids2);
    panel.replaceChildren(heading, names);
    const { rounds, total } = compare(weeks, ids2);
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
      const ids2 = items.flatMap((_, i) => matches(i) ? [i] : []);
      return focus % 6 + 1 + "\uBC88\uC5D0 \uB098\uC628 \uD6C4\uBCF4 \xB7 " + (labels(ids2) || "\uC774\uBC88 \uC8FC \uD6C4\uBCF4\uC5D0\uB294 \uC5C6\uC5B4\uC694.");
    }
    const { filled, mask, overlap, perfect } = match;
    if (!chosen.length) return show.previous ? "\uC774 \uC8FC\uC758 \uC0C1\uC704 \uC138 \uD3B8\uC740 \uB9CC\uC11D\uC77C\uAE4C\uC694?" : "\uC791\uD488\uC744 \uB204\uB974\uBA74 \uADF8 \uC774\uB984\uC774 \uB098\uC628 \uC790\uB9AC\uAC00 \uCF1C\uC838\uC694.";
    if (won) {
      if (perfect) return "\uACB9\uCE68 \uC5C6\uC774 \uB9CC\uC11D! " + level.combos + "\uAC1C \uC870\uD569 \uC911 " + level.perfect + "\uAC1C\uB9CC \uAC00\uB2A5\uD574\uC694.";
      return "\uB9CC\uC11D! " + (overlap + 6) + "\uBC88 \uB4F1\uC7A5 \xB7 \uACB9\uCE68 " + overlap + "\uD68C" + (level.perfect ? " \xB7 \uACB9\uCE68 0\uC5D0\uB3C4 \uB3C4\uC804\uD574 \uBCF4\uC138\uC694." : " \xB7 \uC774\uC81C \uD568\uAED8 \uD22C\uD45C\uD574 \uBCF4\uC138\uC694.");
    }
    const gap = spaces(63 ^ mask);
    if (chosen.length === limit) {
      if (filled === 3 && show.repeat?.every((i) => chosen.includes(i))) {
        return "\uC138 \uD3B8 \uBAA8\uB450 " + spaces(mask).join("\xB7") + "\uBC88\uC5D0 \uBAB0\uB838\uC5B4\uC694. \uD55C \uD3B8\uC529 \uBC14\uAFD4 \uBCF4\uC138\uC694.";
      }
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
    tickets.forEach((button3, i) => {
      button3.setAttribute("aria-pressed", String(chosen.includes(i)));
      button3.classList.toggle("match", matches(i));
      const gain = spaces(items[i].mask & ~match.mask).length;
      const preview = !longRun && chosen.length > 0 && chosen.length < limit && !chosen.includes(i);
      button3.lastElementChild.innerHTML = preview ? (gain ? "+" + gain : "0") + "<small>\uC790\uB9AC</small>" : items[i].count + "<small>\uD68C</small>";
      button3.classList.toggle("adds", preview && gain > 0);
    });
    byId("basket").hidden = !chosen.length;
    if (show.repeat) byId("lastCast").hidden = !!chosen.length || longRun;
    byId("miniScore").textContent = byId("filled").textContent;
    byId("cast").replaceChildren(...chosen.map((i) => {
      const b = document.createElement("button");
      b.textContent = items[i].name + " \xD7";
      b.setAttribute("aria-label", items[i].name + " \uBE7C\uAE30");
      b.onclick = () => select(chosen.filter((n) => n !== i));
      return b;
    }));
    document.querySelector(".counter small").textContent = !longRun && chosen.length && chosen.length < limit ? "\uCD94\uAC00\uB85C \uCF1C\uC9C0\uB294 \uC790\uB9AC \uC218" : "\uC810 6\uAC1C\uB294 \uC88C\uC11D \uC21C\uC11C\uC608\uC694";
    if (!byId("past").hidden) replay();
    progress();
  }
  function select(indices) {
    chosen = indices;
    focus = -1;
    paint();
    if (location.hash.startsWith("#week=")) history.replaceState(null, "", location.pathname + location.search);
  }
  function toggle(button3, id) {
    const panel = byId(id);
    byId(button3).onclick = () => {
      if (panel.hidden && id === "past") replay();
      panel.hidden = !panel.hidden;
      byId(button3).setAttribute("aria-expanded", String(!panel.hidden));
      if (!panel.hidden) panel.scrollIntoView({ block: "nearest" });
    };
  }
  function restore() {
    const params = new URLSearchParams(location.hash.slice(1));
    const raw = params.get("pick");
    const ids2 = raw?.split(".").map(Number);
    mode(!!goal && params.get("span") === "3");
    if (params.get("week") === week && /^\d{1,2}(\.\d{1,2}){1,2}$/.test(raw) && ids2.length === limit && new Set(ids2).size === limit && ids2.every((i) => items[i]) && (longRun ? compare(weeks, ids2).total === goal.best : result(ids2).filled === 6)) chosen = ids2;
    else chosen = [];
    focus = -1;
    paint();
    if (raw && !chosen.length) byId("cue").textContent = "\uB2E4\uB978 \uC8FC\uCC28\uC774\uAC70\uB098 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC740 \uCD08\uB300\uC608\uC694. \uC0C8 \uC870\uD569\uC744 \uACE8\uB77C \uBCF4\uC138\uC694.";
  }
  function start() {
    monitor(byId, week + " \uC8FC", week);
    const family = theme === "film" ? setupFamily(show, (indices) => {
      mode(false);
      select(indices);
      byId("play").scrollIntoView({ block: "start" });
    }) : null;
    tickets.forEach((button3, i) => button3.onclick = () => {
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
    if (show.repeat) byId("lastCast").onclick = () => select(show.repeat);
    byId("reset").onclick = () => select([]);
    byId("vote").onclick = () => {
      if (!won) return;
      const url = new URL(location.pathname, location.origin);
      url.hash = new URLSearchParams({ week, pick: chosen.join(".") }).toString();
      if (longRun) url.hash += "&span=3";
      const names = chosen.map((i) => items[i].name);
      const callbacks = family ? { onWinner: (name) => family.onWinner(name, names), onReturn: family.onReturn } : {};
      openShowtime({ names, theme, week, url: url.href, ...callbacks });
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
