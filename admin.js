const db = window.supabaseClient;
const $ = id => document.getElementById(id);

const loginPanel = $("loginPanel");
const adminPanel = $("adminPanel");

function mensaje(id, texto, error = false) {
  const el = $(id);
  el.textContent = texto;
  el.style.color = error ? "#b3261e" : "#237447";
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function convertirPrecio(valor) {
  let s = String(valor ?? "").trim().replace(/\s|\$/g, "");
  if (!s) return NaN;
  const tienePunto = s.includes(".");
  const tieneComa = s.includes(",");

  if (tienePunto && tieneComa) {
    const ultimo = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
    const dec = s.length - ultimo - 1;
    s = dec === 1 || dec === 2
      ? s.slice(0, ultimo).replace(/[.,]/g, "") + "." + s.slice(ultimo + 1)
      : s.replace(/[.,]/g, "");
  } else if (tienePunto || tieneComa) {
    const sep = tienePunto ? "." : ",";
    const partes = s.split(sep);
    if (partes.length > 2) s = partes.join("");
    else s = partes[1].length === 3 ? partes.join("") : partes.join(".");
  }

  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

async function verificarSesion() {
  if (!db) {
    mensaje("loginMsg", "No se encontró la conexión con Supabase. Revisá supabase-config.js.", true);
    return;
  }

  const { data: { session } } = await db.auth.getSession();

  if (!session) {
    loginPanel.classList.remove("hidden");
    adminPanel.classList.add("hidden");
    return;
  }

  const { data, error } = await db.from("admin_users")
    .select("user_id")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (error || !data) {
    await db.auth.signOut();
    loginPanel.classList.remove("hidden");
    adminPanel.classList.add("hidden");
    mensaje("loginMsg", "Este usuario no tiene permisos de administrador.", true);
    return;
  }

  loginPanel.classList.add("hidden");
  adminPanel.classList.remove("hidden");
  cargarLista();
  cargarVideos();
}

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  mensaje("loginMsg", "Ingresando...");

  const { error } = await db.auth.signInWithPassword({
    email: $("email").value,
    password: $("password").value
  });

  if (error) {
    mensaje("loginMsg", "No se pudo ingresar: " + error.message, true);
    return;
  }

  await verificarSesion();
});

$("logoutBtn").addEventListener("click", async () => {
  await db.auth.signOut();
  await verificarSesion();
});

function limpiar() {
  $("productForm").reset();
  $("productId").value = "";
  $("saveBtn").textContent = "GUARDAR PRODUCTO";
  mensaje("formMsg", "");
}

$("cancelBtn").addEventListener("click", limpiar);

