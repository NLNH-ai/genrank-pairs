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

  // public/note.mjs
  var $ = (id) => document.getElementById(id);
  var decks = JSON.parse($("sets").textContent);
  var today = () => koreaDay(Date.now());
  var rollover;
  function openNote() {
    clearTimeout(rollover);
    $("picks").replaceChildren();
    $("picks").hidden = true;
    $("from").textContent = "\uCE5C\uAD6C\uAC00 \uBCF4\uB0B8";
    $("guess").reset();
    $("guess").hidden = true;
    $("passOn").hidden = true;
    $("reel").hidden = true;
    $("ticketError").textContent = "";
    document.getElementById("afterShow")?.remove();
    $("frames").replaceChildren();
    $("continue").removeAttribute("href");
    $("back").href = "index.html";
    $("back").className = "start";
    $("back").textContent = "\uB098\uB3C4 \uBB38\uC81C \uB0B4\uAE30 \u2192";
    $("topic").textContent = "\uC9DD\uAFCD\uBB38\uAD6C";
    for (const id of ["reply", "rulesNote", "inherited", "matchReason", "leg"]) $(id).textContent = "";
    const daily = location.hash === "#today";
    const note = daily ? todaysNote(decks.film, today()) : readNote(location.hash, decks);
    if (!note) {
      $("clue").textContent = "\uC774\uBC88 \uC8FC\uC5D0 \uC5F4 \uC218 \uC5C6\uB294 \uCABD\uC9C0\uC608\uC694. \uC0C8 \uBB38\uC81C\uB97C \uB9CC\uB4E4\uC5B4 \uBCF4\uC138\uC694.";
      return;
    }
    const { text, card, theme, relay, index, week } = note;
    $("clue").textContent = text;
    $("topic").textContent = (theme === "film" ? "\uD55C\uAD6D \uC601\uD654" : "\uBCF4\uB4DC\uAC8C\uC784") + (relay.word ? " \xB7 \uB9B4\uB808\uC774 " + relay.depth + "\uBC88\uC9F8" : "");
    $("guess").hidden = daily;
    let tries = 0;
    const end = (correct) => {
      $("guess").hidden = true;
      $("picks").hidden = true;
      if (daily && correct) {
        try {
          localStorage.setItem("jjakkung-inbox", String(note.day));
        } catch {
        }
      }
      $("reply").textContent = (correct ? tries + "\uBC88 \uB9CC\uC5D0 \uC815\uB2F5! " : "\uC815\uB2F5\uC740 ") + card.name;
      $("rulesNote").textContent = card.terms.map((t) => t.word).join(" \xB7 ") + " \uC911 \uD558\uB098 \uC774\uC0C1\uC774 \uAD00\uB828 AI \uB2F5\uBCC0 " + card.total + "\uAC1C \uC911 " + card.covered + "\uAC1C\uC5D0 \uB098\uC654\uC5B4\uC694." + (relay.word ? " \uC9C0\uB09C \uD78C\uD2B8\uC5D0\uC11C \uBC1B\uC740 \uAE08\uC9C0\uC5B4\uB294 \u2018" + relay.word + "\u2019\uC600\uC5B4\uC694." : "");
      $("back").href = cardFile(theme, 0);
      if (!correct) return;
      const prior = previousFrames(new URLSearchParams(location.hash.slice(1)), decks[theme].cards, index, relay.depth);
      const frames = [...prior, index];
      const titles = frames.map((i) => decks[theme].cards[i].name);
      $("reel").hidden = false;
      $("reelTitle").textContent = frames.length === 3 ? "\uC6B0\uB9AC\uAC00 \uC774\uC740 \uC138 \uCEF7" : "\uAE30\uB150\uD45C\uAE4C\uC9C0 " + (3 - frames.length) + "\uBC88 \uB354 \uB9DE\uD600\uC694";
      for (let i = 0; i < 3; i++) {
        const el = document.createElement("li");
        el.textContent = titles[i] ?? "\uFF1F";
        $("frames").append(el);
      }
      $("souvenir").hidden = frames.length !== 3;
      if (frames.length === 3) {
        const record = souvenir(theme, titles, today());
        if (record) try {
          localStorage.setItem("reel-" + record.day % 2, JSON.stringify(record));
          const invite = document.createElement("small");
          invite.id = "afterShow";
          invite.textContent = "\uB0B4\uC77C \uC5EC\uAE30\uC11C \uAC00\uC6B4\uB370 \uC81C\uBAA9\uC744 \uB9DE\uD600\uC694. \uC624\uB298\uC758 \uB9C8\uC9C0\uB9C9 \uC138 \uC81C\uBAA9\uC740 \uC774 \uAE30\uAE30\uC5D0 \uB0A8\uC544\uC694.";
          $("souvenir").after(invite);
        } catch {
        }
      }
      $("souvenir").onclick = () => downloadTicket(titles, relay.depth, week, theme).catch(() => {
        $("ticketError").textContent = "\uAE30\uB150\uD45C\uB97C \uC800\uC7A5\uD560 \uC218 \uC5C6\uC5B4\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.";
      });
      const next = correct && relay.depth < 99 && chooseReply(decks[theme].cards, index, text);
      if (!next) return;
      const route = new URL(cardFile(theme, next.index), location.href);
      route.hash = new URLSearchParams({ ban: next.word, depth: relay.depth + 1, w: week, frames: frames.slice(-2).join(",") }).toString();
      $("continue").href = route.href;
      $("inherited").textContent = "\u2018" + next.word + "\u2019";
      const split = text.normalize("NFKC").split(next.word);
      if (split.length > 1) {
        const cut = document.createElement("mark");
        cut.textContent = next.word;
        $("clue").replaceChildren(split.shift(), cut, split.join(next.word));
      }
      const target = decks[theme].cards[next.index];
      const match = target.echoes.find((t) => t.word === next.word);
      $("matchReason").textContent = "\uB2E4\uC74C \uBB38\uC81C\uB294 \u2018" + target.name + "\u2019" + (match ? " \xB7 \uAD00\uB828 AI \uB2F5\uBCC0 " + target.total + "\uAC1C \uC911 " + match.count + "\uAC1C\uC5D0 \uC774 \uD45C\uD604\uC774 \uB098\uC654\uC5B4\uC694." : "");
      $("leg").textContent = relay.depth + " \u2192 " + (relay.depth + 1) + "\uBC88\uC9F8";
      $("passOn").hidden = false;
      $("back").textContent = "\uC77C\uBC18 \uCABD\uC9C0 \uC0C8\uB85C \uC4F0\uAE30";
      $("back").className = "plainBack";
    };
    if (daily) {
      $("from").textContent = "\uBB38\uAD6C\uC810\uC5D0\uC11C \uC628";
      $("topic").textContent = "\uC624\uB298\uC758 \uD55C\uAD6D \uC601\uD654 \xB7 \uC138 \uD3B8 \uC911 \uD558\uB098\uB97C \uACE8\uB77C\uC694";
      $("picks").hidden = false;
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
          $("reply").textContent = "\uB2E4\uB978 \uC601\uD654\uC608\uC694. \uB2E4\uC2DC \uACE8\uB77C \uBCF4\uC138\uC694.";
        };
        $("picks").append(button);
      }
      rollover = setTimeout(openNote, (note.day + 1) * 864e5 - 9 * 36e5 - Date.now() + 50);
      return;
    }
    $("guess").onsubmit = (e) => {
      e.preventDefault();
      tries++;
      if (clean($("answer").value) === clean(card.name)) end(true);
      else $("reply").textContent = "\uB2E4\uB978 \uB2F5\uC744 \uC0DD\uAC01\uD574 \uBD10\uC694. " + tries + "\uBC88 \uC2DC\uB3C4\uD588\uC5B4\uC694.";
    };
    $("reveal").onclick = () => end(false);
  }
  window.addEventListener("hashchange", openNote);
  openNote();
})();
