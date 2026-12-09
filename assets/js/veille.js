/* =========================================================
   Page Veille technologique : chiffrement RSA
   1. Fil d'actualité automatique (lit data/veille.json, mis à jour chaque jour par GitHub Actions)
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
});
