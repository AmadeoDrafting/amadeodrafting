const chat = document.getElementById("chat-messages");
const form = document.getElementById("chat-form");
const input = document.getElementById("chat-input");
const file = document.getElementById("file-input");

const SERVICIOS = { opt_shop: 6, opt_3d: 5, opt_steel: 8, opt_arch: 7 };
let log, opciones, pedido, paso, archivos;

// Preguntas abiertas sobre el proyecto: paso 1, 2 y 3; paso 4 pide el contacto
function preguntas() { paso = 1; preguntar("q1", []); }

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
  // el boton de reinicio aparece en cuanto el cliente ha empezado
  const botones = log.length > 1 ? [...opciones, "restart"] : opciones;
  botones.forEach(key => {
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
  log = []; paso = 0; archivos = []; pedido = { horas: 0, resumen: [], notas: [] };
  preguntar("bot_intro", [...Object.keys(SERVICIOS), "opt_custom"]);
}

function elegir(key) {
  if (key === "restart") { inicio(); pintar(); return; }
  di("user", key);
  if (key === "adjust") inicio();
  else if (key === "opt_custom" || key === "custom") { pedido.resumen.push("Custom project"); preguntas(); }
  else if (key === "formal") preguntas();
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

function responder(accion) {
  di("bot", "typing");
  pintar();
  const actual = log;
  setTimeout(() => {
    if (actual !== log) return;
    log.splice(log.findIndex(m => m.key === "typing"), 1);
    accion();
    pintar();
  }, 700);
}

function hayContacto(s) {
  return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) ||
    (s.match(/\+?\d[\d\s().-]*\d/g) || []).some(n => n.replace(/\D/g, "").length >= 10);
}

function enviar() {
  // un campo por archivo para que todos lleguen al correo
  archivos.forEach((f, i) => {
    const campo = document.createElement("input");
    campo.type = "file";
    campo.name = "attachment" + (i + 1);
    campo.hidden = true;
    const dt = new DataTransfer();
    dt.items.add(f);
    campo.files = dt.files;
    form.appendChild(campo);
  });
  file.value = "";
  document.getElementById("final-message").value = pedido.resumen.join(" / ") + "\n\n" + pedido.notas.join("\n\n");
  document.getElementById("next-url").value = location.origin + location.pathname + "?sent=1";
  form.submit();
}

form.addEventListener("submit", e => {
  e.preventDefault();
  const msg = input.value.trim();
  if (!msg) { if (paso === 4 && hayContacto(pedido.notas.join("\n"))) enviar(); return; }
  input.value = "";
  di("user", null, msg);
  pedido.notas.push((paso >= 1 && paso <= 3 ? TEXTOS.en["q" + paso] + "\n" : "") + msg);
  if (paso >= 1 && paso <= 3) {
    const n = paso++;
    responder(() => { di("bot", "ack" + n); preguntar(n < 3 ? "q" + (n + 1) : "ask_contact", []); });
  } else if (hayContacto(msg)) { pintar(); enviar(); }
  else if (paso === 4) responder(() => di("bot", "need_contact"));
  else responder(() => di("bot", "pick"));
});

file.addEventListener("change", () => {
  const nuevos = [...archivos, ...file.files];
  file.value = "";
  if (nuevos.length > 5 || nuevos.reduce((s, f) => s + f.size, 0) > 10 * 1024 * 1024) di("bot", "file_big");
  else {
    nuevos.slice(archivos.length).forEach(f => di("user", null, "📎 " + f.name));
    archivos = nuevos;
    di("bot", "file_added");
  }
  pintar();
});

inicio();
if (new URLSearchParams(location.search).has("sent")) { log = []; opciones = []; di("bot", "sent"); di("bot", "again"); history.replaceState(null, "", location.pathname); }
window.alCambiarIdioma = pintar;
pintar();
