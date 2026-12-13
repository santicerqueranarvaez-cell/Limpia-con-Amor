/* =========================================================
   1. DATOS Y CONFIGURACIÓN
========================================================= */


// API en la nube: la página y el backend se publican juntos.
const API_URL = ""; // Vacío = mismo dominio donde está publicada la página.
let adminToken = sessionStorage.getItem("lca_admin_token") || "";

async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const response = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "No se pudo conectar con el servidor.");
  return payload;
}

// Acceso del administrador solicitado.
// Datos iniciales del catálogo.
const initialProducts = [
  { id: 1, name: "Suavizante Floral", category: "Ropa", description: "Suavizante Full Fresh con fragancia floral.", price: null, available: true, image: "imagenes/suavizante-floral.jpg" },
  { id: 2, name: "Limpiador desinfectante cítrico", category: "Pisos", description: "Limpiador desinfectante Full Fresh para la limpieza del hogar.", price: null, available: true, image: "imagenes/limpiador-desinfectante-amarillo.jpg" },
  { id: 3, name: "Limpiador desinfectante azul", category: "Pisos", description: "Limpiador desinfectante Full Fresh de aroma fresco.", price: null, available: true, image: "imagenes/limpiador-desinfectante-azul.jpg" },
  { id: 4, name: "Jabón azul barra líquido", category: "Losa", description: "Jabón líquido Full Fresh para la limpieza.", price: null, available: true, image: "imagenes/jabon-azul-liquido.jpg" },
  { id: 5, name: "Limpiador desinfectante naranja", category: "Pisos", description: "Limpiador desinfectante Full Fresh para superficies.", price: null, available: true, image: "imagenes/limpiador-desinfectante-naranja.jpg" },
  { id: 6, name: "Suavizante Inspiración", category: "Ropa", description: "Suavizante Full Fresh de fina fragancia floral.", price: null, available: true, image: "imagenes/suavizante-inspiracion.jpg" },
  { id: 7, name: "Limpiador desinfectante lavanda", category: "Pisos", description: "Limpiador desinfectante Full Fresh aroma lavanda.", price: null, available: true, image: "imagenes/limpiador-lavanda.jpg" },
  { id: 8, name: "Jabón multiusos floral", category: "Otros", description: "Jabón multiusos Full Fresh para limpieza del hogar.", price: null, available: true, image: "imagenes/jabon-multiusos-floral.jpg" },
  { id: 9, name: "Suavizante frutos rojos", category: "Ropa", description: "Suavizante Full Fresh con fragancia de frutos rojos.", price: null, available: true, image: "imagenes/suavizante-frutos-rojos.jpg" },
  { id: 10, name: "Lavaloza líquido limón", category: "Losa", description: "Lavaloza líquido Full Fresh aroma limón.", price: null, available: true, image: "imagenes/lavaloza-liquido-limon.jpg" },
  { id: 11, name: "Limpiador desinfectante fresco", category: "Pisos", description: "Limpiador desinfectante Full Fresh para el hogar.", price: null, available: true, image: "imagenes/limpiador-desinfectante-azul-2.jpg" }
];

// Leer información guardada en este navegador.
function readData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

let products = readData("lca_products", initialProducts);
// Compatibilidad: recuperar las fotos predeterminadas en productos guardados
// anteriormente sin fotografía. Las fotos personalizadas (data:image) se conservan.
products = products.map(product => {
  const defaultProduct = initialProducts.find(item => item.id === product.id)
    || initialProducts.find(item => item.name.toLowerCase() === String(product.name || "").toLowerCase());
  return {
    ...product,
    image: product.image || defaultProduct?.image || ""
  };
});
localStorage.setItem("lca_products", JSON.stringify(products));

// Busca la fotografía predeterminada para usarla como respaldo si una ruta guardada falla.
function defaultImageFor(product) {
  const match = initialProducts.find(item => item.id === product.id)
    || initialProducts.find(item => item.name.toLowerCase() === String(product.name || "").toLowerCase());
  return match?.image || "";
}
let orders = readData("lca_orders", []);
let cart = readData("lca_cart", []);
let businessEmail = readData("lca_email", "limpiaconamor@gmail.com") || "limpiaconamor@gmail.com";
let currentCategory = "Todos";
let editingProduct = null;

