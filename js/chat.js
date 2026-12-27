const chat = document.getElementById("chat-messages");
const form = document.getElementById("chat-form");
const input = document.getElementById("chat-input");
const file = document.getElementById("file-input");

const SERVICIOS = { opt_shop: 6, opt_3d: 5, opt_steel: 8, opt_arch: 7 };
let log, opciones, pedido;

function di(quien, key, datos) { log.push({ quien, key, datos }); }
function texto(m) {
  if (m.key === null) return m.datos;
  let s = t(m.key);
  for (const k in m.datos || {}) s = s.replace("{" + k + "}", m.datos[k]);
  return s;
}
function pintar() {
  chat.innerHTML = "";
  log.forEach(m => {
    const el = document.createElement("div");
    el.className = m.quien + "-message";
    el.innerText = texto(m);
    chat.appendChild(el);
  });
  const caja = document.createElement("div");
  caja.className = "chat-options";
  opciones.forEach(key => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerText = t(key);
    b.onclick = () => elegir(key);
    caja.appendChild(b);
  });
  chat.appendChild(caja);
  chat.scrollTop = chat.scrollHeight;
}
function preguntar(key, lista, datos) { di("bot", key, datos); opciones = lista; }
function inicio() {
  log = []; pedido = { horas: 0, resumen: [], notas: [] };
  preguntar("bot_intro", [...Object.keys(SERVICIOS), "opt_custom"]);
}

function elegir(key) {
  di("user", key);
  if (key === "adjust") inicio();
  else if (key === "opt_custom" || key === "custom") { pedido.resumen.push("Custom project"); preguntar("custom_msg", []); }
  else if (key === "formal") preguntar("contact", []);
  else {
    pedido.resumen.push(TEXTOS.en[key]);
    if (key in SERVICIOS) { pedido.horas = SERVICIOS[key]; preguntar("ask_size", ["small", "medium", "large"]); }
    else if (opciones.includes("small")) {
      pedido.horas += { small: 0, medium: 4, large: 8 }[key];
      preguntar("ask_complex", ["simple", "medium", "complex"]);
    } else if (opciones.includes("simple")) {
      pedido.horas += { simple: 0, medium: 3, complex: 6 }[key];
      preguntar("ask_deadline", ["standard", "urgent"]);
    } else {
      const horas = pedido.horas * (key === "urgent" ? 1.2 : 1);
      const datos = { h: Math.round(horas), p: Math.round(horas * 50) };
      pedido.resumen.push(`Estimate: ${datos.h} h, $${datos.p} CAD`);
      di("bot", "estimate", datos);
      preguntar("want_quote", ["formal", "adjust", "custom"]);
    }
  }
  pintar();
}

form.addEventListener("submit", e => {
  e.preventDefault();
  const msg = input.value.trim();
  if (!msg && !file.files.length) return;
  if (msg) { di("user", null, msg); pedido.notas.push(msg); input.value = ""; }
  const todo = pedido.notas.join("\n");
  const hayContacto = /[^\s@]+@[^\s@]+\.[^\s@]+/.test(todo) ||
    (todo.match(/\+?\d[\d\s().-]*\d/g) || []).some(n => n.replace(/\D/g, "").length >= 10);
  if (!hayContacto) di("bot", "need_contact");
  else if (file.files[0] && file.files[0].size > 10 * 1024 * 1024) di("bot", "file_big");
  else {
    document.getElementById("final-message").value = pedido.resumen.join(" / ") + "\n" + todo;
    document.getElementById("next-url").value = location.origin + location.pathname + "?sent=1";
    form.submit();
    return;
  }
  pintar();
});

file.addEventListener("change", () => {
  if (file.files[0]) { di("user", null, "📎 " + file.files[0].name); pintar(); }
});

inicio();
if (new URLSearchParams(location.search).has("sent")) { di("bot", "sent"); history.replaceState(null, "", location.pathname); }
window.alCambiarIdioma = pintar;
pintar();
