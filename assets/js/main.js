/* =========================================================
   Portfolio BTS SIO SLAM – scripts
   1. Menu mobile
   2. Menu déroulant E5 (souris, clic et clavier)
   3. Filtres des projets
   4. Fenêtres de détail des projets (<dialog>)
   5. Formulaire de contact (validation + envoi via Formspree)
   6. Année du pied de page
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  /* ---------- Écran d'accueil : un clic le fait disparaître tout de suite ---------- */
  const splash = document.querySelector(".splash");
  if (splash && document.documentElement.classList.contains("show-splash")) {
    splash.addEventListener("click", () => splash.classList.add("is-leaving"));
    splash.addEventListener("animationend", (e) => {
      if (e.target === splash) splash.remove();
    });
  } else if (splash) {
    splash.remove();
  }

  /* ---------- 1. Menu mobile ---------- */
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("main-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    });
  }

  /* ---------- 2. Menu déroulant E5 ---------- */
  const dropdownItems = document.querySelectorAll(".nav-item--dropdown");
  const hoverCapable = window.matchMedia("(hover: hover) and (min-width: 961px)");

  dropdownItems.forEach((item) => {
    const button = item.querySelector("[aria-haspopup]");
    const menu = item.querySelector(".dropdown");
    const links = menu ? menu.querySelectorAll("a") : [];
    let closeTimer;

    const open = () => {
      clearTimeout(closeTimer);
      item.classList.add("is-open");
      button.setAttribute("aria-expanded", "true");
    };
    const close = () => {
      item.classList.remove("is-open");
      button.setAttribute("aria-expanded", "false");
    };

    button.addEventListener("click", () => {
      item.classList.contains("is-open") ? close() : open();
    });

    item.addEventListener("mouseenter", () => { if (hoverCapable.matches) open(); });
    item.addEventListener("mouseleave", () => {
      if (hoverCapable.matches) closeTimer = setTimeout(close, 120);
    });

    // Clavier : flèche bas pour entrer dans le menu, Échap pour en sortir
    button.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" && links.length) {
        e.preventDefault();
        open();
        links[0].focus();
      }
    });
    item.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        close();
        button.focus();
      }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && document.activeElement.closest(".dropdown")) {
        e.preventDefault();
        const list = Array.from(links);
        const i = list.indexOf(document.activeElement);
        const next = e.key === "ArrowDown" ? (i + 1) % list.length : (i - 1 + list.length) % list.length;
        list[next].focus();
      }
    });

    // Fermer quand on clique ailleurs ou quand le focus sort du menu
    document.addEventListener("click", (e) => { if (!item.contains(e.target)) close(); });
    item.addEventListener("focusout", (e) => {
      if (!item.contains(e.relatedTarget)) close();
    });
  });

  /* ---------- 3. Filtres des projets ---------- */
  const filters = document.querySelectorAll(".filter");
  const cards = document.querySelectorAll(".project-card");
  const empty = document.querySelector(".empty-state");

  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = btn.dataset.filter;
      filters.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));

      let visible = 0;
      cards.forEach((card) => {
        const comps = (card.dataset.comp || "").split(" ");
        const show = value === "all" || comps.includes(value);
        card.hidden = !show;
        if (show) visible++;
      });
      if (empty) empty.hidden = visible > 0;
    });
  });

  /* ---------- 4. Fenêtres de détail ---------- */
  document.querySelectorAll("[data-open]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const dialog = document.getElementById(trigger.dataset.open);
      if (dialog && typeof dialog.showModal === "function") dialog.showModal();
    });
  });

  document.querySelectorAll("dialog.modal").forEach((dialog) => {
    dialog.querySelectorAll("[data-close]").forEach((btn) =>
      btn.addEventListener("click", () => dialog.close())
    );
    // Clic sur le fond assombri = fermeture
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  });

  // Ouvre directement une fiche si l'URL contient #modal-xxx (liens depuis l'accueil ou la page E5)
  if (location.hash.startsWith("#modal-")) {
    const target = document.getElementById(location.hash.slice(1));
    if (target && typeof target.showModal === "function") target.showModal();
  }

  /* ---------- 5. Formulaire de contact ---------- */
  const form = document.getElementById("contact-form");

  if (form) {
    const status = form.querySelector(".form-status");
    const submit = form.querySelector('button[type="submit"]');
    const submitLabel = submit.innerHTML;

    const messages = {
      name: "Indiquez votre nom.",
      email: "Indiquez une adresse email valide, par exemple nom@entreprise.fr.",
      subject: "Choisissez un objet.",
      message: "Écrivez un message d'au moins 20 caractères.",
      consent: "Cochez la case pour accepter l'utilisation de vos données.",
    };

    const showError = (field, text) => {
      const wrapper = field.closest(".field") || field.closest(".consent");
      const error = form.querySelector(`#${field.id}-error`);
      if (wrapper) wrapper.classList.toggle("has-error", Boolean(text));
      if (error) error.textContent = text || "";
      field.setAttribute("aria-invalid", text ? "true" : "false");
    };

    const validate = (field) => {
      let error = "";
      if (field.type === "checkbox") {
        if (!field.checked) error = messages[field.name];
      } else if (field.name === "message") {
        if (field.value.trim().length < 20) error = messages.message;
      } else if (!field.checkValidity() || !field.value.trim()) {
        error = messages[field.name];
      }
      showError(field, error);
      return !error;
    };

    const fields = form.querySelectorAll("[required]");
    fields.forEach((field) => {
      field.addEventListener("blur", () => validate(field));
      field.addEventListener("input", () => {
        if (field.getAttribute("aria-invalid") === "true") validate(field);
      });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.className = "form-status";
      status.textContent = "";

      const results = Array.from(fields).map(validate);
      if (results.includes(false)) {
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // Champ piège anti-robots : s'il est rempli, on ignore l'envoi
      if (form.querySelector(".hp-field input").value) return;

      const data = new FormData(form);
      const endpoint = form.getAttribute("action") || "";
      const formspreeReady = endpoint.includes("formspree.io") && !endpoint.includes("VOTRE_ID");

      // Sans identifiant Formspree, le message ne peut pas partir : on oriente vers LinkedIn
      if (!formspreeReady) {
        status.classList.add("is-error");
        status.textContent = "Le formulaire n'est pas encore activé. En attendant, contactez-moi sur LinkedIn.";
        return;
      }

      submit.disabled = true;
      submit.textContent = "Envoi en cours…";

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(String(response.status));
        form.reset();
        status.classList.add("is-success");
        status.textContent = "Message envoyé. Je vous réponds sous 48 heures.";
      } catch (err) {
        status.classList.add("is-error");
        status.textContent = "Le message n'est pas parti. Vérifiez votre connexion, puis réessayez ou écrivez-moi directement par email.";
      } finally {
        submit.disabled = false;
        submit.innerHTML = submitLabel;
      }
    });
  }

  /* ---------- Vidéo YouTube chargée seulement au clic (aucun cookie avant) ---------- */
  document.querySelectorAll("[data-youtube]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.youtube;
      if (!/^[\w-]{11}$/.test(id)) return;
      const frame = document.createElement("iframe");
      frame.className = "video-frame";
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      frame.title = btn.getAttribute("aria-label") || "Vidéo YouTube";
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      frame.allowFullscreen = true;
      btn.replaceWith(frame);
      frame.focus();
    });
  });

  /* ---------- 6. Année du pied de page ---------- */
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
});