// Atajos para encontrar elementos.
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

// Formato de pesos colombianos.
function money(value) {
  if (value === null || value === undefined || value === "") return "Precio por confirmar";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(value);
}

// Evitar que el texto escrito por los usuarios se interprete como HTML.
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// Guardar información.
function saveAll() {
  // El carrito es propio del navegador; catálogo, pedidos y correo se guardan en el backend.
  localStorage.setItem("lca_cart", JSON.stringify(cart));
  if (adminToken) {
    apiRequest("/admin/data", {
      method: "PUT",
      body: JSON.stringify({ products, orders, businessEmail })
    }).catch(error => showToast(error.message));
  }
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function openWindow(id) {
  $("#" + id).classList.add("show");
}

function closeWindow(id) {
  $("#" + id).classList.remove("show");
}


/* =========================================================
   2. ABRIR Y CERRAR VENTANAS
========================================================= */

$$("[data-close]").forEach(button => {
  button.addEventListener("click", () => closeWindow(button.dataset.close));
});

$$(".overlay").forEach(windowBox => {
  windowBox.addEventListener("click", event => {
    if (event.target === windowBox) closeWindow(windowBox.id);
  });
});


/* =========================================================
   3. MOSTRAR EL CATÁLOGO
========================================================= */

function renderProducts() {
  const search = $("#searchInput").value.trim().toLowerCase();

  const shownProducts = products.filter(product => {
    const matchesCategory = currentCategory === "Todos" || product.category === currentCategory;
    const matchesSearch = `${product.name} ${product.description}`.toLowerCase().includes(search);
    return matchesCategory && matchesSearch;
  });

  if (!shownProducts.length) {
    $("#productGrid").innerHTML = '<p class="empty-message">No hay productos para mostrar.</p>';
    return;
  }

  $("#productGrid").innerHTML = shownProducts.map(product => `
    <article class="product-card">
      <div class="product-photo">
        ${product.image
          ? `<img src="${product.image}" data-fallback="${defaultImageFor(product)}" alt="${safeText(product.name)}" onerror="if(this.dataset.fallback){this.onerror=null;this.src=this.dataset.fallback}else{this.style.display='none'}">`
          : (defaultImageFor(product) ? `<img src="${defaultImageFor(product)}" alt="${safeText(product.name)}">` : '<div class="product-placeholder">✿</div>')}
      </div>
      <div class="product-info">
        <span class="product-category">${safeText(product.category)}</span>
        <h3>${safeText(product.name)}</h3>
        <p>${safeText(product.description)}</p>
        <div class="product-bottom">
          <span class="product-price">${money(product.price)}</span>
          ${product.available
            ? `<button class="add-button" data-add="${product.id}">＋ Agregar</button>`
            : '<span class="unavailable-text">Agotado</span>'}
        </div>
      </div>
    </article>
  `).join("");

  // Cada búsqueda o filtro comienza mostrando el primer producto.
  $("#productGrid").scrollLeft = 0;
}

// Agregar un producto al carrito.
$("#productGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (!button) return;

  const id = Number(button.dataset.add);
  const product = products.find(item => item.id === id);
  if (!product || !product.available) return;

  const item = cart.find(row => row.productId === id);
  if (item) item.quantity += 1;
  else cart.push({ productId: id, quantity: 1 });

  saveAll();
  renderCart();
  showToast("Producto agregado al carrito.");
});

// Buscar productos.
$("#searchInput").addEventListener("input", renderProducts);

// Filtrar por categoría.
$("#filters").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;

  currentCategory = button.dataset.category;
  $$(".filter").forEach(item => item.classList.toggle("active", item === button));
  renderProducts();
});

