const projectDeck = document.querySelector(".studio-deck");
const projectCards = [...projectDeck.querySelectorAll("[data-project-card]")];
const projectSwitch = projectDeck.querySelector(".studio-switch");
const projectSwitchName = projectSwitch.querySelector(".studio-switch-name");
let frontCard = projectCards[0];

function showProject(card) {
  frontCard = card;
  const backCard = projectCards.find((project) => project !== card);
  const backProjectName = backCard.querySelector("h2").textContent.trim();
  card.inert = false;
  backCard.inert = true;
  projectDeck.dataset.front = card.dataset.projectCard;
  projectSwitchName.textContent = backProjectName;
  projectSwitch.setAttribute(
    "aria-label",
    `Mettre ${backProjectName} au premier plan`,
  );
}

showProject(frontCard);
projectDeck.dataset.stacked = "";
projectSwitch.hidden = false;
projectSwitch.addEventListener("click", () => {
  showProject(projectCards.find((project) => project !== frontCard));
});

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const beeIllustration = document.querySelector(".coop-bees");
const { width: beeSceneWidth, height: beeSceneHeight } =
  beeIllustration.viewBox.baseVal;
const bees = [...beeIllustration.querySelectorAll("use")].map(
  (element, index) => {
    const { e: x, f: y } = element.transform.baseVal.getItem(0).matrix;
    const angle = index * 2.4 + 0.7;
    return {
      element,
      x,
      y,
      vx: Math.cos(angle) * 22,
      vy: Math.sin(angle) * 22,
    };
  },
);
let beeFrame = 0;
let lastBeeFrame = 0;
let beePointer;
let beesPaused = false;
let beesVisible = !("IntersectionObserver" in window);

function moveBees(time) {
  const elapsed = lastBeeFrame
    ? Math.min((time - lastBeeFrame) / 1000, 0.05)
    : 0;
  lastBeeFrame = time;
  for (const bee of bees) {
    if (beePointer) {
      const dx = bee.x + 18 - beePointer.x;
      const dy = bee.y + 12 - beePointer.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 1 && distance < 95) {
        const push = (1 - distance / 95) * 620 * elapsed;
        bee.vx += (dx / distance) * push;
        bee.vy += (dy / distance) * push;
      }
    }
    const speed = Math.hypot(bee.vx, bee.vy);
    if (speed > 22) {
      const slowed = Math.min(105, Math.max(22, speed * Math.exp(-elapsed)));
      bee.vx *= slowed / speed;
      bee.vy *= slowed / speed;
    }
    bee.x += bee.vx * elapsed;
    bee.y += bee.vy * elapsed;
    if (bee.x < 18 || bee.x > beeSceneWidth - 57) {
      bee.x = Math.min(beeSceneWidth - 57, Math.max(18, bee.x));
      bee.vx *= -1;
    }
    if (bee.y < 20 || bee.y > beeSceneHeight - 40) {
      bee.y = Math.min(beeSceneHeight - 40, Math.max(20, bee.y));
      bee.vy *= -1;
    }
    bee.element.setAttribute(
      "transform",
      `translate(${bee.x} ${bee.y}) rotate(${bee.vx < 0 ? -12 : 12})`,
    );
  }
  beeFrame = requestAnimationFrame(moveBees);
}

function syncBeeMotion() {
  cancelAnimationFrame(beeFrame);
  lastBeeFrame = 0;
  beePointer = undefined;
  if (
    beesVisible &&
    !beesPaused &&
    !document.hidden &&
    !motionPreference.matches
  ) {
    beeFrame = requestAnimationFrame(moveBees);
  }
}

const beePanel = beeIllustration.closest(".coop-art");
const beeControl = beePanel.querySelector(".coop-motion");
const beeControlLabel = beeControl.querySelector("span");

function updateBeeControl() {
  beeControl.hidden = motionPreference.matches;
  syncBeeMotion();
}

beeControl.addEventListener("click", () => {
  beesPaused = !beesPaused;
  beeControl.toggleAttribute("data-paused", beesPaused);
  beeControlLabel.textContent = beesPaused ? "Reprendre" : "Pause";
  beeControl.setAttribute(
    "aria-label",
    beesPaused ? "Reprendre le vol des abeilles" : "Pause des abeilles",
  );
  syncBeeMotion();
});
beePanel.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || beesPaused || motionPreference.matches)
    return;
  const matrix = beeIllustration.getScreenCTM();
  if (matrix) {
    beePointer = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
  }
});
beePanel.addEventListener("pointerleave", () => {
  beePointer = undefined;
});
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    beesVisible = entry.isIntersecting;
    syncBeeMotion();
  }).observe(beePanel);
}
motionPreference.addEventListener("change", updateBeeControl);
document.addEventListener("visibilitychange", syncBeeMotion);
updateBeeControl();

const sections = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !motionPreference.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove("pending");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0 },
  );
  sections.forEach((section) => {
    section.classList.add("pending");
    observer.observe(section);
  });
  // Keyboard focus and a change of motion preference must never leave content hidden.
  document.addEventListener("focusin", (event) => {
    event.target.closest(".reveal")?.classList.remove("pending");
  });
  motionPreference.addEventListener("change", () => {
    if (motionPreference.matches) {
      sections.forEach((section) => section.classList.remove("pending"));
      observer.disconnect();
    }
  });
}
