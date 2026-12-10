/*
  VK INDUMENTARIA - CONFIGURACIÓN RÁPIDA
  1) Cambiá los datos de CONTACTO.
  2) Agregá productos en PRODUCTS.
  3) Guardá cada foto dentro de assets/productos/ y escribí su ruta en "image".
  El precio se escribe como texto: "$13.000".
*/
const CONTACT = {
  whatsapp: "5493704303985",
  address: "Barrio Evita, Manzana 5, Casa 18, Formosa, Argentina",
  instagram: "https://www.instagram.com/vk__indumentaria/",
  facebook: "",
  messenger: ""
};

// Cada producto tiene: category, name, price, sizes, description, image.
// Las categorías disponibles son: hombre, mujer, perfumes, calzado, ofertas y combos.
// Para sumar otra sección, agregá su nombre a SECTIONS y usá ese mismo id en category.
const SECTIONS = [
  { id: "hombre", title: "Ropa de hombre", subtitle: "Prendas para todos los días." },
  { id: "mujer", title: "Ropa de mujer", subtitle: "Encontrá tu próximo look." },
  { id: "perfumes", title: "Perfumes", subtitle: "Fragancias para cada ocasión." },
  { id: "calzado", title: "Zapatillas y calzado", subtitle: "Comodidad y estilo en cada paso." },
  { id: "ofertas", title: "Ofertas", subtitle: "Promociones y oportunidades especiales." },
  { id: "combos", title: "Combos", subtitle: "Combinaciones para aprovechar." }
];

let PRODUCTS = [];

const phone = CONTACT.whatsapp.replace(/\D/g, "");
const makeWhatsApp = (message) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

async function cargarProductosDesdeSupabase() {
  if (!window.supabaseClient) { renderCatalog(); return; }
  const { data, error } = await window.supabaseClient
    .from("products")
    .select("id,name,description,category,price,sizes,image_url,active")
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("No se pudieron cargar los productos:", error.message);
    renderCatalog();
    return;
  }
  PRODUCTS = (data || []).map(p => ({
    id: p.id,
    category: p.category,
    name: p.name,
    price: p.price == null ? "Consultar" : Number(p.price).toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }),
    sizes: p.sizes || "Consultar disponibilidad",
    description: p.description || "Consultanos por este producto.",
    image: p.image_url || ""
  }));
  renderCatalog();
}

function renderCatalog() {
  const container = document.getElementById("catalogSections");
  container.innerHTML = SECTIONS.map(section => {
    const items = PRODUCTS.filter(product => product.category === section.id);
    const cards = items.length ? items.map((product, index) => `
      <article class="product-card" tabindex="0" role="button"
        aria-label="Ver detalles de ${product.name}" aria-pressed="false"
        data-card="${section.id}-${index}">
        <div class="product-inner">
          <div class="product-front">
            <div class="product-image">
              <img src="${product.image}" alt="${product.name}"
                onerror="this.style.display='none';this.parentElement.style.background='linear-gradient(135deg,#302016,#100d0b)';">
              <span class="tap-hint">TOCÁ PARA VER DETALLES ↗</span>
            </div>
            <div class="product-front-info">
              <div><h3>${product.name}</h3><small>${product.sizes}</small></div>
              <span class="price">${product.price}</span>
            </div>
          </div>
          <div class="product-back">
            <p class="eyebrow">VK INDUMENTARIA</p>
            <h3>${product.name}</h3>
            <p class="description">${product.description}</p>
            <div class="product-details"><b>Disponibilidad:</b> ${product.sizes}</div>
            <div class="price">${product.price}</div>
            <a class="buy-btn" href="${makeWhatsApp(`Hola VK Indumentaria, quiero consultar por: ${product.name}. Precio publicado: ${product.price}. ¿Está disponible?`)}" target="_blank" rel="noopener">CONSULTAR POR WHATSAPP</a>
            <span class="back-hint">Tocá la tarjeta para volver</span>
          </div>
        </div>
      </article>`).join("") : `<p class="empty-note">Próximamente vamos a publicar productos en esta sección.</p>`;
    return `<section class="catalog-section" id="${section.id}">
      <div class="section-heading"><div><p class="eyebrow">NUESTRA COLECCIÓN</p><h2>${section.title}</h2></div><p>${section.subtitle}</p></div>
      <div class="product-grid">${cards}</div>
    </section>`;
  }).join("");

  document.querySelectorAll(".product-card").forEach(card => {
    const flip = (event) => {
      if (event.target.closest(".buy-btn")) return;
      card.classList.toggle("flipped");
      card.setAttribute("aria-pressed", card.classList.contains("flipped") ? "true" : "false");
    };
    card.addEventListener("click", flip);
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        if (event.target.closest("a")) return;
        event.preventDefault();
        flip(event);
      }
    });
  });
}

function setupContact() {
  document.getElementById("addressText").textContent = CONTACT.address;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.address)}`;
  document.getElementById("mapsButton").href = mapsUrl;
  document.getElementById("mapFrame").innerHTML =
    `<iframe title="Ubicación de VK Indumentaria" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(CONTACT.address)}&output=embed"></iframe>`;
  document.getElementById("floatingWhatsApp").href = makeWhatsApp("Hola VK Indumentaria, quisiera hacer una consulta.");
  const socialLinks = [];
  if (CONTACT.instagram) socialLinks.push(`<a href="${CONTACT.instagram}" target="_blank" rel="noopener">Instagram ↗</a>`);
  if (CONTACT.facebook) socialLinks.push(`<a href="${CONTACT.facebook}" target="_blank" rel="noopener">Facebook ↗</a>`);
  if (CONTACT.messenger) socialLinks.push(`<a href="${CONTACT.messenger}" target="_blank" rel="noopener">Messenger ↗</a>`);
  socialLinks.push(`<a href="${makeWhatsApp("Hola VK Indumentaria, quisiera hacer una consulta.")}" target="_blank" rel="noopener">WhatsApp ↗</a>`);
  document.getElementById("socialLinks").innerHTML = socialLinks.join("");
}

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("menuToggle").addEventListener("click", () =>
  document.getElementById("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(link => link.addEventListener("click", () =>
  document.getElementById("mainNav").classList.remove("open")));
cargarProductosDesdeSupabase();
setupContact();
