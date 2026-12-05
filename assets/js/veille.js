/* =========================================================
   Page Veille technologique : chiffrement RSA
   1. Fil d'actualité automatique (lit data/veille.json, mis à jour chaque jour par GitHub Actions)
   2. Démonstration RSA avec de petits nombres (BigInt)
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  /* ---------- 1. Fil d'actualité ---------- */
  const feed = document.getElementById("feed");
  const status = document.getElementById("feed-status");
  const filters = document.querySelectorAll("[data-theme-filter]");
  const moreBtn = document.getElementById("feed-more");

  const THEME_LABELS = {
    quantique: "Informatique quantique",
    normes: "Normes et réglementation",
    attaques: "Failles et attaques",
    general: "Actualité",
  };
  const PAGE_SIZE = 9;
  let items = [];
  let currentTheme = "all";
  let shown = PAGE_SIZE;

  const dateFr = (iso, withTime = false) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const opts = { day: "numeric", month: "long", year: "numeric" };
    if (withTime) Object.assign(opts, { hour: "2-digit", minute: "2-digit" });
    return d.toLocaleDateString("fr-FR", opts);
  };

  // Construit une carte avec textContent : le contenu du flux n'est jamais interprété comme du HTML
  const card = (item) => {
    const a = document.createElement("a");
    a.className = "feed-card";
    a.href = /^https?:\/\//.test(item.link) ? item.link : "#";
    a.target = "_blank";
    a.rel = "noopener";

    const top = document.createElement("div");
    top.className = "feed-top";
    const theme = document.createElement("span");
    theme.className = "feed-theme feed-theme--" + (THEME_LABELS[item.theme] ? item.theme : "general");
    theme.textContent = THEME_LABELS[item.theme] || THEME_LABELS.general;
    const lang = document.createElement("span");
    lang.className = "feed-lang";
    lang.textContent = item.lang === "en" ? "EN" : "FR";
    lang.title = item.lang === "en" ? "Article en anglais" : "Article en français";
    top.append(theme, lang);

    const title = document.createElement("h3");
    title.textContent = item.title;

    const meta = document.createElement("p");
    meta.className = "feed-meta";
    meta.textContent = `${item.source}, ${dateFr(item.date)}`;

    a.append(top, title, meta);
    return a;
  };

  const render = () => {
    if (!feed) return;
    const list = items.filter((i) => currentTheme === "all" || i.theme === currentTheme);
    feed.replaceChildren(...list.slice(0, shown).map(card));
    if (!list.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Aucun article dans ce thème pour le moment. Choisissez « Tous ».";
      feed.append(empty);
    }
    if (moreBtn) moreBtn.hidden = list.length <= shown;
  };

  filters.forEach((btn) =>
    btn.addEventListener("click", () => {
      currentTheme = btn.dataset.themeFilter;
      shown = PAGE_SIZE;
      filters.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      render();
    })
  );
  if (moreBtn) moreBtn.addEventListener("click", () => { shown += PAGE_SIZE; render(); });

  if (feed) {
    fetch("data/veille.json", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then((data) => {
        items = Array.isArray(data.items) ? data.items : [];
        status.textContent = `${items.length} articles. Dernière mise à jour le ${dateFr(data.updated_at, true)}.`;
        render();
      })
      .catch(() => {
        status.textContent = "Le fil n'a pas pu être chargé.";
        feed.innerHTML =
          '<p class="empty-state">Le fil s\'affiche une fois le site en ligne (GitHub Pages). ' +
          "Ouvert directement depuis l'ordinateur, le navigateur bloque la lecture du fichier data/veille.json.</p>";
      });
  }

  /* ---------- 2. Démonstration RSA ---------- */
  const form = document.getElementById("rsa-form");
  if (!form) return;
  const out = document.getElementById("rsa-out");
  const err = document.getElementById("rsa-error");

  const isPrime = (n) => {
    if (n < 2n) return false;
    for (let i = 2n; i * i <= n; i++) if (n % i === 0n) return false;
    return true;
  };
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  const modInverse = (a, m) => {               // algorithme d'Euclide étendu
    let [r0, r1, s0, s1] = [a, m, 1n, 0n];
    while (r1) {
      const q = r0 / r1;
      [r0, r1] = [r1, r0 - q * r1];
      [s0, s1] = [s1, s0 - q * s1];
    }
    return ((s0 % m) + m) % m;
  };
  const modPow = (base, exp, mod) => {          // exponentiation rapide
    let result = 1n;
    base %= mod;
    while (exp > 0n) {
      if (exp & 1n) result = (result * base) % mod;
      base = (base * base) % mod;
      exp >>= 1n;
    }
    return result;
  };

  const set = (id, value) => { document.getElementById(id).textContent = value; };

  const compute = () => {
    err.textContent = "";
    let p, q, e, m;
    try {
      [p, q, e, m] = ["rsa-p", "rsa-q", "rsa-e", "rsa-m"].map((id) => BigInt(form.elements[id].value.trim() || "0"));
    } catch {
      err.textContent = "Entrez uniquement des nombres entiers.";
      out.classList.add("is-stale");
      return;
    }
    const problems = [];
    if (p > 10000n || q > 10000n) problems.push("Gardez p et q sous 10 000 pour la démonstration.");
    if (!isPrime(p) || !isPrime(q)) problems.push("p et q doivent être des nombres premiers (exemples : 61, 53, 101, 113).");
    if (p === q) problems.push("p et q doivent être différents.");
    const n = p * q;
    const phi = (p - 1n) * (q - 1n);
    if (!problems.length && (e <= 1n || e >= phi || gcd(e, phi) !== 1n))
      problems.push(`e doit être compris entre 2 et ${phi - 1n} et n'avoir aucun diviseur commun avec φ(n) = ${phi}.`);
    if (!problems.length && (m < 0n || m >= n)) problems.push(`Le message m doit être compris entre 0 et ${n - 1n}.`);
    if (problems.length) {
      err.textContent = problems[0];
      out.classList.add("is-stale");
      return;
    }
    const d = modInverse(e, phi);
    const c = modPow(m, e, n);
    const back = modPow(c, d, n);
    out.classList.remove("is-stale");
    set("r-n", `${p} × ${q} = ${n}`);
    set("r-phi", `(${p} − 1) × (${q} − 1) = ${phi}`);
    set("r-pub", `(e = ${e}, n = ${n})`);
    set("r-priv", `(d = ${d}, n = ${n})`);
    set("r-c", `${m}^${e} mod ${n} = ${c}`);
    set("r-m", `${c}^${d} mod ${n} = ${back}`);
  };

  form.addEventListener("input", compute);
  form.addEventListener("submit", (e) => { e.preventDefault(); compute(); });
  compute();
});
