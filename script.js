/*
  VK INDUMENTARIA
  Catálogo conectado a Supabase.
*/

const CONTACT = {
  whatsapp: "5493704303985",
  address: "Barrio Evita, Manzana 5, Casa 18, Formosa, Argentina",
  instagram: "https://www.instagram.com/vk__indumentaria/",
  facebook: "",
  messenger: ""
};

const SECTIONS = [
  { id: "hombre", title: "Ropa de hombre", subtitle: "Prendas para todos los días." },
  { id: "mujer", title: "Ropa de mujer", subtitle: "Encontrá tu próximo look." },
  { id: "perfumes", title: "Perfumes", subtitle: "Fragancias para cada ocasión." },
  { id: "calzado", title: "Zapatillas y calzado", subtitle: "Comodidad y estilo en cada paso." },
  { id: "ofertas", title: "Ofertas", subtitle: "Promociones y oportunidades especiales." },
  { id: "combos", title: "Combos", subtitle: "Combinaciones para aprovechar." }
];

let PRODUCTS = [];

const phone = CONTACT.whatsapp.replace(/\\D/g, "");
const makeWhatsApp = message =>
  `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

async function cargarProductosDesdeSupabase() {
  const container = document.getElementById("catalogSections");
  if (!window.supabaseClient) {
    console.error("No se encontró la conexión con Supabase.");
    if (container) container.innerHTML = "<p class='empty-note'>No se pudo conectar con el catálogo.</p>";
    return;
  }

  const { data, error } = await window.supabaseClient
    .from("products")
    .select("id,name,description,category,price,sizes,image_url,active")
    .eq("active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("No se pudieron cargar los productos:", error.message);
    if (container) container.innerHTML = "<p class='empty-note'>No se pudieron cargar los productos.</p>";
    return;
  }

  PRODUCTS = (data || []).map(p => ({
    id: p.id,
    category: p.category,
    name: p.name,
    price: p.price == null ? "Consultar" : Number(p.price).toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 0
    }),
    sizes: p.sizes || "Consultar disponibilidad",
    description: p.description || "Consultanos por este producto.",
    image: p.image_url || ""
  }));

  renderCatalog();
}

function renderCatalog() {
  const container = document.getElementById("catalogSections");
  if (!container) return;

  container.innerHTML = SECTIONS.map(section => {
    const items = PRODUCTS.filter(product => product.category === section.id);

    const cards = items.length ? items.map((product, index) => `
      <article class="product-card" tabindex="0" role="button"
        aria-label="Ver detalles de ${escapeHTML(product.name)}" aria-pressed="false"
        data-card="${section.id}-${index}">
        <div class="product-inner">
          <div class="product-front">
            <div class="product-image">
              ${product.image ? `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" onerror="this.style.display='none';this.parentElement.style.background='linear-gradient(135deg,#302016,#100d0b)';">` : ""}
              <span class="tap-hint">TOCÁ PARA VER DETALLES ↗</span>
            </div>
            <div class="product-front-info">
              <div><h3>${escapeHTML(product.name)}</h3><small>${escapeHTML(product.sizes)}</small></div>
              <span class="price">${escapeHTML(product.price)}</span>
            </div>
          </div>
          <div class="product-back">
            <p class="eyebrow">VK INDUMENTARIA</p>
            <h3>${escapeHTML(product.name)}</h3>
            <p class="description">${escapeHTML(product.description)}</p>
            <div class="product-details"><b>Disponibilidad:</b> ${escapeHTML(product.sizes)}</div>
            <div class="price">${escapeHTML(product.price)}</div>
            <a class="buy-btn" href="${makeWhatsApp(`Hola VK Indumentaria, quiero consultar por: ${product.name}. Precio publicado: ${product.price}. ¿Está disponible?`)}" target="_blank" rel="noopener">CONSULTAR POR WHATSAPP</a>
            <span class="back-hint">Tocá la tarjeta para volver</span>
          </div>
        </div>
      </article>
    `).join("") : `<p class="empty-note">Próximamente vamos a publicar productos en esta sección.</p>`;

    return `
      <section class="catalog-section" id="${section.id}">
        <div class="section-heading">
          <div><p class="eyebrow">NUESTRA COLECCIÓN</p><h2>${section.title}</h2></div>
          <p>${section.subtitle}</p>
        </div>
        <div class="product-grid">${cards}</div>
      </section>
    `;
  }).join("");

  document.querySelectorAll(".product-card").forEach(card => {
    const girar = () => {
      const girada = card.classList.toggle("flipped");
      card.setAttribute("aria-pressed", girada ? "true" : "false");
    };

    card.addEventListener("click", event => {
      if (event.target.closest("a, button")) return;
      girar();
    });

    card.addEventListener("keydown", event => {
      if ((event.key === "Enter" || event.key === " ") && !event.target.closest("a, button")) {
        event.preventDefault();
        girar();
      }
    });
  });
}

async function cargarVideosDesdeSupabase() {
  const grid = document.getElementById("videosGrid");
  if (!grid) return;

  if (!window.supabaseClient) {
    grid.innerHTML = '<p class="videos-empty">No se pudo conectar con el catálogo.</p>';
    return;
  }

  const { data, error } = await window.supabaseClient
    .from("videos")
    .select("id,title,description,video_url")
    .eq("active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error al cargar videos:", error.message);
    grid.innerHTML = '<p class="videos-empty">No se pudieron cargar los videos.</p>';
    return;
  }

  if (!data || data.length === 0) {
    grid.innerHTML = '<p class="videos-empty">Próximamente encontrarás nuestros videos.</p>';
    return;
  }

  grid.innerHTML = data.map(video => `
    <article class="video-card" tabindex="0" role="button"
      data-video-url="${escapeHTML(video.video_url)}"
      data-video-title="${escapeHTML(video.title)}"
      data-video-description="${escapeHTML(video.description || "")}"
      aria-label="Reproducir ${escapeHTML(video.title)}">
      <div class="video-thumb">
        <video src="${escapeHTML(video.video_url)}#t=0.5" muted playsinline preload="metadata"></video>
        <span class="video-play-icon" aria-hidden="true">▶</span>
      </div>
      <div class="video-info">
        <h3>${escapeHTML(video.title)}</h3>
        <p>${escapeHTML(video.description || "")}</p>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll(".video-card").forEach(card => {
    const abrir = () => abrirVideoAmpliado(
      card.dataset.videoUrl,
      card.dataset.videoTitle,
      card.dataset.videoDescription
    );
    card.addEventListener("click", abrir);
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        abrir();
      }
    });
  });
}

