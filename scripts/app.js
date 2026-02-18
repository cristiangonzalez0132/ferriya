/* Ferriya — Microinteracciones (Vanilla JS) */
(() => {
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => Array.from(el.querySelectorAll(q));

  const state = {
    cartCount: Number(localStorage.getItem("fy_cartCount") || 0),
    cart: JSON.parse(localStorage.getItem("fy_cart") || "[]"),
  };

  // ---------- Helpers ----------
  const saveCart = () => {
    localStorage.setItem("fy_cart", JSON.stringify(state.cart));
    localStorage.setItem("fy_cartCount", String(state.cartCount));
  };

  const formatUYU = (n) => {
    try {
      return new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU" }).format(n);
    } catch {
      return `$ ${n}`;
    }
  };

  // ---------- Navbar shadow on scroll ----------
  const nav = $(".nav");
  const onScroll = () => {
    if (!nav) return;
    nav.style.boxShadow = window.scrollY > 8 ? "0 18px 50px rgba(0,0,0,.35)" : "none";
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Smooth anchors ----------
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // ---------- Toast ----------
  const ensureToast = () => {
    let t = $("#fy-toast");
    if (t) return t;
    t = document.createElement("div");
    t.id = "fy-toast";
    t.setAttribute("aria-live", "polite");
    t.innerHTML = `
      <div class="fy-toast__inner">
        <div class="fy-toast__icon">✓</div>
        <div class="fy-toast__txt">
          <strong id="fy-toast-title">Listo</strong>
          <div id="fy-toast-msg">Acción realizada</div>
        </div>
        <button class="fy-toast__btn" type="button" aria-label="Cerrar">✕</button>
      </div>
    `;
    document.body.appendChild(t);

    $(".fy-toast__btn", t).addEventListener("click", () => t.classList.remove("is-on"));
    return t;
  };

  const toast = (title, msg) => {
    const t = ensureToast();
    $("#fy-toast-title", t).textContent = title;
    $("#fy-toast-msg", t).textContent = msg;
    t.classList.add("is-on");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("is-on"), 2600);
  };

  // ---------- Cart badge ----------
  const ensureCartBadge = () => {
    let badge = $("#fy-cart-badge");
    if (badge) return badge;

    // Busca un link al carrito en el nav
    const cartLink =
      $$('a[href$="carrito.html"]').find((a) => a.textContent.toLowerCase().includes("carrito")) ||
      $$('a[href*="carrito"]').find(Boolean);

    if (!cartLink) return null;

    cartLink.style.position = "relative";
    badge = document.createElement("span");
    badge.id = "fy-cart-badge";
    badge.className = "fy-cart-badge";
    cartLink.appendChild(badge);
    return badge;
  };

  const updateCartUI = () => {
    const badge = ensureCartBadge();
    if (!badge) return;
    badge.textContent = state.cartCount > 99 ? "99+" : String(state.cartCount);
    badge.style.display = state.cartCount > 0 ? "grid" : "none";
  };

  updateCartUI();

  // ---------- Command Palette (Ctrl/Cmd + K) ----------
  const ensurePalette = () => {
    let wrap = $("#fy-palette");
    if (wrap) return wrap;

    wrap = document.createElement("div");
    wrap.id = "fy-palette";
    wrap.className = "fy-palette";
    wrap.innerHTML = `
      <div class="fy-palette__backdrop" data-close="1"></div>
      <div class="fy-palette__panel" role="dialog" aria-modal="true" aria-label="Buscar en Ferriya">
        <div class="fy-palette__top">
          <input id="fy-pal-inp" placeholder="Buscar: cemento, pintura, herramientas…" autocomplete="off" />
          <span class="kbd">Esc</span>
        </div>
        <div class="fy-palette__list" id="fy-pal-list"></div>
        <div class="fy-palette__foot">
          <span class="kbd">↑</span><span class="kbd">↓</span> navegar
          <span class="kbd">Enter</span> abrir
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    const inp = $("#fy-pal-inp");
    const list = $("#fy-pal-list");

    const baseItems = [
      { label: "Explorar barracas", hint: "tiendas", href: "./tiendas.html" },
      { label: "Ir al carrito", hint: "pedido", href: "./carrito.html" },
      { label: "Panel barraca", hint: "admin", href: "./panel-barraca.html" },
      { label: "Producto demo", hint: "cemento", href: "./producto.html" },
    ];

    let items = [...baseItems];
    let idx = 0;

    const render = () => {
      list.innerHTML = items
        .map(
          (it, i) => `
        <button class="fy-pal-item ${i === idx ? "is-active" : ""}" type="button" data-href="${it.href}">
          <span>${it.label}</span>
          <em>${it.hint}</em>
        </button>
      `
        )
        .join("");
      $$(".fy-pal-item", list).forEach((b, i) => {
        b.addEventListener("mouseenter", () => {
          idx = i;
          render();
        });
        b.addEventListener("click", () => {
          window.location.href = b.dataset.href;
        });
      });
    };

    const filter = (q) => {
      const s = q.trim().toLowerCase();
      items =
        s.length === 0
          ? [...baseItems]
          : baseItems.filter((x) => (x.label + " " + x.hint).toLowerCase().includes(s));
      idx = 0;
      render();
    };

    inp.addEventListener("input", (e) => filter(e.target.value));
    inp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        idx = Math.min(items.length - 1, idx + 1);
        render();
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        idx = Math.max(0, idx - 1);
        render();
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const chosen = items[idx];
        if (chosen) window.location.href = chosen.href;
      }
      if (e.key === "Escape") closePalette();
    });

    wrap.addEventListener("click", (e) => {
      if (e.target?.dataset?.close) closePalette();
    });

    render();
    return wrap;
  };

  const openPalette = () => {
    const p = ensurePalette();
    p.classList.add("is-on");
    const inp = $("#fy-pal-inp");
    inp.value = "";
    inp.focus();
    // reset list
    inp.dispatchEvent(new Event("input"));
  };

  const closePalette = () => {
    const p = $("#fy-palette");
    if (p) p.classList.remove("is-on");
  };

  window.addEventListener("keydown", (e) => {
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
    const mod = isMac ? e.metaKey : e.ctrlKey;
    if (mod && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openPalette();
    }
    if (e.key === "Escape") closePalette();
  });

  // ---------- Quantity + Add to cart ----------
  const qtyRoot = $(".qty");
  const qtyVal = qtyRoot ? qtyRoot.querySelector("span") : null;
  let qty = qtyVal ? Number(qtyVal.textContent) || 1 : 1;

  const setQty = (n) => {
    qty = Math.max(1, Math.min(99, n));
    if (qtyVal) qtyVal.textContent = String(qty);
  };

  if (qtyRoot) {
    const [minus, plus] = $$("button", qtyRoot);
    minus?.addEventListener("click", () => setQty(qty - 1));
    plus?.addEventListener("click", () => setQty(qty + 1));
  }

  // Botones "Agregar al carrito" (si existen)
  const addBtns = $$('a[href$="carrito.html"], button[data-add-to-cart]')
    .filter((el) => (el.textContent || "").toLowerCase().includes("agregar"));

  addBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      // demo: evita navegar instantáneo para ver la animación + toast
      if (btn.tagName.toLowerCase() === "a") e.preventDefault();

      // producto demo
      const product = {
        id: "cemento-25kg",
        name: "Cemento Portland 25kg",
        price: 290,
        qty: qty,
      };

      state.cart.push(product);
      state.cartCount += qty;
      saveCart();
      updateCartUI();

      // micro feedback
      btn.classList.add("fy-pop");
      setTimeout(() => btn.classList.remove("fy-pop"), 220);

      toast("Agregado al carrito", `${product.qty} × ${product.name}`);

      // luego navega al carrito (si era link)
      if (btn.tagName.toLowerCase() === "a") {
        setTimeout(() => (window.location.href = btn.getAttribute("href")), 420);
      }
    });
  });

  // ---------- Fake loading skeleton (tiendas/productos) ----------
  const list = $(".list");
  const grid = $(".grid");
  const makeSkeleton = (count = 6) => {
    const wrap = document.createElement("div");
    wrap.className = "fy-skel";
    wrap.innerHTML = Array.from({ length: count })
      .map(
        () => `
      <div class="fy-skel__card">
        <div class="fy-skel__line w60"></div>
        <div class="fy-skel__line w90"></div>
        <div class="fy-skel__line w80"></div>
        <div class="fy-skel__chips">
          <span class="fy-skel__chip"></span>
          <span class="fy-skel__chip"></span>
          <span class="fy-skel__chip"></span>
        </div>
      </div>
    `
      )
      .join("");
    return wrap;
  };

  // Si estás en tiendas.html: simula carga
  if (list) {
    const sk = makeSkeleton(3);
    list.style.display = "none";
    list.parentElement?.insertBefore(sk, list);

    setTimeout(() => {
      sk.remove();
      list.style.display = "grid";
      toast("Listo", "Tiendas cargadas");
    }, 600);
  }

  // Si estás en index con categorías: micro carga
  if (grid && grid.classList.contains("grid--4")) {
    // si querés, podés comentar esto si no te gusta el efecto
    const sk = makeSkeleton(4);
    const parent = grid.parentElement;
    grid.style.display = "none";
    parent?.appendChild(sk);
    setTimeout(() => {
      sk.remove();
      grid.style.display = "grid";
    }, 450);
  }

  // ---------- Hydrate cart totals if on carrito.html ----------
  const cartBox = $(".cart .box");
  if (cartBox && state.cart.length) {
    // solo demo: no reescribe todo, pero muestra que hay data
    toast("Carrito", `Tenés ${state.cartCount} ítems guardados`);
  }
})();
