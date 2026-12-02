// ============================================
// DONNÉES — ton tableau de projets
// ============================================
const projects = [
  {
    title: "HelStudio",
    description: "Le site vitrine de ma micro-entreprise : services, réalisations, tarifs et demande de devis.",
    status: "En cours",
    tags: ["Site vitrine", "HelStudio", "TypeScript", "Tailwind CSS"],
    image: "assets/img/helstudio.png",
    demo: "https://helstudiotest.vercel.app/"
  },
  {
    title: "Casa Peinture",
    description: "Site vitrine pour une entreprise de peinture, enduisage et plâtrerie entre Genève et Lausanne.",
    status: "Livré",
    tags: ["Site vitrine", "Client", "TypeScript", "Tailwind CSS"],
    image: "assets/img/casapeinture.png",
    fit: "contain", // logo sur fond blanc : on l'affiche en entier
    demo: "https://casapeinture.ch"
  },
  {
    title: "Maquette cabinet",
    description: "Exemple de site vitrine pour un cabinet de comptabilité et d'accompagnement administratif.",
    status: "Maquette",
    tags: ["Site vitrine", "Maquette", "TypeScript", "Tailwind CSS"],
    image: "assets/img/fudicity.png",
    demo: "https://portfolio-fudicity.vercel.app/"
  },
  {
    title: "Le Panama",
    description: "Site d'un snack à Carouge (Genève) : carte, horaires et commande en ligne à retirer au restaurant.",
    status: "Livré",
    tags: ["Commande en ligne", "Client", "TypeScript", "Tailwind CSS"],
    image: "assets/img/lepanama.png",
    demo: "https://lepanama-carouge.ch"
  },
  {
    title: "The Storm",
    description: "Première game jam hors cursus scolaire, réalisée en une semaine avec GDevelop.",
    tags: ["GDevelop"],
    image: "assets/img/TitleCard.png",
    github: "https://didiopsyyy.itch.io/the-storm",
    demo: "https://didiopsyyy.itch.io/the-storm"
  },
  {
    title: "Tetris Web",
    description: "Jeu Tetris développé en JavaScript avec l'API Canvas.",
    tags: ["HTML", "CSS", "JavaScript", "Canvas"],
    image: "assets/img/tetris_web.png",
    github: "https://github.com/Didiopsy/tetris_web",
    demo: "https://tetris-web-rosy.vercel.app/"
  },
  {
    title: "Portfolio",
    description: "Ce portfolio ! Conçu et développé en HTML/CSS/JS vanilla, déployé sur Vercel.",
    tags: ["HTML", "CSS", "JavaScript"],
    image: "assets/img/portfolio.png",
    github: "https://github.com/Didiopsy/portfolio",
    demo: "#"
  }
];

// Icônes SVG réutilisées dans les liens
const ICON_CODE  = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 7-5 5 5 5M16 7l5 5-5 5"/></svg>`;
const ICON_ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>`;

// ============================================
// GÉNÉRATION — crée une card HTML par projet
// ============================================
const generateCards = () => {
  const grid = document.querySelector("#projects-grid");
  if (!grid) return;

  const cards = projects.map((project, i) => {
    const hasDemo = project.demo && project.demo !== "#";
    // Le lien "Code" n'est affiché que s'il pointe ailleurs que la démo
    const hasCode = project.github && project.github !== project.demo;

    return `
      <article class="card reveal" style="--delay: ${(i % 3) * 0.1}s">
        <div class="card-media${project.fit === "contain" ? " is-contain" : ""}">
          ${project.status ? `<span class="card-status">${project.status}</span>` : ""}
          <img
            src="${project.image}"
            alt="Capture d'écran du projet ${project.title}"
            loading="lazy"
          />
        </div>
        <div class="card-body">
          <h3>${project.title}</h3>
          <p>${project.description}</p>
          <div class="tags">
            ${project.tags.map((tag) => `<span>${tag}</span>`).join("")}
          </div>
          <div class="card-links">
            ${hasCode ? `<a href="${project.github}" target="_blank" rel="noopener">${ICON_CODE} Code</a>` : ""}
            ${hasDemo ? `<a href="${project.demo}" target="_blank" rel="noopener" class="btn-demo">Voir le projet ${ICON_ARROW}</a>` : ""}
          </div>
        </div>
      </article>
    `;
  });

  // Une seule insertion dans le DOM (plus efficace que innerHTML += en boucle)
  grid.insertAdjacentHTML("beforeend", cards.join(""));
};
generateCards();