function abrirVideoAmpliado(url, title, description) {
  const modal = document.getElementById("videoModal");
  const video = document.getElementById("modalVideo");
  const titleElement = document.getElementById("modalVideoTitle");
  const descriptionElement = document.getElementById("modalVideoDescription");
  if (!modal || !video) return;

  video.pause();
  video.src = url;
  video.load();
  if (titleElement) titleElement.textContent = title || "";
  if (descriptionElement) descriptionElement.textContent = description || "";

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("video-modal-open");

  const playPromise = video.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {
      // Algunos navegadores pueden requerir que la persona toque reproducir.
    });
  }
}

function cerrarVideoAmpliado() {
  const modal = document.getElementById("videoModal");
  const video = document.getElementById("modalVideo");
  if (!modal || !video) return;

  video.pause();
  video.removeAttribute("src");
  video.load();
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("video-modal-open");
}

function configurarVisorVideos() {
  const closeButton = document.getElementById("closeVideoModal");
  const modal = document.getElementById("videoModal");

  if (closeButton) closeButton.addEventListener("click", cerrarVideoAmpliado);
  if (modal) {
    modal.querySelectorAll("[data-close-video]").forEach(element => {
      element.addEventListener("click", cerrarVideoAmpliado);
    });
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") cerrarVideoAmpliado();
  });
}

function setupContact() {
  const addressText = document.getElementById("addressText");
  const mapsButton = document.getElementById("mapsButton");
  const mapFrame = document.getElementById("mapFrame");
  const floatingWhatsApp = document.getElementById("floatingWhatsApp");
  const socialContainer = document.getElementById("socialLinks");

  if (addressText) addressText.textContent = CONTACT.address;

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.address)}`;
  if (mapsButton) mapsButton.href = mapsUrl;

  if (mapFrame) {
    mapFrame.innerHTML = `<iframe title="Ubicación de VK Indumentaria" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(CONTACT.address)}&output=embed"></iframe>`;
  }

  if (floatingWhatsApp) {
    floatingWhatsApp.href = makeWhatsApp("Hola VK Indumentaria, quisiera hacer una consulta.");
  }

  const socialLinks = [];
  if (CONTACT.instagram) socialLinks.push(`<a href="${CONTACT.instagram}" target="_blank" rel="noopener">Instagram ↗</a>`);
  if (CONTACT.facebook) socialLinks.push(`<a href="${CONTACT.facebook}" target="_blank" rel="noopener">Facebook ↗</a>`);
  if (CONTACT.messenger) socialLinks.push(`<a href="${CONTACT.messenger}" target="_blank" rel="noopener">Messenger ↗</a>`);
  socialLinks.push(`<a href="${makeWhatsApp("Hola VK Indumentaria, quisiera hacer una consulta.")}" target="_blank" rel="noopener">WhatsApp ↗</a>`);

  if (socialContainer) socialContainer.innerHTML = socialLinks.join("");
}

const yearElement = document.getElementById("year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => mainNav.classList.toggle("open"));
  document.querySelectorAll("#mainNav a").forEach(link => {
    link.addEventListener("click", () => mainNav.classList.remove("open"));
  });
}

setupContact();
configurarVisorVideos();
cargarProductosDesdeSupabase();
cargarVideosDesdeSupabase();