// Carrusel principal de la portada: cambia de diapositiva cada 1,5 segundos.
const homeSlides = $$('.home-slide');
const homeDots = $$('#homeDots button');
let homeSlideIndex = 0;
let homeCarouselTimer = null;
function showHomeSlide(index) {
  homeSlideIndex = (index + homeSlides.length) % homeSlides.length;
  homeSlides.forEach((slide, i) => slide.classList.toggle('active', i === homeSlideIndex));
  homeDots.forEach((dot, i) => dot.classList.toggle('active', i === homeSlideIndex));
}
function startHomeCarousel() {
  if (homeCarouselTimer || document.hidden) return;
  homeCarouselTimer = window.setInterval(() => showHomeSlide(homeSlideIndex + 1), 1500);
}
function stopHomeCarousel() {
  window.clearInterval(homeCarouselTimer);
  homeCarouselTimer = null;
}
$('#homePrev').addEventListener('click', () => showHomeSlide(homeSlideIndex - 1));
$('#homeNext').addEventListener('click', () => showHomeSlide(homeSlideIndex + 1));
homeDots.forEach((dot, i) => dot.addEventListener('click', () => showHomeSlide(i)));
document.addEventListener('visibilitychange', () => document.hidden ? stopHomeCarousel() : startHomeCarousel());
startHomeCarousel();

/* =========================================================
   4. CARRITO DE COMPRAS
========================================================= */

function getCartProducts() {
  return cart.map(item => {
    const product = products.find(row => row.id === item.productId);
    return product ? { ...item, product } : null;
  }).filter(Boolean);
}

function renderCart() {
  const items = getCartProducts();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  $("#cartCount").textContent = count;

  if (!items.length) {
    $("#cartItems").innerHTML = '<div class="empty-cart">🛒<br><br>Tu carrito está vacío.</div>';
    $("#cartTotal").textContent = money(0);
    return;
  }

  $("#cartItems").innerHTML = items.map(item => `
    <div class="cart-item">
      <div>
        <b>${safeText(item.product.name)}</b>
        <small>${money(item.product.price)}</small>
        <button class="remove-button" data-remove="${item.productId}">Quitar</button>
      </div>
      <div class="quantity-controls">
        <button data-quantity="${item.productId}" data-change="-1">−</button>
        <b>${item.quantity}</b>
        <button data-quantity="${item.productId}" data-change="1">＋</button>
      </div>
    </div>
  `).join("");

  const allPricesKnown = items.every(item => item.product.price !== null && item.product.price !== undefined);
  const total = items.reduce((sum, item) => sum + (item.product.price || 0) * item.quantity, 0);
  $("#cartTotal").textContent = allPricesKnown ? money(total) : "Por confirmar";
}

// Cambiar cantidades o quitar artículos.
$("#cartItems").addEventListener("click", event => {
  const quantityButton = event.target.closest("[data-quantity]");
  const removeButton = event.target.closest("[data-remove]");

  if (quantityButton) {
    const id = Number(quantityButton.dataset.quantity);
    const item = cart.find(row => row.productId === id);
    item.quantity += Number(quantityButton.dataset.change);
    if (item.quantity < 1) cart = cart.filter(row => row.productId !== id);
  }

  if (removeButton) {
    const id = Number(removeButton.dataset.remove);
    cart = cart.filter(row => row.productId !== id);
  }

  saveAll();
  renderCart();
});

$("#openCart").addEventListener("click", () => {
  renderCart();
  openWindow("cartWindow");
});

// Pasar del carrito al formulario.
$("#checkoutButton").addEventListener("click", () => {
  const items = getCartProducts();
  if (!items.length) {
    showToast("Agrega productos antes de continuar.");
    return;
  }

  const unavailable = items.some(item => !item.product.available);
  if (unavailable) {
    showToast("Hay un producto agotado en el carrito.");
    return;
  }

  closeWindow("cartWindow");
  $("#orderSummary").textContent = items.map(item =>
    `${item.product.name} x ${item.quantity}`
  ).join(" · ");
  openWindow("orderWindow");
});


/* =========================================================
   5. REGISTRAR PEDIDOS Y PREPARAR CORREO EN GMAIL
========================================================= */

