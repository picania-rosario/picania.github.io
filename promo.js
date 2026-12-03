/* ==========================================================
   VENTANA PROMO
   Para agregar/cambiar una promo, editá la lista PROMOS.
   - dias: 0=Dom 1=Lun 2=Mar 3=Mié 4=Jue 5=Vie 6=Sáb
   - desde / hasta: hora de Argentina (HH:MM)
   - activa: false para apagarla sin borrarla
   - fin: fecha y hora en que se saca para siempre (opcional)
   ========================================================== */
const PROMOS = [
  {
    activa: true,
    imagen: "promos/almuerzo-ejecutivo.jpg",
    alt: "Almuerzos de jueves y viernes en Picaña",
    dias: [4, 5],
    desde: "00:00",
    hasta: "15:30",
    fin: "2026-12-04T17:00:00-03:00",
  },
];

(function () {
  // Hora actual en Argentina, sin importar la zona del celular
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const get = (t) => partes.find((p) => p.type === t).value;
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const ahora = (parseInt(get("hour"), 10) % 24) * 60 + parseInt(get("minute"), 10);
  const aMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };

  // Para probar en cualquier momento: agregar ?promo al link
  const forzar = new URLSearchParams(location.search).has("promo");

  const vencida = (p) => p.fin && Date.now() >= new Date(p.fin).getTime();

  const promo = PROMOS.find((p) =>
    p.activa && !vencida(p) && (forzar || (p.dias.includes(dia) && ahora >= aMin(p.desde) && ahora <= aMin(p.hasta)))
  );
  if (!promo) return;

  const overlay = document.createElement("div");
  overlay.className = "promo-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.innerHTML = `
    <div class="promo-box">
      <button class="promo-close" aria-label="Cerrar">&times;</button>
      <img src="${promo.imagen}" alt="${promo.alt}" draggable="false" />
    </div>`;

  const cerrar = () => {
    overlay.classList.remove("visible");
    setTimeout(() => overlay.remove(), 250);
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => { if (e.key === "Escape") cerrar(); };

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || e.target.closest(".promo-close")) cerrar();
  });
  document.addEventListener("keydown", onKey);

  // Arrastrar hacia el costado para cerrar (celular)
  const box = overlay.querySelector(".promo-box");
  let x0 = null, y0 = 0, dx = 0, t0 = 0, horizontal = null;
  box.addEventListener("touchstart", (e) => {
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    dx = 0; t0 = Date.now(); horizontal = null;
    box.style.transition = "none";
  }, { passive: true });
  box.addEventListener("touchmove", (e) => {
    if (x0 === null) return;
    const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (horizontal === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) horizontal = Math.abs(mx) > Math.abs(my);
    if (!horizontal) return;
    e.preventDefault();
    dx = mx;
    box.style.transform = `translateX(${dx}px) rotate(${dx / 25}deg)`;
    overlay.style.opacity = Math.max(0.2, 1 - Math.abs(dx) / 400);
  }, { passive: false });
  box.addEventListener("touchend", () => {
    if (x0 === null) return;
    x0 = null;
    box.style.transition = "transform 0.25s ease";
    const rapido = Math.abs(dx) / (Date.now() - t0) > 0.5;
    if (horizontal && (Math.abs(dx) > 90 || (rapido && Math.abs(dx) > 30))) {
      box.style.transform = `translateX(${Math.sign(dx) * window.innerWidth}px) rotate(${Math.sign(dx) * 20}deg)`;
      overlay.style.transition = "opacity 0.25s ease";
      overlay.style.opacity = 0;
      setTimeout(cerrar, 200);
    } else {
      box.style.transform = "";
      overlay.style.opacity = "";
    }
  });

  const img = overlay.querySelector("img");
  img.addEventListener("load", () => requestAnimationFrame(() => overlay.classList.add("visible")));
  document.body.appendChild(overlay);
})();
