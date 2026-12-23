(() => {
  // src/relay.mjs
  var valid = (word) => typeof word === "string" && /^[가-힣]{2,4}$/.test(word) && new Set(word).size > 1;
  var compact = (s) => s.normalize("NFKC").toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
  function available(card, word) {
    if (!valid(word) || !card?.name || !Array.isArray(card.terms)) return false;
    const terms = [...card.terms, ...card.focus?.terms ?? []];
    return [card.name, ...terms.map((t) => t.word)].every((value) => {
      const other = compact(value);
      return !other.includes(word) && !word.includes(other);
    });
  }
  function chooseReply(cards, index, text) {
    if (!Array.isArray(cards) || !Number.isInteger(index) || !cards[index] || typeof text !== "string" || text.length > 80) return null;
    const normalized = text.normalize("NFKC");
    let best = null, rate = 0;
    for (let step = 1; step < cards.length; step++) {
      const next = (index + step) % cards.length;
      const card = cards[next];
      if (card?.name === cards[index].name) continue;
      for (const { word, count } of card?.echoes ?? []) {
        if (normalized.includes(word) && available(card, word) && count / card.total > rate) {
          rate = count / card.total;
          best = { index: next, word };
        }
      }
    }
    if (best) return best;
    const tokens = normalized.match(/[가-힣]{2,}/g) ?? [];
    for (const token of tokens) {
      const word = token.replace(/^(.{2,}?)(?:에서|에게|으로|처럼|까지|부터|의|을|를|이|가|은|는|에|와|과|도|로)$/, "$1").slice(0, 4);
      if (!valid(word)) continue;
      for (let step = 1; step < cards.length; step++) {
        const next = (index + step) % cards.length;
        if (cards[next]?.name !== cards[index].name && available(cards[next], word)) return { index: next, word };
      }
    }
    return null;
  }
  function readRelay(params, card) {
    const words = params.getAll("ban"), depths = params.getAll("depth");
    if (!words.length && !depths.length) return { word: "", depth: 1 };
    if (words.length !== 1 || depths.length !== 1 || !/^(?:[2-9]|[1-9]\d)$/.test(depths[0]) || !available(card, words[0])) return null;
    return { word: words[0], depth: Number(depths[0]) };
  }
  function relayCard(card, word) {
    return available(card, word) ? { ...card, terms: [...card.terms, { word }] } : card;
  }

  // src/note.mjs
  var clean = (s) => s.normalize("NFKC").toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
  function cardFile(theme, index) {
    return index ? theme + "-card-" + index + ".html" : theme === "film" ? "index.html" : "games.html";
  }
  function inspect(card, line) {
    const phrase = clean(line);
    const hits = [card.name, ...card.terms.map((t) => t.word)].filter((s) => phrase.includes(clean(s)));
    return { hits, ok: !hits.length && phrase.length >= 6 && new Set(phrase).size >= 3 && line.length <= 80 };
  }
  function variant(card, focus) {
    return focus && card.focus ? { ...card, ...card.focus } : card;
  }
  function readNote(hash, decks2) {
    const q = new URLSearchParams(hash.slice(1));
    const theme = q.get("set"), week = q.get("w"), i = q.get("n"), text = q.get("hint");
    if (!["film", "play"].includes(theme) || !/^[0-9]{1,2}$/.test(i) || week !== decks2[theme].week || !text) return null;
    const original = decks2[theme].cards[Number(i)];
    const focus = q.get("mode") === "focus";
    if (!original || focus && !original.focus) return null;
    const relay = readRelay(q, original);
    const card = variant(original, focus);
    if (!relay || !inspect(relayCard(card, relay.word), text).ok) return null;
    return { card, text, theme, index: Number(i), relay, week };
  }

  // src/inbox.mjs
  function todaysNote(deck, day) {
    const { cards, week, inbox } = deck;
    if (!inbox?.length || !Number.isSafeInteger(day) || day < 0) return null;
    const { index, text } = inbox[day % inbox.length];
    const card = cards[index];
    const choices = [1, 2].map((i) => cards[(index + i) % cards.length].name);
    choices.splice(day % 3, 0, card.name);
    return { card, text, theme: "film", index, relay: { word: "", depth: 1 }, week, choices, day };
  }

  // src/letters.mjs
  function koreaDay(now) {
    return Math.floor((now + 9 * 36e5) / 864e5);
  }

  // src/reel.mjs
  function previousFrames(params, cards, index, depth) {
    const raw = params.getAll("frames");
    if (raw.length !== 1 || !/^\d{1,2}(?:,\d{1,2})?$/.test(raw[0])) return [];
    const arr = raw[0].split(",").map(Number);
    if (arr.length >= depth || arr.some((n, i) => !cards[n] || n === (arr[i + 1] ?? index))) return [];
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
  function samples(card, cards, index) {
    const [start, ...ends] = drafts[card.name] ?? [];
    return ends.flatMap((word) => {
      const text = start + word;
      const next = chooseReply(cards, index, text);
      if (!inspect(card, text).ok || next?.word !== word || !cards[next.index].echoes.some((e) => e.word === word)) return [];
      return [{ word, text }];
    });
  }
  function previewRoute(cards, index, word) {
    if (!Array.isArray(cards) || !Number.isInteger(index) || !cards[index] || typeof word !== "string") return null;
    const first = samples(cards[index], cards, index).find((s) => s.word === word);
    if (!first) return null;
    const next = chooseReply(cards, index, first.text);
    const middle = relayCard(cards[next.index], next.word);
    for (const sample of samples(middle, cards, next.index)) {
      const last = chooseReply(cards, next.index, sample.text);
      if (last.index !== index) return { frames: [index, next.index, last.index], words: [word, last.word] };
    }
    return null;
  }

  // public/ticket.mjs
  var cream = "#fff6df";
  var ink = "#202923";
  var green = "#005644";
  var yellow = "#ffce3c";
  var red = "#c43220";
  var display = '"Black Han Sans","Malgun Gothic",sans-serif';
  function print(ctx, text, x, y, size, color, width, align = "left", face = display) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = size + "px " + face;
    const measured = ctx.measureText(text).width;
    if (measured > width) ctx.font = Math.max(28, Math.floor(size * width / measured)) + "px " + face;
    ctx.fillText(text, x, y, width);
  }
  function box(ctx, x, y, w, h, radius, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function sticker(ctx, index) {
    ctx.save();
    ctx.rotate([-0.19, 0.18, -0.13][index]);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.lineJoin = ctx.lineCap = "round";
    function path(shape, fill) {
      const p = new Path2D(shape);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
      }
      ctx.stroke(p);
    }
    if (index === 0) {
      path("M-61 -7L-61 -22L-6 -58Q0 -62 6 -58L61 -22V-7Z", red);
      path("M-44 8V-48H44V8Z", cream);
      path("M-24 -34H22M-24 -21H8");
      path("M-61 -21L0 8L61 -21V52H-61Z", yellow);
      path("M-61 52L-33 28M61 52L33 28");
      ctx.translate(0, 24);
    } else if (index === 1) {
      path("M-31 -46Q-31 -63 -16 -63H16Q31 -63 31 -46V-32H-31Z", red);
      path("M-31 -36H31V33L0 72L-31 33Z", yellow);
      path("M-31 33L-16 27L0 33L16 27L31 33L0 72Z", cream);
      path("M-10 60H10L0 72Z", ink);
      path("M-34 -39H34V-24H-34Z", cream);
      ctx.translate(0, 1);
    } else {
      path("M-10 -53Q0 -76 10 -53L26 -26L55 -21Q75 -19 60 -2L36 20L42 48Q46 67 27 57L0 43L-27 57Q-46 67 -42 48L-36 20L-60 -2Q-75 -19 -55 -21L-26 -26Z", yellow);
      ctx.strokeStyle = cream;
      path("M-13 -25L0 -48");
      ctx.strokeStyle = ink;
      ctx.translate(0, 6);
    }
    path("M-12 -4V1M12 -4V1M-6 7Q0 15 6 7");
    ctx.strokeStyle = red;
    path("M-21 5H-18M18 5H21");
    ctx.restore();
  }
  function strip(ctx, titles) {
    box(ctx, 99, 302, 702, 666, 14, ink);
    for (let i = 0; i < 21; i++) {
      for (const x of [114, 764]) box(ctx, x, 317 + i * 31, 22, 16, 3, cream);
    }
    titles.forEach((title, i) => {
      const y = 322 + i * 215;
      box(ctx, 153, y, 594, 196, 10, cream);
      ctx.save();
      ctx.translate(248, y + 96);
      sticker(ctx, i);
      ctx.restore();
      print(ctx, "0" + (i + 1), 349, y + 63, 34, red, 60);
      box(ctx, 414, y + 46, 302, 3, 0, green);
      print(ctx, title, 346, y + 142, 69, green, 374);
    });
  }
  function punchedStub(ctx, depth, week) {
    for (let x = 98; x < 810; x += 32) box(ctx, x, 1009, 18, 4, 2, ink);
    for (const x of [58, 842]) {
      ctx.beginPath();
      ctx.arc(x, 1011, 31, 0, Math.PI * 2);
      ctx.fillStyle = green;
      ctx.fill();
    }
    print(ctx, "\uAE08\uC9C0\uC5B4 \uCABD\uC9C0 \uB9B4\uB808\uC774", 103, 1113, 54, green, 465);
    const small = 'Arial,"Malgun Gothic",sans-serif';
    print(ctx, "nlnh-ai.github.io/genrank-pairs/", 105, 1162, 31, ink, 467, "left", small);
    print(ctx, "\uCD9C\uCC98  GenRank.com   \xB7   " + week + " \uC2DC\uC791 \uC8FC", 105, 1239, 27, ink, 486, "left", small);
    ctx.save();
    ctx.translate(695, 1153);
    ctx.rotate(-0.14);
    ctx.strokeStyle = red;
    for (const radius of [108, 96]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = radius === 108 ? 7 : 3;
      ctx.stroke();
    }
    print(ctx, "\uB9B4\uB808\uC774", 0, -35, 29, red, 110, "center");
    print(ctx, String(depth), 0, 34, 75, red, 130, "center");
    print(ctx, "\uBC88\uC9F8 \uCABD\uC9C0", 0, 66, 24, red, 119, "center");
    ctx.restore();
  }
  async function downloadTicket(titles, depth, week, theme) {
    const film = theme === "film";
    const headline = film ? "\uC6B0\uB9AC\uAC00 \uC774\uC740 \uC138 \uD3B8" : "\uC6B0\uB9AC\uAC00 \uC774\uC740 \uC138 \uD310";
    const label = film ? "\uD55C\uAD6D \uC601\uD654" : "\uBCF4\uB4DC\uAC8C\uC784";
    const glyphs = ["\uC9DD\uAFCD\uBB38\uAD6C \uAE08\uC9C0\uC5B4 \uCABD\uC9C0 \uB9B4\uB808\uC774 \uBC88\uC9F8 \uCABD\uC9C0 0123456789", headline, label, ...titles].join("");
    await document.fonts.load('72px "Black Han Sans"', glyphs).catch(() => {
    });
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    box(ctx, 0, 0, 900, 1350, 0, green);
    for (let x = 12; x < 900; x += 25) {
      for (let y = 10; y < 1350; y += 25) box(ctx, x, y, 4, 4, 2, "#fff6df45");
    }
    box(ctx, 65, 63, 784, 1246, 26, ink);
    box(ctx, 58, 52, 784, 1246, 26, cream);
    box(ctx, 99, 94, 702, 68, 34, yellow);
    print(ctx, "\uC9DD\uAFCD\uBB38\uAD6C", 134, 142, 36, green, 150);
    print(ctx, label, 766, 142, 36, green, 160, "right");
    for (let i = 0; i < 3; i++) {
      const x = 410 + i * 40, y = 128;
      ctx.fillStyle = red;
      ctx.fill(new Path2D(`M${x} ${y - 19}l5 14 14 5 -14 5 -5 14 -5 -14 -14 -5 14 -5Z`));
    }
    print(ctx, headline, 450, 263, 91, ink, 709, "center");
    strip(ctx, titles);
    punchedStub(ctx, depth, week);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "\uC9DD\uAFCD\uBB38\uAD6C-" + label + "-\uB9B4\uB808\uC774-" + depth + ".png";
    a.click();
  }

  // src/encore.mjs
  function souvenir(theme, titles, day) {
    if (!["film", "play"].includes(theme) || !Number.isSafeInteger(day) || !Array.isArray(titles) || titles.length !== 3) return null;
    if (titles.some((name, i) => typeof name !== "string" || !name.trim() || name.length > 80 || name === titles[i + 1])) return null;
    return { theme, titles, day };
  }

  // src/plan.mjs
  var validTitle = (title) => typeof title === "string" && title.length <= 80 && /^[가-힣a-zA-Z0-9]+(?: [가-힣a-zA-Z0-9]+)*$/.test(title);
  function decide(cards, frames, first, second) {
    if (!Array.isArray(cards) || !Array.isArray(frames) || frames.length !== 3 || new Set(frames).size !== 3) return null;
    if (!frames.includes(first) || !frames.includes(second)) return null;
    const titles = /* @__PURE__ */ new Set();
    for (const i of frames) {
      if (!Number.isSafeInteger(i) || i < 0 || i >= cards.length) return null;
      const card = cards[i];
      if (!validTitle(card?.name) || !Number.isSafeInteger(card.total) || card.total <= 0) return null;
      titles.add(card.name);
    }
    if (titles.size !== 3) return null;
    const remaining = frames.filter((i) => i !== first && i !== second);
    const [a, b] = remaining;
    if (remaining.length === 1) return { index: a, reason: "only", remaining };
    if (cards[a].total === cards[b].total) return { index: a, reason: "tie", remaining };
    return { index: cards[a].total < cards[b].total ? a : b, reason: "rare", remaining };
  }
  function invitation(theme, title, when = "") {
    if (!["film", "play"].includes(theme) || !validTitle(title)) return null;
    const text = theme === "film" ? "\uC6B0\uB9AC \uB458\uC774 \uACE0\uB978 \uC601\uD654 \u3008" + title + "\u3009, \uAC19\uC774 \uBCFC\uB798?" : "\uC6B0\uB9AC \uB458\uC774 \uACE0\uB978 \uBCF4\uB4DC\uAC8C\uC784 \u3008" + title + "\u3009, \uD55C \uD310 \uD560\uB798?";
    if (when === "") return text;
    if (typeof when !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when) || when.startsWith("0000")) return null;
    const date = /* @__PURE__ */ new Date(when + "Z");
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 16) !== when) return null;
    const weekday = "\uC77C\uC6D4\uD654\uC218\uBAA9\uAE08\uD1A0"[date.getUTCDay()];
    return text + "\n" + date.getUTCFullYear() + "\uB144 " + (date.getUTCMonth() + 1) + "\uC6D4 " + date.getUTCDate() + "\uC77C(" + weekday + ") " + when.slice(11) + " (\uD55C\uAD6D \uC2DC\uAC04)";
  }

  // public/plan.mjs
  var $ = (id) => document.getElementById(id);
  function chart(cards, frames, winner, count) {
    const heading = document.createElement("b");
    heading.textContent = "\uC774\uBC88 \uC8FC AI \uB2F5\uBCC0 " + count + "\uAC1C\uC5D0\uC11C \uC774\uB984\uC774 \uB098\uC628 \uD69F\uC218";
    const rows = frames.map((i) => {
      const row = document.createElement("div");
      if (i === winner) row.className = "chosen";
      const bar = document.createElement("span");
      const ink2 = document.createElement("b");
      ink2.style.width = 100 * cards[i].total / count + "%";
      bar.append(ink2);
      const value = document.createElement("strong");
      value.textContent = cards[i].total + "\uAC1C";
      row.append(cards[i].name, bar, value);
      return row;
    });
    $("distribution").replaceChildren(heading, ...rows);
  }
  function offerPlan({ cards, count }, theme, frames, words) {
    const movie = theme === "film";
    const plan = $("plan");
    plan.hidden = false;
    plan.textContent = movie ? "\uB458\uC774 \uBCFC \uD55C \uD3B8 \uACE0\uB974\uAE30" : "\uB458\uC774 \uD560 \uAC8C\uC784 \uACE0\uB974\uAE30";
    function step(title, description) {
      $("ballot").querySelector(".path")?.remove();
      $("step").textContent = title;
      $("how").textContent = description;
      $("veto").replaceChildren();
      $("handoff").hidden = $("decision").hidden = true;
      $("step").focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    function pick(first) {
      const leading = first === void 0;
      step(
        leading ? "\uCCAB \uBC88\uC9F8 \uC0AC\uB78C \uCC28\uB840" : "\uB450 \uBC88\uC9F8 \uC0AC\uB78C \uCC28\uB840",
        (movie ? "\uC624\uB298\uC740 \uC548 \uBCFC \uC601\uD654" : "\uC624\uB298\uC740 \uC548 \uD560 \uAC8C\uC784") + " \uD558\uB098\uB97C \uBE7C\uC138\uC694. " + (leading ? "\uB458\uC774 \uB0A8\uAE34 \uC791\uD488\uC73C\uB85C \uC57D\uC18D\uC744 \uC7A1\uC544\uC694." : "\uAC19\uC740 \uAC78 \uBE7C\uBA74 AI \uB2F5\uBCC0\uC5D0 \uB35C \uB098\uC628 \uCABD\uC744 \uACE8\uB77C\uC694.")
      );
      if (words) {
        const path = document.createElement("p");
        path.className = "path";
        path.textContent = "\uC608\uC2DC \uD78C\uD2B8\uB85C \uC774\uC740 \uC138 \uD3B8 \xB7 " + cards[frames[0]].name + words.map((word, i) => " \u2192 \u2018" + word + "\u2019 \u2192 " + cards[frames[i + 1]].name).join("");
        $("how").after(path);
      }
      for (const i of frames) {
        const button = document.createElement("button");
        button.textContent = cards[i].name;
        button.onclick = () => {
          if (!leading) {
            result(decide(cards, frames, first, i));
            return;
          }
          step("\uC120\uD0DD\uC744 \uAC00\uB838\uC5B4\uC694", "\uC0C1\uB300\uC5D0\uAC8C \uD3F0\uC744 \uAC74\uB124\uC138\uC694. \uB2E4\uC74C \uC0AC\uB78C\uB3C4 \uC138 \uAC1C \uC911 \uD558\uB098\uB97C \uBE7C\uC694.");
          $("handoff").hidden = false;
          $("handoff").onclick = () => pick(i);
        };
        $("veto").append(button);
      }
    }
    function result(choice) {
      if (!choice) {
        step("\uB2E4\uC2DC \uACE8\uB77C \uC8FC\uC138\uC694", "\uAE30\uB150\uD45C\uB85C \uB3CC\uC544\uAC00\uC11C \uC0C8\uB85C \uC2DC\uC791\uD574 \uC8FC\uC138\uC694.");
        return;
      }
      const { index, remaining, reason } = choice;
      const title = cards[index].name;
      step(movie ? "\uB458\uC774 \uBCFC \uC601\uD654" : "\uB458\uC774 \uD560 \uAC8C\uC784", "");
      $("decision").hidden = false;
      $("winner").textContent = title;
      chart(cards, frames, index, count);
      const counts = remaining.map((i) => cards[i].name + " " + cards[i].total + "\uAC1C").join(", ");
      $("why").textContent = reason === "only" ? "\uC11C\uB85C \uB2E4\uB978 \uC791\uD488\uC744 \uD558\uB098\uC529 \uBE7C\uACE0 \uB458 \uB2E4 \uB0A8\uAE34 \uC720\uC77C\uD55C \uC120\uD0DD\uC774\uC5D0\uC694." : "\uAC19\uC740 \uC791\uD488\uC744 \uBE90\uC5B4\uC694. \uB0A8\uC740 \uAC74 " + counts + ". " + (reason === "rare" ? "\uB458 \uC911 \uB35C \uB098\uC628 \uCABD\uC744 \uACE8\uB790\uC5B4\uC694." : "\uAC19\uC740 \uC218\uB77C \uBA3C\uC800 \uB9DE\uD78C \uCABD\uC744 \uACE8\uB790\uC5B4\uC694.");
      $("when").value = "";
      const update = () => {
        const when = $("when").value;
        const text = invitation(theme, title, when);
        const ok = text && !$("when").validity.badInput && (!when || Date.parse(when + ":00+09:00") > Date.now());
        $("invitation").textContent = ok ? text : "\uC55E\uC73C\uB85C \uB9CC\uB0A0 \uC2DC\uAC04\uC744 \uACE0\uB974\uAC70\uB098 \uBE44\uC6CC \uB450\uC138\uC694.";
        $("inviteCopy").disabled = !ok;
        $("manualInvite").hidden = true;
        $("copied").textContent = "";
        return ok ? text : null;
      };
      $("when").oninput = update;
      update();
      $("inviteCopy").onclick = async () => {
        const text = update();
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          $("copied").textContent = "\uBCF5\uC0AC\uD588\uC5B4\uC694. \uB300\uD654\uBC29\uC5D0 \uBD99\uC5EC \uB123\uC5B4 \uBCF4\uB0B4\uC138\uC694.";
        } catch {
          $("manualInvite").hidden = false;
          $("manualInvite").value = text;
          $("manualInvite").select();
          $("copied").textContent = "\uC120\uD0DD\uB41C \uBB38\uAD6C\uB97C \uC9C1\uC811 \uBCF5\uC0AC\uD574 \uC8FC\uC138\uC694.";
        }
      };
    }
    plan.onclick = () => {
      $("opened").hidden = true;
      $("ballot").hidden = false;
      pick();
    };
    $("leavePlan").onclick = () => {
      $("ballot").hidden = true;
      $("opened").hidden = false;
      plan.focus();
    };
    $("replayPlan").onclick = () => pick();
    if (words) {
      $("leavePlan").textContent = "\uCABD\uC9C0 \uC4F0\uB7EC \uAC00\uAE30";
      $("leavePlan").onclick = () => location.assign(cardFile(theme, frames[0]));
      plan.onclick();
    }
  }

  // public/note.mjs
  var $2 = (id) => document.getElementById(id);
  var decks = JSON.parse($2("sets").textContent);
  var today = () => koreaDay(Date.now());
  var rollover;
  function openNote() {
    clearTimeout(rollover);
    $2("ballot").hidden = $2("fold").hidden = $2("plan").hidden = true;
    $2("opened").hidden = false;
    $2("plan").onclick = null;
    $2("openFold").onclick = null;
    $2("leavePlan").textContent = "\uAE30\uB150\uD45C\uB85C \uB3CC\uC544\uAC00\uAE30";
    $2("picks").replaceChildren();
    $2("picks").hidden = true;
    $2("from").textContent = "\uCE5C\uAD6C\uAC00 \uBCF4\uB0B8";
    $2("guess").reset();
    $2("guess").hidden = true;
    $2("passOn").hidden = true;
    $2("reel").hidden = true;
    $2("ticketError").textContent = "";
    document.getElementById("afterShow")?.remove();
    $2("frames").replaceChildren();
    $2("continue").removeAttribute("href");
    $2("back").href = "index.html";
    $2("back").className = "start";
    $2("back").textContent = "\uB098\uB3C4 \uBB38\uC81C \uB0B4\uAE30 \u2192";
    $2("topic").textContent = "\uC9DD\uAFCD\uBB38\uAD6C";
    for (const id of ["reply", "rulesNote", "inherited", "matchReason", "leg"]) $2(id).textContent = "";
    const daily = location.hash === "#today";
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.has("pick") && /^\d{1,2}$/.test(params.get("pick")) && params.get("w") === decks.film.week) {
      const tour = previewRoute(decks.film.cards, Number(params.get("pick")), params.get("word"));
      if (tour) {
        offerPlan(decks.film, "film", tour.frames, tour.words);
        return;
      }
    }
    const note = daily ? todaysNote(decks.film, today()) : readNote(location.hash, decks);
    if (!note) {
      $2("clue").textContent = "\uC774\uBC88 \uC8FC\uC5D0 \uC5F4 \uC218 \uC5C6\uB294 \uCABD\uC9C0\uC608\uC694. \uC0C8 \uBB38\uC81C\uB97C \uB9CC\uB4E4\uC5B4 \uBCF4\uC138\uC694.";
      return;
    }
    const { text, card, theme, relay, index, week } = note;
    if (!daily && new URLSearchParams(location.hash.slice(1)).get("fold") === "1") {
      $2("opened").hidden = true;
      $2("fold").hidden = false;
      $2("openFold").onclick = () => {
        $2("fold").hidden = true;
        $2("opened").hidden = false;
        $2("answer").focus({ preventScroll: true });
      };
    }
    $2("clue").textContent = text;
    $2("topic").textContent = (theme === "film" ? "\uD55C\uAD6D \uC601\uD654" : "\uBCF4\uB4DC\uAC8C\uC784") + (relay.word ? " \xB7 \uB9B4\uB808\uC774 " + relay.depth + "\uBC88\uC9F8" : "");
    $2("guess").hidden = daily;
    let tries = 0;
    const end = (correct) => {
      $2("guess").hidden = true;
      $2("picks").hidden = true;
      if (daily && correct) {
        try {
          localStorage.setItem("jjakkung-inbox", String(note.day));
        } catch {
        }
      }
      $2("reply").textContent = (correct ? tries + "\uBC88 \uB9CC\uC5D0 \uC815\uB2F5! " : "\uC815\uB2F5\uC740 ") + card.name;
      $2("rulesNote").textContent = card.terms.map((t) => t.word).join(" \xB7 ") + " \uC911 \uD558\uB098 \uC774\uC0C1\uC774 \uAD00\uB828 AI \uB2F5\uBCC0 " + card.total + "\uAC1C \uC911 " + card.covered + "\uAC1C\uC5D0 \uB098\uC654\uC5B4\uC694." + (relay.word ? " \uC9C0\uB09C \uD78C\uD2B8\uC5D0\uC11C \uBC1B\uC740 \uAE08\uC9C0\uC5B4\uB294 \u2018" + relay.word + "\u2019\uC600\uC5B4\uC694." : "");
      $2("back").href = cardFile(theme, 0);
      if (!correct) return;
      const prior = previousFrames(new URLSearchParams(location.hash.slice(1)), decks[theme].cards, index, relay.depth);
      const frames = [...prior, index];
      const titles = frames.map((i) => decks[theme].cards[i].name);
      $2("reel").hidden = false;
      $2("reelTitle").textContent = frames.length === 3 ? "\uC6B0\uB9AC\uAC00 \uC774\uC740 \uC138 \uCEF7" : "\uB458\uC774 \uACE0\uB974\uAE30\uAE4C\uC9C0 " + (3 - frames.length) + "\uBC88 \uB354 \uB9DE\uD600\uC694";
      for (let i = 0; i < 3; i++) {
        const el = document.createElement("li");
        el.textContent = titles[i] ?? "\uFF1F";
        if (i === titles.length - 1) el.className = "current";
        $2("frames").append(el);
      }
      $2("souvenir").hidden = frames.length !== 3;
      if (frames.length === 3) {
        if (new Set(titles).size === 3) offerPlan(decks[theme], theme, frames);
        else $2("reelTitle").textContent = "\uC138 \uCEF7 \uC644\uC131! \uB2E4\uB978 \uC81C\uBAA9\uC744 \uC774\uC5B4\uC57C \uB458\uC774 \uACE0\uB97C \uC218 \uC788\uC5B4\uC694.";
        const record = souvenir(theme, titles, today());
        if (record) try {
          localStorage.setItem("reel-" + record.day % 2, JSON.stringify(record));
          const invite = document.createElement("small");
          invite.id = "afterShow";
          invite.textContent = "\uB0B4\uC77C \uC5EC\uAE30\uC11C \uAC00\uC6B4\uB370 \uC81C\uBAA9\uC744 \uB9DE\uD600\uC694. \uC624\uB298\uC758 \uB9C8\uC9C0\uB9C9 \uC138 \uC81C\uBAA9\uC740 \uC774 \uAE30\uAE30\uC5D0 \uB0A8\uC544\uC694.";
          $2("souvenir").after(invite);
        } catch {
        }
      }
      $2("souvenir").onclick = () => downloadTicket(titles, relay.depth, week, theme).catch(() => {
        $2("ticketError").textContent = "\uAE30\uB150\uD45C\uB97C \uC800\uC7A5\uD560 \uC218 \uC5C6\uC5B4\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.";
      });
      const next = correct && relay.depth < 99 && chooseReply(decks[theme].cards, index, text);
      if (!next) return;
      const route = new URL(cardFile(theme, next.index), location.href);
      route.hash = new URLSearchParams({ ban: next.word, depth: relay.depth + 1, w: week, frames: frames.slice(-2).join(",") }).toString();
      $2("continue").href = route.href;
      $2("inherited").textContent = "\u2018" + next.word + "\u2019";
      const split = text.normalize("NFKC").split(next.word);
      if (split.length > 1) {
        const cut = document.createElement("mark");
        cut.textContent = next.word;
        $2("clue").replaceChildren(split.shift(), cut, split.join(next.word));
      }
      const target = decks[theme].cards[next.index];
      $2("continue").textContent = "\u2018" + target.name + "\u2019 \uD78C\uD2B8 \uC4F0\uAE30";
      const match = target.echoes.find((t) => t.word === next.word);
      $2("matchReason").textContent = match ? "\u2018" + target.name + "\u2019 \uAD00\uB828 AI \uB2F5\uBCC0 " + target.total + "\uAC1C \uC911 " + match.count + "\uAC1C\uC5D0 \uB098\uC628 \uB9D0\uC774\uC5D0\uC694." : "\uC55E \uD78C\uD2B8\uC5D0\uC11C \uBC1B\uC740 \uC774 \uB9D0\uB3C4 \uD53C\uD574\uC11C \uC4F0\uC138\uC694.";
      $2("leg").textContent = relay.depth + " \u2192 " + (relay.depth + 1) + "\uBC88\uC9F8";
      $2("passOn").hidden = false;
      $2("back").textContent = "\uC77C\uBC18 \uCABD\uC9C0 \uC0C8\uB85C \uC4F0\uAE30";
      $2("back").className = "plainBack";
      $2("answer").blur();
    };
    if (daily) {
      $2("from").textContent = "\uBB38\uAD6C\uC810\uC5D0\uC11C \uC628";
      $2("topic").textContent = "\uC624\uB298\uC758 \uD55C\uAD6D \uC601\uD654 \xB7 \uC138 \uD3B8 \uC911 \uD558\uB098\uB97C \uACE8\uB77C\uC694";
      $2("picks").hidden = false;
      for (const choice of note.choices) {
        const button = document.createElement("button");
        button.textContent = choice;
        button.onclick = () => {
          if (today() !== note.day) {
            openNote();
            return;
          }
          tries++;
          if (choice === card.name) {
            end(true);
            return;
          }
          button.disabled = true;
          $2("reply").textContent = "\uB2E4\uB978 \uC601\uD654\uC608\uC694. \uB2E4\uC2DC \uACE8\uB77C \uBCF4\uC138\uC694.";
        };
        $2("picks").append(button);
      }
      rollover = setTimeout(openNote, (note.day + 1) * 864e5 - 9 * 36e5 - Date.now() + 50);
      return;
    }
    $2("guess").onsubmit = (e) => {
      e.preventDefault();
      tries++;
      if (clean($2("answer").value) === clean(card.name)) end(true);
      else $2("reply").textContent = "\uB2E4\uB978 \uB2F5\uC744 \uC0DD\uAC01\uD574 \uBD10\uC694. " + tries + "\uBC88 \uC2DC\uB3C4\uD588\uC5B4\uC694.";
    };
    $2("reveal").onclick = () => end(false);
  }
  window.addEventListener("hashchange", openNote);
  openNote();
})();
