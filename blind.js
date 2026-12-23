(() => {
  // src/family.mjs
  var ids = ["family", "horror"];
  var validTitle = (s) => typeof s === "string" && s.length <= 150 && s.trim() === s && !!s && !/[<>\x00-\x1f]/.test(s);
  var validWeek = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
  var validCount = (n) => Number.isInteger(n) && n >= 1 && n <= 6;
  var storageKey = "jjakkung-family-v1";
  function nextWeek(week) {
    if (!validWeek(week)) return null;
    return new Date(Date.parse(week) + 6048e5).toISOString().slice(0, 10);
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
    function save({ id, week, name, names, count }) {
      const records = read();
      const watched = records.some((t) => t.id === id && t.name === name && t.watched);
      const record = { id, week, name, names, count, watched };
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

  // src/matinee.mjs
  function score(items) {
    let mask = 0, mentions = 0;
    for (const item of items) {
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

  // src/consensus.mjs
  function checkItems(items, allowAbsent = false) {
    if (!Array.isArray(items) || !items.length) throw Error("\uD22C\uD45C\uD560 \uC601\uD654 \uBAA9\uB85D\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
    const names = /* @__PURE__ */ new Set();
    for (const item of items) {
      const name = item?.name;
      if (typeof name !== "string" || !name || name.trim() !== name || /[<>\x00-\x1f]/.test(name) || names.has(name))
        throw Error("\uC601\uD654 \uC774\uB984\uC774 \uC798\uBABB\uB418\uC5C8\uAC70\uB098 \uC911\uBCF5\uB429\uB2C8\uB2E4.");
      const count = allowAbsent && item.mask === 0 ? 0 : score([item]).filled;
      if (count !== item.count) throw Error("\uC601\uD654 \uB4F1\uC7A5 \uD69F\uC218\uAC00 \uC88C\uC11D\uACFC \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
      names.add(name);
    }
  }
  function tally(items, ballots2) {
    checkItems(items, true);
    const votes = new Map(items.map((t) => [t.name, 0]));
    if (!Array.isArray(ballots2) || ballots2.length < 1 || ballots2.length > 6) throw Error("1\uBA85\uBD80\uD130 6\uBA85\uAE4C\uC9C0 \uD22C\uD45C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
    for (const picks of ballots2) {
      if (!Array.isArray(picks) || picks.length < 1 || picks.length > 3 || new Set(picks).size !== picks.length)
        throw Error("\uD55C \uC0AC\uB78C\uB9C8\uB2E4 \uC11C\uB85C \uB2E4\uB978 \uC601\uD654 1~3\uD3B8\uC744 \uACE8\uB77C \uC8FC\uC138\uC694.");
      for (const name of picks) {
        if (!votes.has(name)) throw Error("\uBAA9\uB85D\uC5D0 \uC5C6\uB294 \uC601\uD654\uAC00 \uC788\uC2B5\uB2C8\uB2E4.");
        votes.set(name, votes.get(name) + 1);
      }
    }
    return votes;
  }
  function measure(items, masks, ballots2, votes) {
    const seats = Array.from({ length: 6 }, (_, i) => {
      const names = items.filter((item, j) => votes.get(item.name) && masks[j] & 1 << i).map((item) => item.name);
      const shared = names.filter((name) => votes.get(name) === ballots2.length);
      const covered = ballots2.filter((picks) => picks.some((name) => names.includes(name))).length;
      const kind = shared.length ? "together" : covered === ballots2.length ? "split" : "miss";
      return { kind, names, covered, shared };
    });
    const reachable = seats.filter((s) => s.covered === ballots2.length).length;
    const together = seats.filter((s) => s.shared.length).length;
    return { seats, reachable, together, split: reachable - together };
  }
  function checkWeeks(items, prior) {
    if (!Array.isArray(prior)) throw Error("\uBE44\uAD50\uD560 \uCE21\uC815 \uBAA9\uB85D\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
    const seen = /* @__PURE__ */ new Set();
    for (const row of prior) {
      if (!nextWeek(row?.week) || seen.has(row.week)) throw Error("\uBE44\uAD50\uD560 \uC8FC\uCC28\uAC00 \uC798\uBABB\uB418\uC5C8\uAC70\uB098 \uC911\uBCF5\uB429\uB2C8\uB2E4.");
      const { week, masks } = row;
      seen.add(week);
      if (!Array.isArray(masks) || masks.length !== items.length || ![...masks].every((m) => Number.isInteger(m) && m >= 0 && m <= 63))
        throw Error("\uC9C0\uB09C \uC8FC\uCC28\uC758 \uC601\uD654\uBCC4 \uC88C\uC11D\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
    }
  }
  function consensus(items, ballots2, prior = []) {
    const votes = tally(items, ballots2), people = ballots2.length;
    checkWeeks(items, prior);
    const films = items.map((item) => ({ ...item, votes: votes.get(item.name), rank: item.count ? 1 + items.filter((t) => t.count > item.count).length : null })).sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, "ko"));
    const top = films.filter((t) => t.rank === 1), joint = films.filter((t) => t.votes === people);
    const history = prior.map(({ week, masks }) => {
      const { reachable, together, split } = measure(items, masks, ballots2, votes);
      return { week, reachable, together, split };
    });
    const current = measure(items, items.map((t) => t.mask), ballots2, votes);
    return { people, films, top, joint, ...current, history };
  }
  function* partitions(n) {
    for (let a = 0; a < n - 3; a++) for (let b = a + 1; b < n - 2; b++)
      for (let c = b + 1; c < n - 1; c++) for (let d = c + 1; d < n; d++) {
        yield [a, b, c, d];
        yield [a, c, b, d];
        yield [a, d, b, c];
      }
  }
  function common(masks, [a, b, c, d]) {
    return (masks[a] | masks[b]) & (masks[c] | masks[d]);
  }
  function checkPool(items) {
    if (!Array.isArray(items) || items.length < 4 || items.length > 12) throw Error("\uC601\uD654 4~12\uD3B8\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
    checkItems(items);
  }
  function witnesses(items, excluded = null) {
    checkPool(items);
    if (excluded !== null && (!Number.isInteger(excluded) || excluded < 0 || excluded >= 6)) throw Error("\uB2F5\uBCC0 \uBC88\uD638\uB97C \uD655\uC778\uD558\uC138\uC694.");
    const masks = items.map((t) => t.mask), cases = [];
    for (const pair of partitions(items.length)) {
      const mask = common(masks, pair);
      if (excluded !== null && mask !== 1 << excluded) continue;
      const [a, b, c, d] = pair.map((i) => items[i].name);
      cases.push({ ballots: [[a, b], [c, d]], mask });
    }
    return cases;
  }

  // src/blind.mjs
  function title(raw) {
    if (typeof raw !== "string" || /[<>\u0000-\u001f\u007f]/.test(raw)) return "";
    const name = raw.trim().normalize("NFC");
    return name.length <= 60 ? name : "";
  }
  function compareBallots({ level, prior, extras }, ballots2) {
    const items = [...level.items, ...extras];
    const known = new Set(items.map((i) => i.name));
    const rows = prior.map(({ week, masks }, i) => ({ week, masks: [...masks, ...extras.map((t) => t.prior[i])] }));
    for (const name of new Set(ballots2.flat())) {
      if (known.has(name)) continue;
      if (!title(name) || name !== title(name)) throw Error("\uC785\uB825\uD55C \uC601\uD654 \uC81C\uBAA9\uC744 \uD655\uC778\uD558\uC138\uC694.");
      items.push({ name, mask: 0, count: 0 });
      for (const row of rows) row.masks.push(0);
    }
    return consensus(items, ballots2, rows);
  }
  function saturday(now = Date.now()) {
    const wall = new Date(now + 9 * 36e5);
    wall.setUTCHours(19, 30, 0, 0);
    wall.setUTCDate(wall.getUTCDate() + 6 - wall.getUTCDay());
    if (wall.getTime() <= now + 9 * 36e5) wall.setUTCDate(wall.getUTCDate() + 7);
    return wall.toISOString().slice(0, 16);
  }

  // src/showtime.mjs
  var validName = (s) => typeof s === "string" && s.length > 0 && s.length <= 100 && s.trim() === s && !/[\x00-\x1f\x7f<>]/.test(s);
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
    let result = "", size = 0;
    for (const char of line) {
      const bytes = encoder.encode(char).length;
      if (size + bytes > 75) {
        result += "\r\n ";
        size = 1;
      }
      result += char;
      size += bytes;
    }
    return result;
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
  function showtimePlan({ theme, name, when = "", url }, now = Date.now()) {
    if (!validName(name) || !["film", "play"].includes(theme) || !Number.isFinite(now) || Math.abs(now) > 864e13) return null;
    const link = safeLink(url);
    const title2 = (theme === "film" ? "\uC601\uD654 \uBAA8\uC784" : "\uBCF4\uB4DC\uAC8C\uC784 \uBAA8\uC784") + " \u3008" + name + "\u3009";
    const lines = [title2];
    let ics = null;
    if (when !== "") {
      if (typeof when !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when)) return null;
      const clock = /* @__PURE__ */ new Date(when + "Z");
      const start2 = clock.getTime() - 9 * 36e5;
      if (!Number.isFinite(start2) || clock.toISOString().slice(0, 16) !== when || start2 <= now) return null;
      const day = "\uC77C\uC6D4\uD654\uC218\uBAA9\uAE08\uD1A0"[clock.getUTCDay()];
      lines.push(when.slice(0, 10) + " (" + day + ") " + when.slice(11) + " \uD55C\uAD6D \uC2DC\uAC04");
      ics = calendar(title2, start2, now, link);
    }
    if (link) lines.push("\uC6B0\uB9AC\uAC00 \uACE0\uB978 \uD6C4\uBCF4 \uBCF4\uAE30\n" + link);
    return { text: lines.join("\n"), ics };
  }

  // public/blind.mjs
  var get = (id) => document.getElementById(id);
  var data = JSON.parse(get("show").textContent);
  var store = collection();
  var positions = ["\uCCAB", "\uB450", "\uC138", "\uB124", "\uB2E4\uC12F", "\uC5EC\uC12F"];
  var clips = [...get("choices").children];
  var tag = (type, text2, style) => {
    const e = document.createElement(type);
    if (text2 != null) e.textContent = text2;
    if (style) e.className = style;
    return e;
  };
  var text = (id, value) => get(id).textContent = value;
  var pressed = (el, on) => el.setAttribute("aria-pressed", String(on));
  var short = (s) => s.slice(5).replace("-", "/");
  var ballots = [];
  var selection = [];
  var movie = null;
  var demo = false;
  function show(id) {
    document.body.dataset.screen = id;
    for (const page of ["ballot", "handover", "result", "receipt"]) get(page).hidden = id !== page;
    get("restart").hidden = id === "ballot" && !ballots.length;
    get("proof").open = false;
    get("loss").hidden = true;
    get("boundary").hidden = true;
    get("broaden").setAttribute("aria-expanded", "false");
    for (const item of get("exclude").children) pressed(item, false);
    text("counter", data.analysis.hit + " / " + data.analysis.pairs + "\uC30D \xB7 \uC751\uB2F5 6\uAC1C \uBAA8\uB450 \uD3EC\uD568");
    get(id).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function refresh() {
    for (const clip of clips) pressed(clip, selection.includes(clip.dataset.film));
    const custom = selection.filter((name) => !clips.some((c) => c.dataset.film === name));
    get("written").replaceChildren(...custom.map((name) => {
      const b = tag("button", name + "  \xD7");
      b.onclick = () => toggle(name);
      return b;
    }));
    text("count", selection.length + " / 3\uD3B8");
    text("seal", selection.length ? selection.length + "\uD3B8 \uACE0\uB974\uACE0 \uAC00\uB9AC\uAE30" : "\uB0B4 \uC120\uD0DD \uAC00\uB9AC\uAE30");
    get("seal").disabled = !selection.length;
    get("example").hidden = !!(ballots.length || selection.length);
    get("experiment").hidden = get("example").hidden;
    if (get("example").hidden) get("tryPair").hidden = true;
    text("notice", "");
  }
  function toggle(name) {
    if (selection.includes(name)) selection = selection.filter((n) => n !== name);
    else if (selection.length === 3) {
      text("notice", "\uC138 \uD3B8\uAE4C\uC9C0 \uACE8\uB77C\uC694. \uBC14\uAFC0 \uC601\uD654\uB97C \uD55C \uBC88 \uB354 \uB204\uB974\uC138\uC694.");
      return false;
    } else selection.push(name);
    refresh();
    return true;
  }
  function ballot(picks = []) {
    text("turn", positions[ballots.length] + " \uBC88\uC9F8 \uC0AC\uB78C");
    selection = picks;
    get("entry").value = "";
    get("custom").open = false;
    refresh();
    show("ballot");
  }
  function handover() {
    ballots.push([...selection]);
    selection = [];
    get("entry").value = "";
    get("custom").open = false;
    refresh();
    const n = ballots.length;
    text("number", n);
    text("sealed", n + "\uBA85\uC758 \uC120\uD0DD\uC744 \uAC00\uB838\uC5B4\uC694");
    text("nextTurn", n === 6 ? "\uBAA8\uB450 \uBAA8\uC5EC \uACB0\uACFC\uB97C \uC5F4\uC5B4 \uBCF4\uC138\uC694." : n === 1 ? "\uD734\uB300\uD3F0\uC744 \uB2E4\uC74C \uC0AC\uB78C\uC5D0\uAC8C \uAC74\uB124\uC138\uC694." : "\uB2E4 \uAC19\uC774 \uC5F4\uC5B4 \uBCF4\uAC70\uB098 \uD55C \uBA85 \uB354 \uCC38\uC5EC\uD558\uC138\uC694.");
    get("pass").hidden = n === 6;
    get("pass").className = n === 1 ? "cta" : "";
    text("reveal", n === 1 ? "\uD63C\uC790 AI \uCD94\uCC9C\uACFC \uBE44\uAD50\uD558\uAE30" : "\uC6B0\uB9AC " + n + "\uBA85\uACFC AI \uCD94\uCC9C \uBE44\uAD50\uD558\uAE30");
    get("reveal").className = n === 1 ? "minor" : "cta";
    show("handover");
  }
  function explain(report, i) {
    const { kind, names, shared, covered } = report.seats[i];
    const picked = report.films.filter((t) => names.includes(t.name));
    const box = get("explain");
    box.className = kind;
    for (const [j, b] of [...get("strip").children].entries()) pressed(b, i === j);
    const label = kind === "together" ? report.people === 1 ? "\uB0B4\uAC00 \uACE0\uB978 \uD55C \uD3B8" : "\uBAA8\uB450 \uAC19\uC740 \uC601\uD654\uC5D0 \uCC2C\uC131" : kind === "split" ? "\uC11C\uB85C \uB2E4\uB978 \uC601\uD654\uC5D0 \uD22C\uD45C\uD588\uC5B4\uC694" : covered + "\uBA85\uB9CC \uACE0\uB978 \uC601\uD654\uAC00 \uC788\uC5B4\uC694";
    box.replaceChildren(tag("strong", i + 1 + "\uBC88 \uB2F5\uBCC0 \xB7 " + (!names.length ? "\uACE0\uB978 \uC601\uD654\uAC00 \uC5C6\uC5B4\uC694" : label)));
    if (shared.length) box.append(tag("p", shared.join(" \xB7 ") + (report.people === 1 ? "" : "  \u2500  " + report.people + "\uBA85 \uBAA8\uB450 \uC120\uD0DD")));
    else if (picked.length) box.append(tag("p", picked.map((t) => t.name + " " + t.votes + "\uD45C").join("  /  ")));
    else box.append(tag("p", "\uB2E4\uB978 \uBC88\uD638\uB97C \uB20C\uB7EC \uACE0\uB978 \uC601\uD654\uAC00 \uB098\uC624\uB294\uC9C0 \uD655\uC778\uD558\uC138\uC694."));
  }
  function table(headers, rows) {
    const el = tag("table");
    const head = el.createTHead().insertRow();
    for (const label of headers) head.append(tag("th", label));
    const body = el.createTBody();
    for (const list of rows) {
      const row = body.insertRow();
      list.forEach((v, i) => row.append(tag(i ? "td" : "th", v)));
    }
    return el;
  }
  function inspect(report) {
    const { people, films, top, joint, seats, reachable, together, split, history } = report;
    const solo = people === 1;
    text("people", demo ? "\uB450 \uC0AC\uB78C \uC608\uC2DC" : people + "\uBA85 \uD22C\uD45C");
    text("verdict", solo ? "\uB0B4\uAC00 \uACE0\uB978 \uC601\uD654" : joint.length ? "\uC6B0\uB9AC\uAC00 \uD568\uAED8 \uACE0\uB978 \uC601\uD654" : "\uACB9\uCE58\uB294 \uC120\uD0DD\uC774 \uC5C6\uC5B4\uC694");
    text("headline", joint.length ? joint.map((t) => t.name).join(" \xB7 ") : "\uAC01\uC790 \uB2E4\uB978 \uD55C \uD3B8");
    const first = tag("strong", reachable + "\uAC1C"), last = tag("strong", together + "\uAC1C");
    if (solo) text("difference", "AI \uB2F5\uBCC0 6\uAC1C \uC911 " + reachable + "\uAC1C\uC5D0 \uB0B4 \uC120\uD0DD\uC774 \uB098\uC654\uC5B4\uC694.");
    else get("difference").replaceChildren(tag("span", "\uAC01\uC790 \uACE0\uB978 \uC601\uD654\uAC00 \uD55C \uD3B8 \uC774\uC0C1"), first, tag("span", "\uADF8\uC911 \uB9CC\uC7A5\uC77C\uCE58 \uC601\uD654\uB3C4 \uC788\uB294 \uB2F5\uBCC0"), last);
    const labels = { miss: "\uC77C\uBD80", together: solo ? "\uC120\uD0DD" : "\uAC19\uC774", split: "\uAC01\uC790" };
    get("strip").replaceChildren(...seats.map((s, i) => {
      const b = tag("button", null, s.kind);
      b.id = "answer" + (i + 1);
      b.append(tag("b", i + 1), tag("span", s.covered ? labels[s.kind] : "\uC5C6\uC74C"));
      b.onclick = () => explain(report, i);
      return b;
    }));
    const firstInteresting = seats.findIndex((s) => s.kind === (split ? "split" : "together"));
    explain(report, Math.max(firstInteresting, 0));
    const count = top.filter((t) => t.votes === people).length;
    const best = joint[0];
    const line = tag("strong", top.length + "\uD3B8 \uC911 " + (solo ? "\uB0B4 \uC120\uD0DD " : "\uB9CC\uC7A5\uC77C\uCE58 ") + count + "\uD3B8");
    const leaders = top.map((t) => t.name).join(" \xB7 ");
    const detail = best ? best.rank ? best.name + "  \xB7  " + best.count + "/6\uD68C, " + (films.filter((t) => t.rank === best.rank).length > 1 ? "\uACF5\uB3D9 " : "") + best.rank + "\uC704" : best.name + "  \xB7  0/6\uD68C, \uAC19\uC740 \uC81C\uBAA9\uC73C\uB85C \uCD94\uCD9C\uB418\uC9C0 \uC54A\uC558\uC5B4\uC694." : "\uCD5C\uB2E4 \uB4DD\uD45C\uC791\uB3C4 \uC804\uC6D0 \uB3D9\uC758\uAE4C\uC9C0 " + (people - films[0].votes) + "\uBA85\uC774 \uB354 \uD544\uC694\uD574\uC694.";
    get("ranking").replaceChildren(tag("small", "AI \uB2F5\uBCC0\uC5D0 \uAC00\uC7A5 \uC790\uC8FC \uB098\uC628 " + leaders), line, tag("p", detail));
    get("ledger").open = false;
    const list = films.filter((t) => t.votes || t.rank === 1);
    get("table").replaceChildren(
      table(["\uC81C\uBAA9", "\uC120\uD0DD", "\uB4F1\uC7A5", "\uC21C\uC704"], list.map((t) => [t.name, t.votes + "\uD45C", t.count + "/6", t.rank ? t.rank + "\uC704" : "\u2014"])),
      tag("p", "\uD22C\uD45C\uD55C \uC601\uD654\uC640 \uB4F1\uC7A5 \uD69F\uC218 1\uC704\uB9CC \uD45C\uC2DC\uD574\uC694. \uAC19\uC740 \uD69F\uC218\uB294 \uAC19\uC740 \uC21C\uC704\uC608\uC694. 0\uD68C\uB294 \uCD94\uCD9C\uB41C \uC81C\uBAA9\uACFC \uC77C\uCE58\uD558\uC9C0 \uC54A\uC740 \uACBD\uC6B0\uC608\uC694.")
    );
    get("historyTable").hidden = true;
    get("comparison").setAttribute("aria-expanded", "false");
    const rows = [...history].reverse().concat({ ...report, week: data.week });
    get("historyTable").replaceChildren(
      table(
        solo ? ["\uC2DC\uC791 \uC8FC", "\uB0B4 \uC120\uD0DD\uC774 \uC788\uB294 \uB2F5\uBCC0"] : ["\uC2DC\uC791 \uC8FC", "\uAC01\uC790 \uD55C \uD3B8 \uC774\uC0C1", "\uADF8\uC911 \uACF5\uD1B5\uC791"],
        rows.map((t) => solo ? [short(t.week), t.reachable + "/6"] : [short(t.week), t.reachable + "/6", t.together + "/6"])
      ),
      tag("p", "\uBC29\uAE08 \uACE0\uB978 \uC81C\uBAA9\uC744 \uC138 \uC8FC\uC758 \uB2F5\uBCC0\uC5D0 \uB611\uAC19\uC774 \uB300\uC785\uD588\uC5B4\uC694. \uB9E4\uC8FC \uB2F5\uBCC0 \uC5EC\uC12F \uAC1C\uC529 \uBE44\uAD50\uD569\uB2C8\uB2E4.")
    );
  }
  function decide(report) {
    const { joint, films, people } = report;
    const options = films.filter((t) => t.votes === films[0].votes);
    const unanimous = joint.length > 0;
    const commit = get("chooseMovie");
    const buttons = options.map((item) => {
      const b = tag("button", item.name + " \xB7 " + item.votes + "/" + people + "\uBA85");
      b.onclick = () => choose(item);
      return b;
    });
    function choose(item) {
      movie = item;
      buttons.forEach((b, i) => pressed(b, options[i] === item));
      commit.disabled = !item;
      commit.textContent = demo ? "\uC6B0\uB9AC \uAC00\uC871\uB3C4 \uD22C\uD45C\uD558\uAE30" : !item ? "\uD55C \uD3B8\uC744 \uBA3C\uC800 \uC815\uD574 \uC8FC\uC138\uC694" : unanimous ? item.name + " \uC800\uC7A5\uD558\uACE0 \uC57D\uC18D \uC7A1\uAE30" : "\uB2E4 \uAC19\uC774 \uC758\uB17C\uD588\uC5B4\uC694 \xB7 " + item.name + " \uC800\uC7A5";
    }
    get("leaders").replaceChildren(...buttons);
    get("leaders").hidden = options.length === 1 || demo;
    text("prompt", demo ? "\uC608\uC2DC \uD22C\uD45C\uB294 \uAE30\uB85D\uC5D0 \uB0A8\uC9C0 \uC54A\uC544\uC694" : unanimous ? options.length > 1 ? "\uAC19\uC774 \uACE0\uB978 \uC601\uD654 \uC911 \uD55C \uD3B8\uC744 \uC815\uD558\uC138\uC694" : "\uC624\uB298 \uBCFC \uD55C \uD3B8\uC744 \uC815\uD560\uAE4C\uC694?" : "\uB9CC\uC7A5\uC77C\uCE58\uB294 \uC5C6\uC5B4\uC694. \uCD5C\uB2E4 \uB4DD\uD45C\uC791\uC744 \uD568\uAED8 \uC758\uB17C\uD574 \uC8FC\uC138\uC694.");
    get("saveHint").hidden = demo;
    choose(options.length === 1 ? options[0] : null);
    if (demo) {
      commit.disabled = false;
      commit.textContent = "\uC6B0\uB9AC \uAC00\uC871\uB3C4 \uD22C\uD45C\uD558\uAE30";
    }
  }
  function reveal() {
    const report = compareBallots(data, ballots);
    ballots = [];
    inspect(report);
    decide(report);
    show("result");
    get("experiment").hidden = false;
  }
  function finish() {
    if (demo) {
      restart();
      return;
    }
    if (!movie) return;
    const { name, count } = movie;
    const saved = store.save({ id: "family", week: data.week, name, names: [name], count });
    text("winner", name);
    text("status", saved ? "\uC774 \uAE30\uAE30\uC5D0 \uC800\uC7A5\uD588\uC5B4\uC694. \uB2E4\uC74C \uC8FC\uC758 \uCD94\uCC9C \uD69F\uC218\uC640 \uBE44\uAD50\uD560 \uC218 \uC788\uC5B4\uC694." : "\uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694. \uB2EC\uB825 \uD30C\uC77C\uACFC \uC57D\uC18D \uBB38\uAD6C\uB294 \uC0AC\uC6A9\uD560 \uC218 \uC788\uC5B4\uC694.");
    get("records").hidden = !saved;
    get("when").value = saturday();
    text("message", "");
    get("manual").hidden = true;
    show("receipt");
  }
  function plan() {
    const when = get("when").value;
    const event = when && showtimePlan({ theme: "film", name: movie.name, when, url: "" });
    if (!event) text("message", "\uD55C\uAD6D \uC2DC\uAC04\uC73C\uB85C \uC9C0\uAE08\uBCF4\uB2E4 \uB4A4\uC758 \uB0A0\uC9DC\uC640 \uC2DC\uAC04\uC744 \uACE8\uB77C \uC8FC\uC138\uC694.");
    return event;
  }
  function download() {
    const event = plan();
    if (!event) return;
    try {
      const a = tag("a");
      a.href = URL.createObjectURL(new Blob([event.ics], { type: "text/calendar;charset=utf-8" }));
      a.download = "\uD568\uAED8\uBCFC\uC601\uD654.ics";
      setTimeout(() => URL.revokeObjectURL(a.href), 3e4);
      a.click();
      text("message", "\uBC1B\uC740 \uD30C\uC77C\uC744 \uB2EC\uB825 \uC571\uC5D0\uC11C \uC5F4\uC5B4 \uCD94\uAC00\uD574 \uC8FC\uC138\uC694.");
    } catch {
      text("message", "\uD30C\uC77C\uC744 \uB9CC\uB4E4\uC9C0 \uBABB\uD588\uC5B4\uC694. \uC57D\uC18D \uBB38\uAD6C\uB97C \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.");
    }
  }
  async function copy() {
    const event = plan();
    if (!event) return;
    try {
      await navigator.clipboard.writeText(event.text);
      text("message", "\uC57D\uC18D \uBB38\uAD6C\uB97C \uBCF5\uC0AC\uD588\uC5B4\uC694.");
    } catch {
      const field = get("manual");
      field.hidden = false;
      field.value = event.text;
      field.select();
      text("message", "\uC120\uD0DD\uD55C \uBB38\uAD6C\uB97C \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.");
    }
  }
  function restart() {
    ballots = [];
    movie = null;
    demo = false;
    for (const id of ["winner", "headline", "strip", "ranking", "leaders", "table", "explain", "historyTable", "difference", "chooseMovie"]) get(id).replaceChildren();
    get("manual").value = "";
    get("when").value = "";
    ballot();
  }
  function start() {
    for (const b of clips) b.onclick = () => toggle(b.dataset.film);
    get("writeFilm").onsubmit = (e) => {
      e.preventDefault();
      const name = title(get("entry").value);
      if (!name || selection.includes(name)) {
        text("notice", name ? "\uC774\uBBF8 \uC120\uD0DD\uD55C \uC601\uD654\uC608\uC694." : "\uC601\uD654 \uC81C\uBAA9\uC744 \uB2E4\uC2DC \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
        return;
      }
      if (toggle(name)) {
        get("entry").value = "";
        get("custom").open = false;
        get("seal").focus({ preventScroll: true });
      }
    };
    get("seal").onclick = handover;
    get("undo").onclick = () => {
      ballots.pop();
      ballot();
    };
    get("pass").onclick = () => ballot();
    get("reveal").onclick = reveal;
    get("chooseMovie").onclick = finish;
    get("calendar").onclick = download;
    get("invite").onclick = copy;
    get("when").oninput = () => {
      text("message", "");
      get("manual").hidden = true;
    };
    get("restart").onclick = restart;
    get("comparison").onclick = () => {
      const panel = get("historyTable");
      panel.hidden = !panel.hidden;
      get("comparison").setAttribute("aria-expanded", String(!panel.hidden));
      if (!panel.hidden) panel.scrollIntoView({ block: "nearest" });
    };
    get("experiment").onclick = () => {
      get("proof").open = true;
      get("proof").querySelector("summary").focus({ preventScroll: true });
      get("proof").scrollIntoView({ block: "start" });
    };
    get("broaden").onclick = () => {
      const view = get("boundary");
      view.hidden = !view.hidden;
      get("broaden").setAttribute("aria-expanded", String(!view.hidden));
      if (!view.hidden) view.scrollIntoView({ block: "nearest" });
    };
    const { without, pairs, hit } = data.analysis;
    const exclude = [...get("exclude").children];
    exclude.forEach((b, i) => b.onclick = () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      exclude.forEach((item) => pressed(item, on && item === b));
      text("counter", (on ? without[i] : hit) + " / " + pairs + "\uC30D \xB7 " + (on ? i + 1 + "\uBC88 \uC81C\uC678" : "\uC751\uB2F5 6\uAC1C \uBAA8\uB450 \uD3EC\uD568"));
      get("loss").hidden = !on || hit === without[i];
      if (get("loss").hidden) return;
      const lost = witnesses(data.level.items, i);
      let index = 0;
      function witness() {
        const [first, second] = lost[index].ballots;
        get("pair").replaceChildren(
          tag("b", i + 1 + "\uBC88\uC5D0\uB9CC \uD568\uAED8 \uB098\uC628 \uC870\uD569 " + (index + 1) + " / " + lost.length),
          tag("div", "\uCCAB\uC9F8  \xB7  " + first.join(" / ")),
          tag("div", "\uB458\uC9F8  \xB7  " + second.join(" / "))
        );
      }
      get("another").hidden = lost.length < 2;
      get("another").onclick = () => {
        index = (index + 1) % lost.length;
        witness();
      };
      get("tryPair").hidden = !!(ballots.length || selection.length || movie);
      get("tryPair").onclick = () => {
        if (ballots.length || selection.length || movie) return;
        demo = true;
        ballots = lost[index].ballots;
        reveal();
      };
      witness();
    });
    get("example").onclick = () => {
      const names = data.level.items.map((t) => t.name);
      const sample = ["\uADF9\uD55C\uC9C1\uC5C5", "\uAD6D\uC81C\uC2DC\uC7A5", "\uB2F4\uBCF4"].every((t) => names.includes(t)) ? ["\uADF9\uD55C\uC9C1\uC5C5", "\uAD6D\uC81C\uC2DC\uC7A5", "\uB2F4\uBCF4"] : [names[0], names[1], names.at(-1)];
      demo = true;
      ballots = [[sample[0], sample[2]], [sample[1], sample[2]]];
      reveal();
    };
    if (store.read().some((t) => t.id === "family")) {
      get("shelfLink").className = "saved";
      get("shelfLink").hidden = false;
      get("theaterLink").hidden = true;
    }
  }
  var { search, hash } = location;
  if (search.includes("mode=focus") || /^#(detective|lab|cardSpace|write|ban|deck|inbox|today|relay|rules|album)/.test(hash))
    location.replace("film-card-0.html" + search + hash);
  else if (/^#(week=|familyShelf|play)/.test(hash)) location.replace("theater.html" + search + hash);
  else start();
})();