// Esta página no tiene servidor. Por eso abre Gmail con el mensaje ya escrito.
// El usuario debe revisar el mensaje y pulsar "Enviar" en Gmail.
function openGmailOrder(order) {
  if (!businessEmail) {
    showToast("Primero configura el correo del negocio en Administración.");
    return;
  }

  const itemLines = order.items.map(item => {
    const subtotal = item.price === null ? "Precio por confirmar" : money(item.price * item.quantity);
    return `${item.name} | Cantidad: ${item.quantity} | ${subtotal}`;
  });

  const body = [
    `Pedido número: ${order.id}`,
    `Fecha: ${new Date(order.date).toLocaleString("es-CO")}`,
    "",
    "DATOS DEL CLIENTE",
    `Nombre: ${order.customer.name}`,
    `Correo: ${order.customer.email}`,
    `Teléfono: ${order.customer.phone}`,
    `Dirección: ${order.customer.address}`,
    "",
    "PRODUCTOS",
    ...itemLines,
    "",
    `Total: ${order.total === null ? "Por confirmar" : money(order.total)}`,
    `Observaciones: ${order.customer.notes || "Ninguna"}`,
    "",
    "Mensaje generado desde la página de Limpia con Amor."
  ].join("\n");

  const gmailUrl = "https://mail.google.com/mail/?view=cm&fs=1"
    + "&to=" + encodeURIComponent(businessEmail)
    + "&cc=" + encodeURIComponent(order.customer.email)
    + "&su=" + encodeURIComponent(`Pedido ${order.id} - Limpia con Amor`)
    + "&body=" + encodeURIComponent(body);

  window.open(gmailUrl, "_blank", "noopener,noreferrer");
}

// Guardar pedido en el navegador.
$("#orderForm").addEventListener("submit", async event => {
  event.preventDefault();

  const formData = Object.fromEntries(new FormData(event.currentTarget));
  const items = getCartProducts();

  if (!items.length) {
    showToast("El carrito está vacío.");
    return;
  }

  const orderItems = items.map(item => ({
    productId: item.productId,
    name: item.product.name,
    quantity: item.quantity,
    price: item.product.price ?? null
  }));

  const totalKnown = orderItems.every(item => item.price !== null);
  const total = totalKnown
    ? orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    : null;

  const order = {
    id: Date.now(),
    date: new Date().toISOString(),
    customer: {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      notes: formData.notes.trim()
    },
    items: orderItems,
    total,
    status: "Pendiente"
  };

  try {
    const savedOrder = await apiRequest("/orders", {
      method: "POST",
      body: JSON.stringify(order)
    });
    order.id = savedOrder.id;
    order.date = savedOrder.date;
    orders.unshift(order);
  } catch (error) {
    showToast(error.message);
    return;
  }
  cart = [];
  saveAll();
  renderCart();
  $("#orderForm").reset();
  closeWindow("orderWindow");

  $("#successMessage").textContent = `El pedido número ${order.id} quedó guardado en este navegador.`;
  openWindow("successWindow");
  openGmailOrder(order);
  renderAdmin();
});


/* =========================================================
   6. INICIAR SESIÓN DEL ADMINISTRADOR
========================================================= */

$("#openLogin").addEventListener("click", () => openWindow("loginWindow"));

$("#loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const data = Object.fromEntries(new FormData(event.currentTarget));

  try {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: data.username, password: data.password })
    });
    adminToken = result.token;
    sessionStorage.setItem("lca_admin_token", adminToken);
    const cloudData = await apiRequest("/admin/data");
    products = cloudData.products;
    orders = cloudData.orders;
    businessEmail = cloudData.businessEmail || businessEmail;
    closeWindow("loginWindow");
    $("#loginError").textContent = "";
    $("#adminPage").classList.add("show");
    $("#storePage").style.display = "none";
    document.querySelector(".topbar").style.display = "none";
    document.querySelector("footer").style.display = "none";
    document.body.style.overflow = "auto";
    $("#loginForm").reset();
    renderAdmin();
  } catch (error) {
    $("#loginError").textContent = error.message || "No se pudo iniciar sesión.";
  }
});