$("productForm").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("saveBtn");
  btn.disabled = true;
  mensaje("formMsg", "Guardando producto...");

  try {
    const id = $("productId").value;
    let imageUrl = null;
    const file = $("image").files[0];

    if (file) {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `productos/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await db.storage.from("product-images")
        .upload(path, file, { upsert: false, contentType: file.type });
      if (upErr) throw upErr;
      imageUrl = db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
    }

    const precio = convertirPrecio($("price").value);
    if (!Number.isFinite(precio)) throw new Error("Precio inválido. Escribí por ejemplo 10000 o 10.000.");

    const producto = {
      name: $("name").value.trim(),
      category: $("category").value,
      price: precio,
      sizes: $("sizes").value.trim(),
      description: $("description").value.trim(),
      active: true
    };

    if (imageUrl) producto.image_url = imageUrl;

    const result = id
      ? await db.from("products").update(producto).eq("id", id)
      : await db.from("products").insert(producto);

    if (result.error) throw result.error;

    mensaje("formMsg", "¡Producto guardado correctamente!");
    limpiar();
    cargarLista();
  } catch (err) {
    mensaje("formMsg", "Error: " + err.message, true);
  } finally {
    btn.disabled = false;
  }
});

async function cargarLista() {
  const box = $("productList");
  box.innerHTML = "Cargando productos...";

  const { data, error } = await db.from("products")
    .select("id,name,category,price,sizes,image_url,active")
    .order("created_at", { ascending: false });

  if (error) {
    box.textContent = "Error al cargar: " + error.message;
    return;
  }

  if (!data.length) {
    box.innerHTML = "Todavía no cargaste productos. Usá el formulario de arriba.";
    return;
  }

  box.innerHTML = data.map(p => `
    <article class="product">
      <img src="${esc(p.image_url || "")}" alt="">
      <div class="product-info">
        <b>${esc(p.name)}</b>
        <small>${esc(p.category)} · $${Number(p.price || 0).toLocaleString("es-AR")} · ${p.active ? "Publicado" : "Oculto"}</small>
      </div>
      <button type="button" data-edit="${p.id}">EDITAR</button>
      <button type="button" class="delete" data-delete="${p.id}">ELIMINAR</button>
    </article>
  `).join("");

  box.querySelectorAll("[data-edit]").forEach(b => {
    b.addEventListener("click", () => editar(data.find(p => String(p.id) === b.dataset.edit)));
  });
  box.querySelectorAll("[data-delete]").forEach(b => {
    b.addEventListener("click", () => eliminar(b.dataset.delete));
  });
}

function editar(p) {
  $("productId").value = p.id;
  $("name").value = p.name;
  $("category").value = p.category;
  $("price").value = String(p.price).replace(/\.0+$/, "");
  $("sizes").value = p.sizes || "";
  $("description").value = p.description || "";
  $("image").value = "";
  $("saveBtn").textContent = "ACTUALIZAR PRODUCTO";
  window.scrollTo({ top: 0, behavior: "smooth" });
  mensaje("formMsg", "Editando: " + p.name);
}

async function eliminar(id) {
  if (!confirm("¿Seguro que querés eliminar este producto?")) return;
  const { error } = await db.from("products").delete().eq("id", id);
  if (error) {
    alert("No se pudo eliminar: " + error.message);
    return;
  }
  cargarLista();
}

// SUBIR VIDEO
$("videoForm").addEventListener("submit", async e => {
  e.preventDefault();

  const btn = $("uploadVideoBtn");
  const file = $("videoFile").files[0];

  if (!file) {
    mensaje("videoMsg", "Seleccioná un video.", true);
    return;
  }

  const tipos = ["video/mp4", "video/webm", "video/quicktime"];
  if (!tipos.includes(file.type)) {
    mensaje("videoMsg", "Formato no permitido. Usá MP4, WEBM o MOV.", true);
    return;
  }

  if (file.size > 50 * 1024 * 1024) {
    mensaje("videoMsg", "El video supera el límite de 50 MB.", true);
    return;
  }

  btn.disabled = true;
  mensaje("videoMsg", "Subiendo video. Esperá a que termine...");

  let path = "";

  try {
    const ext = file.name.split(".").pop().toLowerCase();
    path = `videos/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await db.storage.from("product-videos")
      .upload(path, file, { upsert: false, contentType: file.type });

    if (uploadError) throw uploadError;

    const videoUrl = db.storage.from("product-videos").getPublicUrl(path).data.publicUrl;

    const { error: insertError } = await db.from("videos").insert({
      title: $("videoTitle").value.trim(),
      description: $("videoDescription").value.trim(),
      video_url: videoUrl,
      active: true
    });

    if (insertError) {
      await db.storage.from("product-videos").remove([path]);
      throw insertError;
    }

    $("videoForm").reset();
    mensaje("videoMsg", "¡Video publicado correctamente!");
    cargarVideos();
  } catch (err) {
    mensaje("videoMsg", "Error al subir el video: " + err.message, true);
  } finally {
    btn.disabled = false;
  }
});

async function cargarVideos() {
  const box = $("videoList");
  box.innerHTML = "Cargando videos...";

  const { data, error } = await db.from("videos")
    .select("id,title,description,video_url,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    box.textContent = "Error al cargar videos: " + error.message;
    return;
  }

  if (!data.length) {
    box.innerHTML = "Todavía no publicaste videos.";
    return;
  }

  box.innerHTML = data.map(v => `
    <article class="product video-admin">
      <video src="${esc(v.video_url)}" controls preload="metadata"></video>
      <div class="product-info">
        <b>${esc(v.title)}</b>
        <small>${esc(v.description || "Sin descripción")}</small>
      </div>
      <button type="button" class="delete" data-video-delete="${v.id}">ELIMINAR</button>
    </article>
  `).join("");

  box.querySelectorAll("[data-video-delete]").forEach(btn => {
    btn.addEventListener("click", () => eliminarVideo(btn.dataset.videoDelete));
  });
}

async function eliminarVideo(id) {
  if (!confirm("¿Seguro que querés eliminar este video?")) return;

  const { data, error } = await db.from("videos")
    .select("id,video_url")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    alert("No se encontró el video.");
    return;
  }

  const marker = "/storage/v1/object/public/product-videos/";
  const position = data.video_url.indexOf(marker);

  if (position !== -1) {
    const path = decodeURIComponent(data.video_url.substring(position + marker.length));
    const { error: storageError } = await db.storage.from("product-videos").remove([path]);
    if (storageError) {
      alert("No se pudo borrar el archivo: " + storageError.message);
      return;
    }
  }

  const { error: deleteError } = await db.from("videos").delete().eq("id", id);
  if (deleteError) {
    alert("No se pudo eliminar el registro: " + deleteError.message);
    return;
  }

  mensaje("videoMsg", "Video eliminado correctamente.");
  cargarVideos();
}

verificarSesion();
