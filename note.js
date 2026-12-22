(() => {
  // src/note.mjs
  var clean = (s) => s.normalize("NFKC").toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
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
    const card = variant(original, focus);
    if (!inspect(card, text).ok) return null;
    return { card, text, theme };
  }

  // public/note.mjs
  var $ = (id) => document.getElementById(id);
  var decks = JSON.parse($("sets").textContent);
  var note = readNote(location.hash, decks);
  if (!note) $("clue").textContent = "\uC774\uBC88 \uC8FC\uC5D0 \uC5F4 \uC218 \uC5C6\uB294 \uCABD\uC9C0\uC608\uC694. \uC0C8 \uBB38\uC81C\uB97C \uB9CC\uB4E4\uC5B4 \uBCF4\uC138\uC694.";
  else {
    const { text, card, theme } = note;
    $("clue").textContent = text;
    $("topic").textContent = theme === "film" ? "\uD55C\uAD6D \uC601\uD654" : "\uBCF4\uB4DC\uAC8C\uC784";
    $("guess").hidden = false;
    let tries = 0;
    const end = (correct) => {
      $("guess").hidden = true;
      $("reply").textContent = (correct ? tries + "\uBC88 \uB9CC\uC5D0 \uC815\uB2F5! " : "\uC815\uB2F5\uC740 ") + card.name;
      $("rulesNote").textContent = "\uAE08\uC9C0\uC5B4\uB294 " + card.terms.map((t) => t.word).join(" \xB7 ") + ". \uAD00\uB828 AI \uB2F5\uBCC0 " + card.total + "\uAC1C \uC911 " + card.covered + "\uAC1C\uC5D0 \uB4F1\uC7A5\uD55C \uB2E8\uC5B4\uC608\uC694.";
      $("back").href = theme === "film" ? "film-card-0.html" : "games.html";
    };
    $("guess").onsubmit = (e) => {
      e.preventDefault();
      tries++;
      if (clean($("answer").value) === clean(card.name)) end(true);
      else $("reply").textContent = "\uB2E4\uB978 \uB2F5\uC744 \uC0DD\uAC01\uD574 \uBD10\uC694. " + tries + "\uBC88 \uC2DC\uB3C4\uD588\uC5B4\uC694.";
    };
    $("reveal").onclick = () => end(false);
  }
})();