// Salir del panel y volver a la tienda.
function closeAdmin() {
  adminToken = "";
  sessionStorage.removeItem("lca_admin_token");
  $("#adminPage").classList.remove("show");
  $("#storePage").style.display = "";
  document.querySelector(".topbar").style.display = "";
  document.querySelector("footer").style.display = "";
  document.body.style.overflow = "";
}

$("#logoutButton").addEventListener("click", closeAdmin);
$("#backToStore").addEventListener("click", closeAdmin);


/* =========================================================
   7. NAVEGACIÓN DEL PANEL ADMINISTRADOR
========================================================= */

$$(".admin-menu-button").forEach(button => {
  button.addEventListener("click", () => {
    $$(".admin-menu-button").forEach(item => item.classList.toggle("active", item === button));
    $$(".admin-panel").forEach(panel => panel.classList.remove("active"));
    $("#panel-" + button.dataset.panel).classList.add("active");
  });
});


/* =========================================================
   8. RESUMEN DE VENTAS Y PRODUCTOS MÁS VENDIDOS
========================================================= */

function getSalesData() {
  const sales = {};

  orders.filter(order => ["Pagado", "Entregado"].includes(order.status)).forEach(order => {
    order.items.forEach(item => {
      if (!sales[item.productId]) {
        sales[item.productId] = {
          id: item.productId,
          name: item.name,
          units: 0,
          total: 0
        };
      }

      sales[item.productId].units += item.quantity;
      if (item.price !== null) {
        sales[item.productId].total += item.price * item.quantity;
      }
    });
  });

  return Object.values(sales).sort((a, b) => b.units - a.units);
}

function renderSales() {
  const sales = getSalesData();
  const units = sales.reduce((sum, item) => sum + item.units, 0);
  const total = orders
    .filter(order => ["Pagado", "Entregado"].includes(order.status))
    .reduce((sum, order) => sum + (order.total || 0), 0);

  const activeProducts = products.filter(product => product.available).length;
  const unavailableProducts = products.length - activeProducts;
  const cancelledOrders = orders.filter(order => order.status === "Cancelado").length;

  $("#statProducts").textContent = activeProducts;
  $("#statOrders").textContent = orders.length;
  $("#statUnits").textContent = units;
  $("#statSales").textContent = money(total);

  $("#reportUnits").textContent = units;
  $("#reportSales").textContent = money(total);
  $("#reportUnavailable").textContent = unavailableProducts;
  $("#reportCancelled").textContent = cancelledOrders;

  const rows = sales.length
    ? sales.map(item => `
        <tr>
          <td>${safeText(item.name)}</td>
          <td><b>${item.units}</b></td>
          <td>${money(item.total)}</td>
        </tr>
      `).join("")
    : '<tr><td colspan="3">Todavía no hay ventas registradas.</td></tr>';

  $("#dashboardBestSellers").innerHTML = rows;
  $("#salesRows").innerHTML = rows;

  $("#recentOrders").innerHTML = orders.length
    ? orders.slice(0, 5).map(order => `
        <p>Pedido #${order.id} · ${safeText(order.customer.name)} · ${new Date(order.date).toLocaleDateString("es-CO")}</p>
      `).join("")
    : "Todavía no hay pedidos.";
}


/* =========================================================
   9. AGREGAR, EDITAR Y ELIMINAR PRODUCTOS
========================================================= */

function renderProductTable() {
  $("#productRows").innerHTML = products.map(product => `
    <tr>
      <td class="admin-product-name">
        ${product.image ? `<img src="${product.image}" data-fallback="${defaultImageFor(product)}" alt="" onerror="if(this.dataset.fallback){this.onerror=null;this.src=this.dataset.fallback}else{this.style.display='none'}">` : (defaultImageFor(product) ? `<img src="${defaultImageFor(product)}" alt="">` : "")}
        <span><b>${safeText(product.name)}</b><br><small>${safeText(product.description)}</small></span>
      </td>
      <td>${safeText(product.category)}</td>
      <td>${money(product.price)}</td>
      <td><span class="status ${product.available ? "" : "off"}">${product.available ? "Disponible" : "Agotado"}</span></td>
      <td>
        <button class="table-action" data-edit="${product.id}">Editar</button>
        <button class="table-action" data-toggle="${product.id}">${product.available ? "Agotar" : "Activar"}</button>
        <button class="table-action danger" data-delete="${product.id}">Eliminar</button>
      </td>
    </tr>
  `).join("");
}

