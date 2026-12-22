const $ = (id) => document.getElementById(id),
  app = $("app"),
  sheet = $("sheet"),
  toast = $("toast");
const names = [
  ["Gasolina", "Parqueadero", "Comida", "Mantenimiento", "Otro gasto"],
  ["Pedido", "Propina", "Incentivo", "Otro ingreso"],
];
const key = "tiptrip.v1",
  tabs = ["Hoy", "Historial", "Resumen", "Ajustes"];
const pad = (n) => String(n).padStart(2, "0"),
  day = (d = new Date()) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateAt = (s, offset = 0) => {
  let d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() + offset);
  return day(d);
};
const pretty = (s, options = { day: "numeric", month: "short" }) =>
  new Date(s + "T12:00:00").toLocaleDateString("es-CO", options);
const money = (n) =>
  (n < 0 ? "−" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("es-CO");
const esc = (t) =>
  String(t).replace(/[&<>"']/g, (k) => `&#${k.charCodeAt(0)};`);
const nativeLog = window.QuickLog;
let snapshot = nativeLog ? nativeLog.read() : "";
if (nativeLog && snapshot === "") {
  const previous = localStorage.getItem(key) || '{"rows":[],"goal":100000,"days":{}}';
  if (nativeLog.save("", previous)) snapshot = previous;
  else snapshot = nativeLog.read();
}
if (nativeLog && !snapshot) {
  app.textContent="No se pudieron leer tus datos. Vuelve a abrir TipTrip.";
  throw Error("ledger unavailable");
}
let data = JSON.parse(snapshot || localStorage.getItem(key) || '{"rows":[],"goal":100000}'),
  today = day(),
  chosen = today,
  page = 0,
  period = 7,
  cat = "",
  digits = "",
  mode = "",
  editing = -1,
  activeDay = today,
  timer;
data.days ??= {};
const total = (rows) => rows.reduce((a, r) => a + r[2], 0);
function summary(rows) {
  const inc = total(rows.filter((r) => r[2] > 0)),
    cost = -total(rows.filter((r) => r[2] < 0)),
    net = inc - cost,
    count = rows.filter((r) => r[1] === "Pedido").length;
  return { inc, cost, net, count };
}
function syncQuick() {
  if (nativeLog) {
    const next = nativeLog.read();
    if (next && next !== snapshot) {
      const updated = JSON.parse(next);
      updated.days ??= {};
      // Quick entries are prepended. Keep an open edit pointed at its original row.
      if (sheet.open && editing >= 0) editing += updated.rows.length - data.rows.length;
      snapshot = next;
      data = updated;
      render();
    } else if (page === 3) render();
  }
  checkDay();
}
function checkDay() {
  if (!sheet.open && day() != today) {
    today = chosen = day();
    render();
  }
}
setInterval(checkDay, 30000);
function backAction() {
  if (sheet.open) {
    sheet.close();
    return true;
  }
  if (page) {
    go(0);
    return true;
  }
  return false;
}
function go(n) {
  if (n === 1) chosen = today;
  page = n;
  render();
  scrollTo(0, 0);
}
function saveData(obj) {
  try {
    const next = JSON.stringify(obj);
    if (nativeLog) {
      if (!nativeLog.save(snapshot, next)) {
        syncQuick();
        alert("No se guardó el cambio. Revisa los movimientos e intenta de nuevo.");
        return false;
      }
      snapshot = next;
    } else localStorage.setItem(key, next);
    data = obj;
    return true;
  } catch (e) {
    alert("No se pudo guardar. Revisa el espacio disponible.");
    return false;
  }
}
function commit(next, msg) {
  let old = data;
  if (!saveData(next)) return;
  sheet.close();
  checkDay();
  render();
  clearTimeout(timer);
  toast.innerHTML = esc(msg) + " <button>Deshacer</button>";
  toast.hidden = false;
  toast.querySelector("button").onclick = () => {
    if (saveData(old)) render();
  };
  timer = setTimeout(() => (toast.hidden = true), 5000);
}
function categoryIcon(category, income) {
 const paths = {
  Pedido: "M3 7 12 2 21 7V17L12 22 3 17Z M3 7 12 12 21 7 M12 12V22 M8 5 17 10",
  Propina: "M20 9C20 15 12 20 12 20S4 15 4 9A4 4 0 0 1 12 8A4 4 0 0 1 20 9Z",
  Incentivo: "M14 2 5 14H11L10 22 19 10H13Z",
  Gasolina: "M3 21H15 M5 21V4Q5 3 6 3H12Q13 3 13 4V21 M5 10H13 M13 13H15Q17 13 17 15V17A2 2 0 0 0 21 17V8L17 4 M18 5V9H21",
  Parqueadero: "M4 4H20V20H4Z M10 17V7H13A3 3 0 1 1 13 13H10",
  Comida: "M3 17H21 M5 17A7 7 0 0 1 19 17 M12 10V7 M3 20H21",
  Mantenimiento: "M18 3 14 7 17 10 21 6A6 6 0 0 1 14 13L7 20A2 2 0 0 1 4 17L11 10A6 6 0 0 1 18 3Z"
 };
 const path=paths[category] || (income?"M18 6 6 18 M6 7V18H17":"M6 18 18 6 M7 6H18V17");
 return `<i class="stamp ${income?"income":""}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></i>`;
}
function moveRow({r,i}) {
 return `<button class=item onclick="edit(${i})">${categoryIcon(r[1],r[2]>0)}<span>${r[1]}<em>${r[0]}${r[4]?" · "+esc(r[4]):""}</em></span><strong class="${r[2]>0?"plus":""}">${r[2]>0?"+":""}${money(r[2])}</strong></button>`;
}
const pair = (label, value) =>
  `<div class=item><span>${label}</span><b>${value}</b></div>`;
const actions = `<div class=line><button onclick="entry('Pedido')">+ Ingreso</button><button onclick="entry('Gasolina')">− Gasto</button></div>`;
function render() {
  toast.hidden = true;
  const d = page === 1 ? chosen : today;
  const rows = data.rows.map((r, i) => ({ r, i })).filter((o) => o.r[3] === d);
  const { inc, cost, net, count } = summary(rows.map((x) => x.r));
  const percent = (100 * net) / data.goal,
    progress = Math.max(0, Math.min(percent, 100));
  const title =
    net >= data.goal
      ? "¡Meta cumplida!"
      : net > 0
        ? `Faltan ${money(data.goal - net)}`
        : `Meta de ${money(data.goal)}`;
  const top = `<header class=mast><h2 class=brand style="margin:0"><img src="brand.svg" alt="">TipTrip</h2><span>${pretty(today, { weekday: "short", day: "numeric", month: "short" })}</span></header>`;
  let html = "";
  if (page === 0) {
    const ticks=Array.from({length:40},(_,i)=>`<i class="${(i+1)*2.5<=progress?'hit':''}"></i>`).join("");
    html = `<section class=balance><small>Neto de hoy</small><h1 class="${money(net).length>11?'long':''}">${money(net)}</h1>
    <button class="goal ${percent>=100?'won':''}" onclick="entry('Meta')"><div class=ticks aria-hidden=true>${ticks}</div><header><b>${title}</b><span>${count} ${count===1?"pedido":"pedidos"}</span></header></button></section>
    <div class=metrics><span>Ingresos <strong>${money(inc)}</strong></span><span>Gastos <strong>${money(cost)}</strong></span></div>
  ${actions}<div class=between><h2>Movimientos</h2><button class=link onclick="go(1)">Ver todos</button></div>
  ${rows.slice(0, window.innerHeight < 800 ? 2 : 3).map(moveRow).join("") || "<p class=empty>Sin movimientos hoy.</p>"}
  <button class=item onclick="shift()"><span>Jornada</span><b>${dayLabel(today)} ›</b></button>`;
  } else if (page === 1) {
    html = `<div class=between><button class=arrow aria-label="Día anterior" onclick="setDate(dateAt(chosen,-1))">‹</button>
  <input type=date aria-label="Fecha" value="${chosen}" max="${today}" onchange="setDate(this.value)">
  <button class=arrow aria-label="Día siguiente" ${chosen >= today ? "disabled" : ""} onclick="setDate(dateAt(chosen,1))">›</button></div>
  <h2>${money(net)} netos</h2><em>${money(inc)} de ingresos · ${money(cost)} en gastos</em>${actions}
  ${rows.map(moveRow).join("") || "<p>Sin movimientos este día.</p>"}
  <button class=item onclick="shift()"><span>Jornada</span><b>${dayLabel(d)} ›</b></button>`;
  } else if (page === 2) {
    const dates = Array.from({ length: period }, (_, i) =>
        dateAt(today, i - period + 1),
      ),
      list = data.rows.filter((r) => r[3] >= dates[0] && r[3] <= today);
    const s = summary(list),
      daily = dates.map((dt) => total(list.filter((r) => r[3] === dt))),
      peak = Math.max(1, ...daily.map(Math.abs));
    let minutes = 0,
      km = 0,
      tracked = 0,
      distanceNet = 0;
    dates.forEach((dt, i) => {
      let a = data.days[dt];
      if (a?.minutes) {
        minutes += a.minutes;
        tracked += daily[i];
      }
      if (a?.km) {
        km += a.km;
        distanceNet += daily[i];
      }
    });
    html = `<div class=segments>${[1, 7, 30].map((n) => `<button class="${period == n ? "selected" : ""}" onclick="period=${n};render()">${n === 1 ? "Hoy" : n + " días"}</button>`).join("")}</div>
  <h2>${money(s.net)} netos</h2><em>${pretty(dates[0])} – ${pretty(today)} · ${s.count} ${s.count === 1 ? "pedido" : "pedidos"}</em>
  ${period > 1 ? `<div class=plot>${daily.map((v, i) => `<button aria-label="${pretty(dates[i])} ${money(v)}" onclick="setDate('${dates[i]}')"><i style="height:${Math.max(3, (Math.abs(v) * 71) / peak)}px;background:${v < 0 ? "#ab523c" : v === 0 ? "#c6c6ce" : "#242520"}"></i>${period === 7 ? pretty(dates[i], { weekday: "narrow" }) : ""}</button>`).join("")}</div>` : ""}
  ${pair("Ingresos", money(s.inc))}${pair("Gastos", money(s.cost))}${pair("Días con meta cumplida", daily.filter((v) => v >= data.goal).length + " de " + period)}
  <h2>Rendimiento</h2>${pair("Neto por hora", minutes ? money((tracked * 60) / minutes) : "—")}${pair("Neto por km", km ? money(distanceNet / km) : "—")}

  <h2>Por categoría</h2>${
    names
      .flat()
      .map((k) => {
        const v = total(list.filter((r) => r[1] === k));
        return v ? pair(k, money(v)) : "";
      })
      .join("") || "<p>Sin movimientos en este período.</p>"
  }`;
  } else {
    html = `<section class=balance><small>Meta diaria</small><h1>${money(data.goal)}</h1></section>
 <button class=item onclick="entry('Meta')">Cambiar meta <b>›</b></button>
 ${nativeLog ? '<button class=item onclick="QuickLog.toggle()" role=switch aria-checked="'+nativeLog.active()+'">Notificación rápida <span class=switch></span></button>' : ''}
 <h2>Mis datos</h2><button class=item onclick="exportFile('csv')">Exportar CSV <b>↓</b></button>
 <button class=item onclick="exportFile('json')">Guardar copia <b>↓</b></button>
 <button class=item onclick="Android.restore()">Restaurar copia <b>↑</b></button>
 <p>Los datos viven en este celular. Guarda una copia antes de desinstalar o cambiar de equipo.</p>
`;
  }
  app.innerHTML = top + html;
  $("nav").innerHTML = tabs
    .map(
      (t, i) =>
        `<button class="${page === i ? "on" : ""}" onclick="go(${i})">${t}</button>`,
    )
    .join("");
}
function setDate(v) {
  if (v && v <= today) {
    chosen = v;
    page = 1;
    render();
    scrollTo(0, 0);
  }
}
function dayLabel(d) {
  const a = data.days[d];
  return a
    ? [
        a.minutes
          ? `${Math.floor(a.minutes / 60)} h ${a.minutes % 60} min`
          : "",
        a.km ? a.km + " km" : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : "Añadir";
}
function head(title) {
  toast.hidden = true;
  return `<header><h2>${title}</h2><button class=link onclick="sheet.close()">Cancelar</button></header>`;
}
function shift() {
  mode = "shift";
  activeDay = page === 1 ? chosen : today;
  const a = data.days[activeDay] || { minutes: 0, km: 0 };
  sheet.innerHTML =
    head(`Jornada · ${pretty(activeDay)}`) +
    `<form id=shiftForm><div class=between><label>Horas<input id=hours type=number inputmode=numeric min=0 max=24 placeholder="0" value="${Math.floor(a.minutes / 60) || ""}"></label>
 <label>Minutos<input id=mins type=number inputmode=numeric min=0 max=59 placeholder="0" value="${a.minutes % 60 || ""}"></label></div>
 <label>Kilómetros<input id=km inputmode=decimal placeholder="Opcional" value="${a.km || ""}"></label>
 <em>Cuenta solo el tiempo activo, sin pausas.</em><br><button class=key>Guardar jornada</button></form>`;
  $("shiftForm").onsubmit = (e) => {
    e.preventDefault();
    let minutes = 60 * Number($("hours").value) + Number($("mins").value),
      km = Number($("km").value.replace(",", "."));
    if (minutes > 1440 || !Number.isFinite(km) || km < 0 || km > 9999)
      return alert("Revisa el tiempo y los kilómetros.");
    let days = { ...data.days };
    if (minutes || km) days[activeDay] = { minutes, km };
    else delete days[activeDay];
    commit({ ...data, days }, "Jornada guardada");
  };
  sheet.showModal();
}
function edit(i) {
  entry(data.rows[i][1], i);
}
function entry(k, i = -1) {
  editing = i;
  mode = "entry";
  cat = k;
  activeDay = page === 1 ? chosen : today;
  let goal = k === "Meta",
    income = names[1].includes(cat);
  digits = i < 0 ? "" : String(Math.abs(data.rows[i][2]));
  sheet.innerHTML =
    head(
      goal
        ? "Meta diaria"
        : i < 0
          ? income
            ? "Ingreso"
            : "Gasto"
          : "Editar movimiento",
    ) +
    (goal
      ? ""
      : `<div class=chips id=cats>${names[+income].map((t) => `<button onclick="choose(this)">${t}</button>`).join("")}</div>`) +
    `<h1 id=amount aria-live=polite></h1><div id=fast class=chips></div>
 <div class=pad>${["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "⌫"].map((x) => `<button onclick="num('${x}')">${x}</button>`).join("")}</div>
 <button class=key id=save onclick="save()">Guardar</button>
 ${goal ? "" : `<details><summary>Nota opcional${i >= 0 && data.rows[i][4] ? " · 1" : ""}</summary><input id=note maxlength=80 placeholder="Ej. Pedido doble" value="${esc(i >= 0 ? data.rows[i][4] || "" : "")}"></details>`}
 ${i < 0 ? "" : '<button class=link onclick="removeEntry()">Eliminar movimiento</button>'}`;
  choose();
  num("");
  sheet.showModal();
  sheet.scrollTop = 0;
}
function choose(b) {
  if (b) { cat = b.textContent; num(""); }
  document
    .querySelectorAll("#cats button")
    .forEach((v) => v.classList.toggle("selected", v.textContent === cat));
  const defaults =
    cat === "Meta"
      ? [50000, 80000, 100000]
      : cat === "Gasolina"
        ? [10000, 15000, 20000]
        : cat === "Propina"
          ? [1000, 2000, 3000]
          : [5000, 7000, 10000];
  const recent = data.rows
    .filter((r) => r[1] === cat)
    .map((r) => Math.abs(r[2]));
  $("fast").innerHTML = [...new Set([...recent, ...defaults])]
    .slice(0, 3)
    .map((n) => `<button onclick="digits='${n}';num('')">${money(n)}</button>`)
    .join("");
}
function num(x) {
  if (x !== "⌫" && digits.length + x.length > 8) return;
  digits = (x === "⌫" ? digits.slice(0, -1) : digits + x).replace(/^0+/, "");
  $("amount").textContent = money(+digits);
  $("save").disabled = !digits;
  $("save").textContent =
    cat === "Meta"
      ? "Guardar meta"
      : editing >= 0
        ? "Guardar cambios"
        : "Guardar " + cat.toLowerCase();
}
function removeEntry() {
  if (sheet.open)
    commit(
      { ...data, rows: data.rows.filter((r, i) => i !== editing) },
      "Eliminado",
    );
}
function save() {
  if (!sheet.open || !digits || mode !== "entry") return;
  if (cat === "Meta") {
    commit({ ...data, goal: +digits }, "Meta guardada");
    return;
  }
  const rows = data.rows.slice(),
    value = (names[1].includes(cat) ? 1 : -1) * Number(digits);
  const r = [
    editing < 0 ? new Date().toTimeString().slice(0, 5) : rows[editing][0],
    cat,
    value,
    editing < 0 ? activeDay : rows[editing][3],
    $("note").value.trim(),
  ];
  let was = total(rows.filter((x) => x[3] === r[3]));
  if (editing < 0) rows.unshift(r);
  else rows[editing] = r;
  commit(
    { ...data, rows },
    was < data.goal && total(rows.filter((x) => x[3] === r[3])) >= data.goal
      ? "¡Meta cumplida!"
      : "Guardado",
  );
}
function exportFile(kind) {
  const quote = (t) =>
    '"' +
    String(t)
      .replace(/^\s*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const csv = () =>
    "\ufeffFecha;Hora;Categoría;COP;Nota\r\n" +
    data.rows
      .map(([t, c, v, d, n]) => [d, t, c, v, quote(n || "")].join(";"))
      .join("\r\n");
  Android.write(kind, kind === "json" ? JSON.stringify(data) : csv());
}
function restoreData(txt) {
  try {
    const a = JSON.parse(txt),
      validDate = (d) =>
        typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && dateAt(d) === d;
    if (
      !Number.isInteger(a.goal) ||
      a.goal < 1 ||
      a.goal > 99999999 ||
      !Array.isArray(a.rows) ||
      !a.days ||
      typeof a.days !== "object" ||
      Array.isArray(a.days)
    )
      throw Error();
    const rows = a.rows.map((row) => {
      if (!Array.isArray(row)) throw Error();
      const [t, c, v, d, n = ""] = row;
      if (
        typeof t !== "string" ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t) ||
        !validDate(d) ||
        !Number.isInteger(v) ||
        !v ||
        Math.abs(v) > 99999999 ||
        !names[+(v > 0)].includes(c) ||
        typeof n !== "string" ||
        n.length > 80
      )
        throw Error();
      return [t, c, v, d, n];
    });
    const days = {};
    for (const [d, { minutes, km }] of Object.entries(a.days)) {
      if (
        !validDate(d) ||
        !Number.isInteger(minutes) ||
        minutes < 0 ||
        minutes > 1440 ||
        !Number.isFinite(km) ||
        km < 0 ||
        km > 9999
      )
        throw Error();
      days[d] = { minutes, km };
    }
    if (
      confirm(
        `Movimientos en la copia: ${rows.length}. ¿Reemplazar tus datos y tu meta con esta copia?`,
      )
    )
      commit({ goal: a.goal, rows, days }, "Copia restaurada");
  } catch (e) {
    alert("La copia no es válida. No se cambiaron los datos.");
  }
}
document.onkeydown = (e) => {
  if (sheet.open && mode === "entry" && e.target.tagName !== "INPUT") {
    if (/^\d$/.test(e.key)) num(e.key);
    if (e.key === "Backspace") num("⌫");
    if (e.key === "Enter" && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      save();
    }
  }
};
render();
