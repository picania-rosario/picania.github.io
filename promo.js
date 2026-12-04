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
    activa: false,
    imagen: "promos/almuerzo-ejecutivo.jpg",
    alt: "Almuerzos de jueves y viernes en Picaña",
    dias: [4, 5],
    desde: "00:00",
    hasta: "15:30",
    fin: "2026-12-04T17:00:00-03:00",
  },
  {
    // Carrusel: varias imágenes que pasan solas
    activa: true,
    imagenes: ["promos/abrimos-domingo-6.jpg", "promos/abrimos-lunes-7.jpg"],
    alt: "Picaña abre domingo 6 y lunes 7 por la noche",
    dias: [0, 1, 2, 3, 4, 5, 6],
    desde: "00:00",
    hasta: "23:59",
    fin: "2026-12-07T00:00:00-03:00",
  },
  {
    activa: true,
    imagen: "promos/abrimos-lunes-7.jpg",
    alt: "Picaña abre el lunes 7 por la noche",
    dias: [1],
    desde: "00:00",
    hasta: "23:59",
    fin: "2026-12-08T00:00:00-03:00",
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
  const imagenes = promo.imagenes || [promo.imagen];
  const esCarrusel = imagenes.length > 1;
  overlay.innerHTML = `
    <div class="promo-box">
      <button class="promo-close" aria-label="Cerrar">&times;</button>
      <div class="promo-viewport">
        <div class="promo-track">
          ${imagenes.map((src) => `<img src="${src}" alt="${promo.alt}" draggable="false" />`).join("")}
        </div>
      </div>
      ${esCarrusel ? `<div class="promo-dots">${imagenes.map((_, i) => `<button aria-label="Ver imagen ${i + 1}"${i === 0 ? ' class="activo"' : ""}></button>`).join("")}</div>` : ""}
    </div>`;

  const cerrar = () => {
    overlay.classList.remove("visible");
    setTimeout(() => overlay.remove(), 250);
    document.removeEventListener("keydown", onKey);
    clearInterval(auto);
  };
  const onKey = (e) => { if (e.key === "Escape") cerrar(); };

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || e.target.closest(".promo-close")) cerrar();
  });
  document.addEventListener("keydown", onKey);

  const box = overlay.querySelector(".promo-box");
  const track = overlay.querySelector(".promo-track");
  const dots = overlay.querySelectorAll(".promo-dots button");
  let actual = 0, auto = null;

  const irA = (i) => {
    actual = (i + imagenes.length) % imagenes.length;
    track.style.transition = "transform 0.45s ease";
    track.style.transform = `translateX(${-actual * 100}%)`;
    dots.forEach((d, j) => d.classList.toggle("activo", j === actual));
  };
  const reiniciarAuto = () => {
    clearInterval(auto);
    if (esCarrusel) auto = setInterval(() => irA(actual + 1), 4000);
  };

  if (esCarrusel) {
    dots.forEach((d, i) => d.addEventListener("click", (e) => { e.stopPropagation(); irA(i); reiniciarAuto(); }));
    reiniciarAuto();

    // Deslizar con el dedo para pasar de imagen
    let sx = null, sy = 0, mx = 0, horiz = null;
    track.addEventListener("touchstart", (e) => {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; mx = 0; horiz = null;
      track.style.transition = "none";
      clearInterval(auto);
    }, { passive: true });
    track.addEventListener("touchmove", (e) => {
      if (sx === null) return;
      const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (horiz === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) horiz = Math.abs(dx) > Math.abs(dy);
      if (!horiz) return;
      e.preventDefault();
      mx = dx;
      track.style.transform = `translateX(calc(${-actual * 100}% + ${mx}px))`;
    }, { passive: false });
    track.addEventListener("touchend", () => {
      if (sx === null) return;
      sx = null;
      if (horiz && Math.abs(mx) > 50) irA(actual + (mx < 0 ? 1 : -1));
      else irA(actual);
      reiniciarAuto();
    });
  }

  // Arrastrar hacia el costado para cerrar (celular, solo con una imagen)
  if (!esCarrusel) {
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
  }

  const img = overlay.querySelector("img");
  img.addEventListener("load", () => requestAnimationFrame(() => overlay.classList.add("visible")));
  document.body.appendChild(overlay);
})();