function openProductForm(id = null) {
  editingProduct = id;
  const form = $("#productForm");
  form.reset();
  form.elements.id.value = "";
  form.elements.available.checked = true;
  $("#productImagePreview").innerHTML = '<span>📷</span><small>Vista previa de la fotografía</small>';
  $("#productFormTitle").textContent = id ? "Editar producto" : "Agregar producto";

  if (id !== null) {
    const product = products.find(item => item.id === id);
    if (!product) return;

    form.elements.id.value = product.id;
    form.elements.name.value = product.name;
    form.elements.category.value = product.category;
    form.elements.price.value = product.price ?? "";
    form.elements.description.value = product.description;
    form.elements.available.checked = product.available;
    if (product.image) $("#productImagePreview").innerHTML = `<img src="${product.image}" alt="Foto actual del producto"><small>Fotografía actual</small>`;
  }

  openWindow("productWindow");
}

$("#addProductButton").addEventListener("click", () => openProductForm());

// Botones de editar, eliminar y cambiar disponibilidad.
$("#productRows").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.edit) {
    openProductForm(Number(button.dataset.edit));
    return;
  }

  if (button.dataset.toggle) {
    const product = products.find(item => item.id === Number(button.dataset.toggle));
    product.available = !product.available;
    saveAll();
    renderAdmin();
    showToast("Disponibilidad actualizada.");
    return;
  }

  if (button.dataset.delete) {
    const id = Number(button.dataset.delete);
    if (!confirm("¿Seguro que deseas eliminar este producto?")) return;

    products = products.filter(item => item.id !== id);
    cart = cart.filter(item => item.productId !== id);
    saveAll();
    renderAdmin();
    renderCart();
    showToast("Producto eliminado.");
  }
});

// Mostrar una vista previa de la fotografía seleccionada.
$("#productImageInput").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Selecciona un archivo de imagen.");
    event.target.value = "";
    return;
  }
  const previewUrl = URL.createObjectURL(file);
  $("#productImagePreview").innerHTML = `<img src="${previewUrl}" alt="Vista previa del producto"><small>Fotografía seleccionada</small>`;
});

// Optimizar y convertir la fotografía para guardarla en el navegador.
function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.size) return resolve(null);
    if (!file.type.startsWith("image/")) return reject(new Error("Selecciona una imagen válida."));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("No se pudo procesar la imagen."));
      image.onload = () => {
        const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.76));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Guardar producto nuevo o los cambios de uno existente.
$("#productForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);

  try {
    const oldProduct = products.find(item => item.id === editingProduct);
    const selectedFile = data.get("image");
    if (editingProduct === null && (!selectedFile || !selectedFile.size)) {
      throw new Error("Debes agregar una fotografía para registrar el producto.");
    }
    const newImage = await readImage(selectedFile);

    const product = {
      id: editingProduct ?? Date.now(),
      name: data.get("name").trim(),
      category: data.get("category"),
      price: data.get("price") === "" ? null : Number(data.get("price")),
      description: data.get("description").trim(),
      available: form.elements.available.checked,
      image: newImage || oldProduct?.image || ""
    };

    if (product.price !== null && (!Number.isFinite(product.price) || product.price < 0)) {
      throw new Error("Escribe un precio válido.");
    }

    if (editingProduct !== null) {
      const index = products.findIndex(item => item.id === editingProduct);
      products[index] = product;
    } else {
      products.push(product);
    }

    saveAll();
    closeWindow("productWindow");
    renderAdmin();
    renderProducts();
    showToast(editingProduct !== null ? "Producto actualizado." : "Producto agregado.");
    editingProduct = null;
  } catch (error) {
    showToast(error.message);
  }
});


