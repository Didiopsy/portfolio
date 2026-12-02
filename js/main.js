// ============================================
// NAVBAR — effet au scroll
// ============================================
const header = document.querySelector(".site-header");

const updateHeader = () => {
  // Si on a scrollé plus de 60px → ajoute la classe "scrolled"
  header.classList.toggle("scrolled", window.scrollY > 60);
};
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

// ============================================
// MENU MOBILE — hamburger toggle
// ============================================
const navToggle = document.querySelector(".nav-toggle");
const navLinks  = document.querySelector(".nav-links");

const setMenu = (open) => {
  navLinks.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  // Garde la navbar opaque quand le menu est ouvert
  header.classList.toggle("scrolled", open || window.scrollY > 60);
};

navToggle.addEventListener("click", () => {
  setMenu(!navLinks.classList.contains("open"));
});

// Fermer le menu quand on clique sur un lien ou qu'on appuie sur Échap
const navItems = document.querySelectorAll(".nav-links a");
navItems.forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenu(false);
});

// ============================================
// LIEN ACTIF — surligne la section en cours de lecture
// ============================================
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navItems.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
      });
    });
  },
  // Une section est "active" quand elle traverse le milieu de l'écran
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("main section[id]").forEach((s) => sectionObserver.observe(s));

// ============================================
// DISPONIBILITÉ — mots qui défilent dans la pastille du hero
// ============================================
const rotator = document.querySelector(".status-rotator");

if (rotator) {
  const words = rotator.dataset.words.split("|");
  const word = rotator.querySelector(".status-word");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 0;

  // La pastille s'ajuste à la largeur du mot affiché
  const fitWidth = () => {
    rotator.style.width = `${word.scrollWidth}px`;
  };

  const showNext = () => {
    index = (index + 1) % words.length;

    if (reduceMotion) {
      word.textContent = words[index];
      fitWidth();
      return;
    }

    // 1. le mot actuel sort par le haut
    word.classList.add("is-leaving");
    setTimeout(() => {
      // 2. le nouveau mot se place en bas, sans transition
      word.classList.remove("is-leaving");
      word.classList.add("is-entering");
      word.textContent = words[index];
      fitWidth();
      // 3. puis remonte à sa place
      word.getBoundingClientRect(); // force le navigateur à appliquer la position de départ
      word.classList.remove("is-entering");
    }, 450);
  };

  // On attend les polices pour mesurer la bonne largeur
  document.fonts.ready.then(fitWidth);
  fitWidth();
  setInterval(showNext, 2800);
}

// ============================================
// FOOTER — année automatique
// ============================================
const year = document.querySelector("#year");
if (year) {
  year.textContent = new Date().getFullYear();
}
