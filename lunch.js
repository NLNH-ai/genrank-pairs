(() => {
  // src/lunch.mjs
  var menus = [
    { label: "\uBC84\uAC70", slug: "restaurant-brands-best-general-3", brands: ["\uBC84\uAC70\uD0B9", "\uB9E5\uB3C4\uB0A0\uB4DC", "\uB9D8\uC2A4\uD130\uCE58", "\uB86F\uB370\uB9AC\uC544"] },
    { label: "\uCE58\uD0A8", slug: "restaurant-brands-best-general", brands: ["BBQ", "bhc", "\uAD50\uCD0C\uCE58\uD0A8", "60\uACC4\uCE58\uD0A8"] },
    { label: "\uD53C\uC790", slug: "restaurant-brands-best-general-2", brands: ["\uB3C4\uBBF8\uB178\uD53C\uC790", "\uD30C\uD30C\uC874\uC2A4", "\uD53C\uC790\uD5DB", "\uD53C\uC790\uC2A4\uCFE8"] }
  ];
  function match(week, order) {
    if (!/^[0-3]{3}$/.test(order)) throw Error("\uC798\uBABB\uB41C \uC8FC\uBB38");
    const rows = week.matrix.map((matrix, index) => {
      const points = matrix.map((row2, i) => row2[order[i]] ? 5 - row2[order[i]] : 0);
      return { index, points, total: points.reduce((a, b) => a + b, 0) };
    }).sort((a, b) => b.total - a.total);
    const leaders = rows.filter((r) => r.total && r.total === rows[0].total).map((r) => r.index);
    return { rows, leaders, signature: leaders.join(",") };
  }
  function swaps(week, order) {
    const current = match(week, order);
    const result2 = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      if (Number(order[i]) === j) continue;
      const next = order.slice(0, i) + j + order.slice(i + 1);
      const update = match(week, next);
      result2.push({
        next,
        i,
        leaders: update.leaders,
        changed: current.signature !== update.signature,
        flipped: update.leaders.length > 0 && current.leaders.length > 0 && !update.leaders.some((x) => current.leaders.includes(x))
      });
    }
    return result2;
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

  // public/lunch.mjs
  var el = (id) => document.getElementById(id);
  var { weeks, models, code } = JSON.parse(el("orders").textContent);
  var today = weeks[0];
  var query = new URLSearchParams(location.search);
  var valid = (value) => /^[0-3]{3}$/.test(value);
  var friend = query.get("week") === today.week && valid(query.get("friend")) ? query.get("friend") : null;
  var title = (indices) => indices.map((i) => models[i]).join(" + ") || "\uC77C\uCE58 \uC5C6\uC74C";
  var orderName = (order) => menus.map((m, i) => m.brands[order[i]]).join(" \xB7 ");
  var result = el("result");
  var buttons = [...document.querySelectorAll("[data-menu]")];
  var selected = ["", "", ""];
  var last = "";
  try {
    last = localStorage.getItem("lunch-order");
  } catch {
  }
  el("replay").hidden = !valid(last);
  if (friend) el("guide").textContent = "\uCE5C\uAD6C\uAC00 \uBCF4\uB0B8 \uC2DD\uAD8C\uC774\uC5D0\uC694. \uC138 \uAC00\uC9C0\uB97C \uACE8\uB77C \uBE44\uAD50\uD574\uC694.";
  else if (query.has("friend")) el("guide").textContent = "\uC774\uC804 \uC2DD\uAD8C\uC740 \uB9CC\uB8CC\uB410\uC5B4\uC694. \uC774\uBC88 \uC8FC \uBA54\uB274\uB97C \uACE8\uB77C\uC694.";
  var start = result.cloneNode(true);
  var text = (tag, value, css) => {
    const item = document.createElement(tag);
    item.textContent = value;
    if (css) item.className = css;
    return item;
  };
  function row(css, ...values) {
    const div = text("div", "", css);
    div.append(...values);
    return div;
  }
  function display(order) {
    const { leaders, rows } = match(today, order);
    const alternatives = swaps(today, order).filter((x) => x.flipped);
    const weekResults = weeks.map((w) => match(w, order));
    const stable = weekResults.filter((x) => x.leaders.some((i) => leaders.includes(i))).length;
    result.replaceChildren(text("p", orderName(order), "fine"), text("h2", title(leaders), "winner"));
    result.append(text("p", leaders.length ? (leaders.length > 1 ? "\uACF5\uB3D9 " : "") + "1\uC704 \xB7 " + rows[0].total + " / 12\uC810 \xB7 4\uC8FC \uC911 " + stable + "\uC8FC \uC120\uB450 \uACB9\uCE68" : "\uC138 \uBA54\uB274 \uBAA8\uB450 \uC5B8\uAE09\uB418\uC9C0 \uC54A\uC558\uC5B4\uC694."));
    if (friend) {
      const common = menus.filter((m, i) => friend[i] === order[i]).length;
      const their = match(today, friend).leaders;
      const same = their.some((i) => leaders.includes(i));
      result.append(text("p", "\uCE5C\uAD6C\uC640 " + common + "\uAC1C \uBA54\uB274 \uC77C\uCE58 \xB7 " + (same ? "\uAC19\uC740 1\uC704\uAC00 \uC788\uC5B4\uC694!" : "\uC11C\uB85C \uB2E4\uB978 \uC9DD\uAFCD!")), text("p", "\uCE5C\uAD6C \uC8FC\uBB38 " + orderName(friend) + " \u2192 " + title(their), "fine"));
    }
    const prev = weekResults[1];
    result.append(text("p", "\uC9C0\uB09C\uC8FC 1\uC704\uB294 " + title(prev.leaders) + ". \uD55C \uBA54\uB274\uB9CC \uBC14\uAFB8\uB294 9\uAC00\uC9C0 \uC911 " + alternatives.length + "\uAC00\uC9C0\uC5D0\uC11C \uC774\uBC88 \uC8FC 1\uC704\uAC00 \uC804\uBD80 \uBC14\uB00C\uC5B4\uC694."));
    if (alternatives.length) {
      const alt = alternatives[0];
      const flip = text("button", menus[alt.i].brands[order[alt.i]] + " \u2192 " + menus[alt.i].brands[alt.next[alt.i]] + " \uAD50\uD658\uD574 \uBCF4\uAE30", "flip");
      flip.onclick = () => choose(alt.next);
      result.append(flip);
    }
    const evidence = text("details", "");
    evidence.append(text("summary", "\uB0B4 \uC810\uC218\uD45C\uC640 4\uC8FC \uBCC0\uD654 \uBCF4\uAE30"), text("p", "\uBC84\uAC70 \xB7 \uCE58\uD0A8 \xB7 \uD53C\uC790 \uC21C\uC11C\uB85C \uAC01 4\uC810 \uB9CC\uC810\uC774\uC5D0\uC694.", "fine"));
    for (const r of rows) evidence.append(row("score", text("span", models[r.index]), text("b", r.points.join(" + ")), text("strong", r.total + "\uC810")));
    for (const [i, w] of weeks.entries()) evidence.append(row("week", text("time", w.week), text("b", title(weekResults[i].leaders) + " \xB7 " + weekResults[i].rows[0].total + "\uC810")));
    const link = text("a", "\uCD9C\uCC98: GenRank.com \xB7 \uC9C8\uBB38\uACFC \uBC30\uC810 \u2193", "question");
    link.href = "#proof";
    evidence.append(link);
    result.append(evidence);
    el("actions").hidden = false;
    el("message").textContent = "";
    el("copy").hidden = true;
    const slip = document.querySelector(".print");
    slip.classList.remove("printed");
    requestAnimationFrame(() => slip.classList.add("printed"));
    try {
      localStorage.setItem("lunch-order", order);
    } catch {
    }
    if (innerWidth <= 880 || el("ticket").getBoundingClientRect().top < 0) {
      el("ticket").focus({ preventScroll: true });
      el("ticket").scrollIntoView({ block: "start" });
    }
  }
  function sync() {
    buttons.forEach((b) => b.setAttribute("aria-pressed", selected[b.dataset.menu] === b.dataset.item));
    const count = selected.filter(Boolean).length;
    el("progress").textContent = count + " / 3 \uC120\uD0DD" + (count === 3 ? " \uC644\uB8CC" : "");
    if (count === 3) display(selected.join(""));
    else if (count) {
      const missing = menus.filter((_, i) => !selected[i]).map((m) => m.label);
      result.replaceChildren(text("h2", missing.join(" \xB7 ") + "\uB3C4 \uACE8\uB77C\uC694"), text("p", selected.map((j, i) => menus[i].brands[j]).filter(Boolean).join(" \xB7 ")));
    }
  }
  function choose(order) {
    selected = Array.from(order);
    sync();
  }
  buttons.forEach((b) => b.onclick = () => {
    selected[b.dataset.menu] = b.dataset.item;
    sync();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest(".example")) choose(code);
    if (e.target.closest('[href="#proof"]')) el("proof").open = true;
  });
  el("edit").onclick = () => {
    document.querySelector(".pad").scrollIntoView({ block: "center" });
    buttons[0].focus({ preventScroll: true });
  };
  el("reset").onclick = () => {
    selected = ["", "", ""];
    result.replaceChildren(...start.cloneNode(true).childNodes);
    el("actions").hidden = true;
    sync();
  };
  el("replay").onclick = () => choose(last);
  el("share").onclick = async () => {
    const order = selected.join("");
    const url = new URL("lunch.html", location.href);
    url.search = new URLSearchParams({ week: today.week, friend: order });
    const message = "\uB0B4 \uC810\uC2EC \uC9DD\uAFCD\uC740 " + title(match(today, order).leaders) + "! \uAC19\uC740 \uBA54\uB274\uB97C \uACE8\uB790\uC744\uAE4C?";
    if (url.protocol === "file:") {
      el("message").textContent = "\uACF5\uAC1C \uC6F9\uC5D0\uC11C \uB3C4\uC804\uC7A5\uC744 \uBCF4\uB0BC \uC218 \uC788\uC5B4\uC694.";
      return;
    }
    try {
      if (navigator.share && !["127.0.0.1", "localhost"].includes(url.hostname)) await navigator.share({ title: "\uC9DD\uAFCD\uBB38\uAD6C", text: message, url: url.href });
      else {
        await navigator.clipboard.writeText(message + " " + url.href);
        el("message").textContent = "\uCE5C\uAD6C\uC5D0\uAC8C \uBCF4\uB0BC \uC8FC\uC18C\uB97C \uBCF5\uC0AC\uD588\uC5B4\uC694.";
      }
    } catch (error) {
      if (error.name === "AbortError") return;
      el("copy").value = url.href;
      el("copy").hidden = false;
      el("copy").select();
      el("message").textContent = "\uC120\uD0DD\uD55C \uC8FC\uC18C\uB97C \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.";
    }
  };
  monitor(el, today.week + " \uC2DC\uC791 \uC8FC", today.week);
})();