/* =========================================================
   10. CONSULTAR Y ACTUALIZAR PEDIDOS
========================================================= */

function renderOrders() {
  if (!orders.length) {
    $("#orderRows").innerHTML = '<tr><td colspan="6">Todavía no hay pedidos.</td></tr>';
    return;
  }

  $("#orderRows").innerHTML = orders.map(order => `
    <tr>
      <td>#${order.id}</td>
      <td>${safeText(order.customer.name)}</td>
      <td>${new Date(order.date).toLocaleDateString("es-CO")}</td>
      <td>${money(order.total)}</td>
      <td>
        <select class="status-select" data-status="${order.id}">
          ${["Pendiente", "Confirmado", "Pagado", "Entregado", "Cancelado"].map(status =>
            `<option ${order.status === status ? "selected" : ""}>${status}</option>`
          ).join("")}
        </select>
      </td>
      <td><button class="table-action" data-detail="${order.id}">Ver detalle</button></td>
    </tr>
  `).join("");
}

// Cambiar estado del pedido.
$("#orderRows").addEventListener("change", event => {
  const select = event.target.closest("[data-status]");
  if (!select) return;

  const order = orders.find(item => item.id === Number(select.dataset.status));
  if (!order) return;

  order.status = select.value;
  saveAll();
  renderAdmin();
  showToast("Estado del pedido actualizado.");
});

// Ver información completa del comprador y sus productos.
$("#orderRows").addEventListener("click", event => {
  const button = event.target.closest("[data-detail]");
  if (!button) return;

  const order = orders.find(item => item.id === Number(button.dataset.detail));
  if (!order) return;

  const details = order.items.map(item => `${item.name} x ${item.quantity}`).join("\n");
  alert(
    `PEDIDO #${order.id}\n\n` +
    `Cliente: ${order.customer.name}\n` +
    `Correo: ${order.customer.email}\n` +
    `Teléfono: ${order.customer.phone}\n` +
    `Dirección: ${order.customer.address}\n\n` +
    `PRODUCTOS:\n${details}\n\n` +
    `Total: ${money(order.total)}\n` +
    `Estado: ${order.status}\n` +
    `Observaciones: ${order.customer.notes || "Ninguna"}`
  );
});


/* =========================================================
   11. CONFIGURAR EL CORREO DEL NEGOCIO
========================================================= */

$("#settingsForm").addEventListener("submit", event => {
  event.preventDefault();

  businessEmail = $("#businessEmail").value.trim();
  saveAll();
  renderContact();
  showToast("Correo del negocio guardado.");
});

function renderContact() {
  $("#businessEmail").value = businessEmail;
  $("#storeEmailText").textContent = businessEmail || "Configurar en el panel administrador";
  $("#contactEmailLink").href = businessEmail
    ? `mailto:${encodeURIComponent(businessEmail)}`
    : "#contacto";
}


/* =========================================================
   12. ACTUALIZAR EL PANEL COMPLETO
========================================================= */

function renderAdmin() {
  renderProductTable();
  renderOrders();
  renderSales();
  renderContact();
}


/* =========================================================
   13. MENÚ PARA CELULARES Y CARGA INICIAL
========================================================= */

$("#menuButton").addEventListener("click", () => {
  $("#mainNav").classList.toggle("open");
});

$$(".main-nav a").forEach(link => {
  link.addEventListener("click", () => $("#mainNav").classList.remove("open"));
});

$("#year").textContent = new Date().getFullYear();

async function startStore() {
  try {
    const data = await apiRequest("/store");
    products = data.products;
    businessEmail = data.businessEmail || businessEmail;
    renderProducts();
    renderCart();
    renderContact();
  } catch (error) {
    // Permite que la vista siga abriendo si la API está temporalmente caída.
    renderProducts();
    renderCart();
    renderContact();
    showToast("No se pudo cargar el catálogo del servidor.");
  }
}
startStore();