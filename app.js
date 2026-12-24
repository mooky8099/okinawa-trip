const $ = s => document.querySelector(s);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } };
const ICON = { play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', left: '<path d="M4 9a9 9 0 1 1 0 7M4 4v5h5"/>', right: '<path d="M20 9a9 9 0 1 0 0 7M20 4v5h-5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>' };
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const enc = s => encodeURIComponent(s).replace(/[()]/g, c => "%" + c.charCodeAt(0).toString(16));
const src = (k, w) => { const [d, f] = PHOTOS[k]; return `https://upload.wikimedia.org/wikipedia/commons/thumb/${d}/${enc(f)}/${w}px-${enc(f)}?c=2` }; // c: 예전에 잘못 저장된 사진을 피한다
const img = (k, sizes, eager) => `<img src="${src(k, 500)}" srcset="${src(k, 500)} 500w, ${src(k, 1280)} 1280w" sizes="${sizes}" alt="${PHOTOS[k][5]}" crossorigin="anonymous" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const credit = k => `<a class="cr" href="#credits">사진 ${PHOTOS[k][2]}</a>`;
/* 날짜와 고른 일정에 맞는 [제목, 짧은 이름, 대표 사진] */
const HEAD = { "0": ["", "온나손", "manza"], "0alt": ["늦은 도착, 온나손으로", "온나손", "resort"], "1": ["", "푸른 동굴", "reef"], "1rain": ["바닷속 창문과 류큐무라", "부세나", "window"], "2": ["", "츄라우미", "whale"], "2rain": ["츄라우미와 파인애플", "츄라우미", "whale"],
  "3": ["", "나하", "american"], "3rain": ["쇼핑몰과 나하의 시장", "나하", "mall"], "3shuri": ["슈리성과 나하의 밤", "슈리성", "shuri"], "4": ["", "슈리성", "shuri"], "4alt": ["아침에 귀국", "귀국", "plane"] };
const headOf = (d, w) => { const h = HEAD[d === 3 && wxOf[4] === "alt" ? "3shuri" : d + (w === "sun" ? "" : w)] || HEAD[d]; return [h[0] || DAYS[d].t, h[1], h[2]] };
/* 큰 사진을 못 받으면 작은 사진으로, 그것도 안 되면 잠시 뒤 한 번 더 */
document.addEventListener("error", e => { const i = e.target; if (i.tagName !== "IMG" || i.dataset.t === "2") return; const s = i.getAttribute("src"); if (!i.dataset.t) { i.dataset.t = "1"; i.removeAttribute("srcset"); i.src = s + "&s" } else { i.dataset.t = "2"; setTimeout(() => i.src = s.replace("&s", ""), 4000) } }, true);

let day = 0, wx = "sun", model = null, mday = 0, midx = 0;

/* 한국과 일본은 시각이 같다 */
const clock = () => new Date(Date.now() + 9 * 36e5), hm = () => clock().toISOString().slice(11, 16);
let left, trip;
const wxOf = store.get("okinawa-wx") || {};
/* 오후 도착, 이른 귀국을 고르면 밀린 일정이 다른 날에 들어간다 */
function stopsOf(d, w) {
  let l = DAYS[d][w] || DAYS[d].sun; const put = (a, cut) => l.filter(s => !cut.includes(s[1])).concat(a).sort((x, y) => x[0] < y[0] ? -1 : 1);
  const get = (d, t) => DAYS[d].sun.find(s => s[1] === t);
  if (d === 1 && w === "sun" && wxOf[0] === "alt") l = put([get(0, "만자모 노을"), ["19:45", "저녁", "노을을 보고 갑니다. 늦은 시간이니 예약해 두세요."]], ["리조트 해변", "저녁"]);
  if (d === 3 && wxOf[4] === "alt") { const s = get(4, "슈리성"); l = put([["14:45", "나하 호텔 체크인", "짐만 맡기고 바로 나섭니다."], ["15:45", ...s.slice(1)], ["17:45", "국제거리", "걸어서 다닙니다. 선물은 여기서 한 번에 삽니다.", "国際通り 那覇"], ["18:30", "마키시 공설시장", "1층에서 고른 생선을 2층 식당에서 요리해 줍니다. 가게마다 일찍 닫으니 먼저 물어봅니다.", "第一牧志公設市場"]], ["나하 호텔 체크인", "국제거리", "마키시 공설시장", "헤이와도리와 마키시 공설시장"]) }
  return l;
}
function today() {
  const n = clock(); left = Math.round((Date.UTC(2027, 4, 26) - Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate())) / 864e5); trip = left <= 0 && left >= -4;
  $("#dday").textContent = left > 0 ? `출발까지 ${left}일` : trip ? `여행 ${1 - left}일째` : "다녀왔습니다"; $("#today").hidden = !trip; if (!trip) return;
  const d = -left, w = wxOf[d] || "sun", l = stopsOf(d, w), x = l.find(s => s[0] > hm()), c = l.filter(s => s[0] <= hm()).pop(), m = x && ((+x[0].slice(0, 2) - +hm().slice(0, 2)) * 60 + +x[0].slice(3) - +hm().slice(3));
  $("#today").innerHTML = `<p>${c ? `지금 ${c[1]}` : "아직 출발 전"}</p>` + (x ? `<b>${x[0]} ${x[1]}</b><p>${m < 60 ? m + "분" : Math.floor(m / 60) + "시간 " + (m % 60 ? m % 60 + "분" : "")} 뒤</p>` : "<b>오늘 일정이 끝났습니다</b>") + `<a href="#plan/${d}/${w}">오늘 일정 보기</a>`;
}
today(); if (trip) day = mday = -left;

$("#hero").insertAdjacentHTML("afterbegin", img("hero", "100vw", 1) + credit("hero"));
document.querySelectorAll("[data-ph]").forEach(e => e.insertAdjacentHTML("afterbegin", img(e.dataset.ph, "100vw") + credit(e.dataset.ph)));
$("#mtabs").innerHTML = DAYS.map((d, i) => `<button data-m="${i}"><small>${d.d.slice(-1)}요일</small><b>${d.d.slice(2, 4)}</b><i></i></button>`).join("");
$("#daytabs").innerHTML = DAYS.map((d, i) => `<button data-day="${i}"><small>${d.d.slice(-1)}</small><b>${d.d.slice(2, 4)}</b></button>`).join("");
function places() {
  const seen = new Set(), PL = DAYS.flatMap((d, i) => stopsOf(i, wxOf[i] || "sun").filter(s => (SPOT[s[1]] || [])[1]).map(s => [i, s, SPOT[s[1]][1]])).filter(x => !["soba", "taco", "champuru", "plane"].includes(x[2]) && !seen.has(x[2]) && seen.add(x[2]));
  $("#places").innerHTML = PL.map(([i, s, k]) => `<button class="place" data-go="${i}"><div>${img(k, "250px")}</div><b>${PHOTOS[k][5]}</b><small>${DAYS[i].d} ${s[0]}</small></button>`).join("");
}
const mine = store.get("okinawa-booking") || {};
$("#booking").innerHTML = Object.entries(BOOKING).map(([k, v], i) => `<label class="bk"><span>${k}</span><input data-b="${i}" placeholder="미정" autocomplete="off" maxlength="80"></label>`).join("");
document.querySelectorAll("[data-b]").forEach(e => { const k = Object.keys(BOOKING)[e.dataset.b]; e.value = mine[k] ?? BOOKING[k]; e.oninput = () => { mine[k] = e.value; store.set("okinawa-booking", mine) } });
$("#credits").innerHTML = "<thead><tr><th>사진</th><th>찍은 사람</th><th>라이선스</th></tr></thead><tbody>" + Object.values(PHOTOS).map(p => `<tr><td><a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:${enc(p[1])}">${p[5]}</a></td><td>${p[2]}</td><td><a target="_blank" rel="noopener" href="https://creativecommons.org/${p[4].startsWith("zero") ? "publicdomain" : "licenses"}/${p[4]}/">${p[3]}</a></td></tr>`).join("") + "</tbody>";

/* 항공편: 막대가 길수록 그날 섬에 오래 있다 */
const hr = t => +t.slice(0, 2) + t.slice(3) / 60, bar = (a, b) => `<div class="fbar"><i style="left:${(a - 8) / 14 * 100}%;width:${(b - a) / 14 * 100}%"></i></div>`;
const leg = (t, rows) => `<div><h3>${t}</h3>${rows}<p class="axis"><span>8시</span><span>15시</span><span>22시</span></p></div>`;
$("#flights").innerHTML = leg("5월 26일, 인천 → 나하", FLIGHTS.map(f => `<div class="fl"><p><b>${f[0]}</b><span>${f[1]} → ${f[2]}</span></p>${bar(hr(f[2]), 22)}</div>`).join("")) + leg("5월 30일, 나하 → 인천", FLIGHTS.map(f => `<div class="fl"><p><b>${f[0]}</b><span>${f[3]} → ${f[4]}</span></p>${bar(8, hr(f[3]))}</div>`).join(""));

/* 먹은 도장 */
const ate = store.get("okinawa-ate") || {};
const foods = () => { $("#foods").innerHTML = FOODS.map((f, i) => `<button class="food" data-f="${i}" aria-pressed="${!!ate[f[0]]}"><div class="p">${img(f[0], "180px")}</div><span><b>${f[1]}</b> <small lang="ja">${f[3]}</small><small class="ds">${f[2]}</small></span></button>`).join(""); count() };
const count = () => $("#ate").textContent = `${FOODS.filter(f => ate[f[0]]).length} / ${FOODS.length} 먹음`;
foods();

function plan() {
  const d = DAYS[day], [title, , b] = headOf(day, wx);
  $("#dayban").querySelectorAll("img,.cr").forEach(e => e.remove()); $("#dayban").insertAdjacentHTML("afterbegin", img(b, "100vw") + credit(b));
  $("#daytitle").textContent = title; $("#dayintro").textContent = (d.intro || {})[wx] || (day === 3 && wxOf[4] === "alt" ? "이른 귀국에 맞춰 슈리성을 이날 오후에 넣었습니다. 점심 뒤 2시 전에 나서야 합니다." : d.i);
  if (!d[wx]) wx = "sun"; $("#alt").hidden = !d.alt; $("#alt").textContent = d.altName || "";
  const list = stopsOf(day, wx), live = trip && day === -left, t = hm(), cur = live ? list.filter(s => s[0] <= t).length - 1 : -2;
  $("#stops").innerHTML = list.map((s, i) => { const eat = EAT[day + "-" + s[1]]; const p = (SPOT[s[1]] || [])[1]; return `<li class="stop${i === cur ? " cur" : ""}"${i === cur ? ' aria-current="time"' : ""}><time>${s[0]}</time><div>${i === cur ? "<em>지금</em>" : live && i === cur + 1 ? "<em>다음</em>" : ""}<h3>${s[1]}</h3><p>${s[2]}</p>${s[3] ? `<div class="links"><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s[3])}">지도 열기</a>${s[4] ? `<a target="_blank" rel="noopener" href="${s[4]}">공식 안내</a>` : ""}</div>` : ""}${eat ? `<ul class="eat">${eat.map(e => `<li><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e[1])}">${e[0]}</a> ${e[2]}</li>`).join("")}</ul>` : ""}${p ? `<figure>${img(p, "(min-width:860px) 560px, 90vw")}${credit(p)}</figure>` : ""}</div></li>` }).join("");
  document.querySelectorAll("[data-day]").forEach(b => b.setAttribute("aria-pressed", b.dataset.day == day));
  $("#sun").setAttribute("aria-pressed", wx == "sun"); $("#rain").setAttribute("aria-pressed", wx == "rain"); $("#alt").setAttribute("aria-pressed", wx == "alt");
}
document.addEventListener("click", e => {
  const q = s => e.target.closest(s), g = q("[data-go]"), b = q("[data-day]"), p = q("[data-p]"), f = q("[data-f]"), m = q("[data-m]"), r = q("[data-r]");
  const jp = q("[data-j]"); if (jp) [...document.querySelectorAll("#v-prep h2")].find(x => x.textContent === jp.dataset.j).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  if (r) { stopCard(+r.dataset.r); model && model.seek(+r.dataset.r) }
  if (g) location.hash = "plan/" + g.dataset.go;
  if (b) location.hash = `plan/${b.dataset.day}/${wxOf[b.dataset.day] || "sun"}`;
  if (p) { const x = PHRASES[p.dataset.p]; $("#dk").textContent = x[0]; $("#dj").textContent = x[1]; $("#dlg").showModal() }
  if (f) { const k = FOODS[f.dataset.f][0]; ate[k] = !ate[k]; store.set("okinawa-ate", ate); f.setAttribute("aria-pressed", ate[k]); count() }
  if (m) { mday = +m.dataset.m; ride() }
});
for (const w of ["sun", "rain", "alt"]) $("#" + w).onclick = () => { wxOf[day] = w; store.set("okinawa-wx", wxOf); history.replaceState(null, "", `#plan/${day}/${w}`); wx = w; plan(); today(); ride() }; $("#dc").onclick = () => $("#dlg").close();

/* 준비 목록 */
const next3 = () => { const a = CHECKS.filter(c => !done[c[1]]).slice(0, 3); $("#nextup").hidden = !a.length || left < 0; $("#next3").innerHTML = a.map(c => `<li><b>${c[0]}</b><a href="#prep">${c[1]}</a></li>`).join("") };
const done = store.get("okinawa-checks") || {};
const prog = () => { next3(); $("#pbar").style.width = CHECKS.filter(c => done[c[1]]).length / CHECKS.length * 100 + "%"; $("#prog").textContent = `${CHECKS.length}개 중 ${CHECKS.filter(c => done[c[1]]).length}개 완료. 체크 표시는 이 휴대폰에만 저장됩니다.` };
$("#checks").innerHTML = CHECKS.map((c, i) => `<label class="chk ${done[c[1]] ? "done" : ""}"><input type="checkbox" data-c="${i}" ${done[c[1]] ? "checked" : ""}><span><span class="sub">${c[0]}</span><h3>${c[1]}</h3>${c[2]}${c[3] ? ` <a target="_blank" rel="noopener" href="${c[3]}">공식 안내</a>` : ""}</span></label>`).join("");
$("#checks").addEventListener("change", e => { done[CHECKS[e.target.dataset.c][1]] = e.target.checked; store.set("okinawa-checks", done); e.target.closest(".chk").classList.toggle("done", e.target.checked); prog() });
$("#phrases").innerHTML = PHRASES.map((p, i) => `<button class="jp" data-p="${i}"><span class="sub">${p[0]}</span><span class="j" lang="ja">${p[1]}</span></button>`).join("");

/* 가방, 숙소, 예산, 입장료 */
const pack = store.get("okinawa-pack") || {}, won = y => Math.round(y * 8.2 / 1000) * 1000;
$("#pack").innerHTML = Object.entries(PACK).map(([g, a]) => `<fieldset><legend>${g}</legend>${a.map(x => `<label><input type="checkbox" value="${x}" ${pack[x] ? "checked" : ""}>${x}</label>`).join("")}</fieldset>`).join("");
$("#pack").addEventListener("change", e => { pack[e.target.value] = e.target.checked; store.set("okinawa-pack", pack) });
$("#hotels").innerHTML = HOTELS.map(h => `<article><h3>${h[0]}</h3><p>${h[2]}</p><p class="sub">${h[3]}</p><p><b>${h[4]}</b> <span class="sub">검색에 나온 1박 최저가. 5월 네 명 요금은 더 비쌉니다.</span></p><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h[1])}">지도와 요금 보기</a></article>`).join("");
{ const lo = COSTS.reduce((a, c) => a + c[1], 0), hi = COSTS.reduce((a, c) => a + c[2], 0), mx = Math.max(...COSTS.map(c => c[2]));
  $("#costs").innerHTML = `<p class="total">네 명 합계 약 <b>${lo}만~${hi}만 원</b></p>` + COSTS.map(c => `<div class="cost"><p><b>${c[0]}</b><span>${c[1]}만~${c[2]}만 원</span></p><div class="fbar"><i style="left:0;width:${c[2] / mx * 100}%;opacity:.35"></i><i style="left:0;width:${c[1] / mx * 100}%"></i></div><small>${c[3]}</small></div>`).join("") + `<p class="sub" style="margin-top:10px">2026년에 나온 여행 경비 글과 요금을 모은 어림값입니다. 쇼핑과 여행자 보험은 뺐습니다.</p>` }
$("#tickets").innerHTML = "<thead><tr><th>곳</th><th>어른</th><th>초·중학생</th><th>네 명</th></tr></thead><tbody>" + TICKETS.map(t => { const s = t[1] * 2 + t[2] * 2; return `<tr><td class="w">${t[0]}</td><td>${t[1].toLocaleString()}엔</td><td>${t[2].toLocaleString()}엔</td><td>${s.toLocaleString()}엔<br><small>${won(s).toLocaleString()}원</small></td></tr>` }).join("") + "</tbody>";
$("#save").onclick = async () => {
  const s = $("#saved"); if (!("caches" in window)) { s.textContent = "이 브라우저는 저장을 지원하지 않습니다."; return }
  $("#save").disabled = true; const c = await caches.open("photos2"), all = Object.keys(PHOTOS); let ok = 0, bad = 0;
  for (const k of all) { try { const u = src(k, 500); const old = await c.match(u); if (!old || old.type === "opaque") { const r = await fetch(u, { mode: "cors" }); if (!r.ok) throw 0; await c.put(u, r) } ok++ } catch (e) { bad++ } s.textContent = `${ok} / ${all.length}장 저장` }
  s.textContent = bad ? `${bad}장을 저장하지 못했습니다. 와이파이를 확인하고 다시 누르세요.` : `저장했습니다. 사진 ${ok}장과 일정을 인터넷 없이 볼 수 있습니다.`; $("#save").disabled = false;
};

/* 섬 모형 */
const NAME = { airport: "나하공항", rent: "렌터카", resort: "온나손", manza: "만자모", mall: "이온몰", maeda: "마에다곶", yachi: "야치문노사토", busena: "부세나", nago: "나고", mura: "류큐무라", churaumi: "츄라우미", bise: "비세", motobu: "모토부", kouri: "고우리대교", pine: "파인애플 파크", chatan: "차탄", naha: "나하", shuri: "슈리성" };
const rides = i => { const a = stopsOf(i, wxOf[i] || "sun").filter(s => SPOT[s[1]]).map(s => ({ k: SPOT[s[1]][0], name: NAME[SPOT[s[1]][0]], time: s[0], s })); const st = [null, "resort", null, null, "naha"][i]; if (st && a[0].k !== st) a.unshift({ k: st, name: NAME[st], time: "출발", s: ["아침", NAME[st] + "에서 출발", "", ""] }); return a };
let cur = [];
function ride() { cur = rides(mday); $("#more").href = "#plan/" + mday; document.querySelectorAll("[data-m]").forEach(b => b.setAttribute("aria-pressed", b.dataset.m == mday)); const w = wxOf[mday] || "sun"; places(); document.querySelectorAll("#mtabs i").forEach((e, i) => e.textContent = headOf(i, wxOf[i] || "sun")[1]); $("#rtitle").innerHTML = headOf(mday, w)[0] + (w === "sun" ? "" : ` <small>${w === "rain" ? "비 오는 날" : DAYS[mday].altName} 일정</small>`); $("#rows").innerHTML = cur.map((c, i) => `<li><button data-r="${i}"><time>${c.time}</time><span>${c.s[1]}</span></button></li>`).join(""); stopCard(0); model && (model.setDay(cur, ["in", "", "", "", "out"][mday]), btn()) }
const btn = () => { const p = model.playing; $("#mplay").innerHTML = icon(p ? "pause" : "play"); $("#mplay").setAttribute("aria-label", p ? "멈추기" : "달리기") };
function stopCard(i) { midx = i; document.querySelectorAll("#rows button").forEach((b, n) => b.classList.toggle("now", n === i)); const k = (SPOT[cur[i].s[1]] || [])[1] || headOf(mday, wxOf[mday] || "sun")[2], r = $("#rphoto"); if (r.dataset.k !== k) { r.dataset.k = k; r.innerHTML = img(k, "400px") + credit(k) } }
$("#mleft").innerHTML = icon("left"); $("#mright").innerHTML = icon("right"); $("#min").innerHTML = icon("plus"); $("#mout").innerHTML = icon("minus"); $("#mplay").innerHTML = icon("pause");
ride();
new IntersectionObserver(async (e, o) => {
  if (!e.some(x => x.isIntersecting)) return; o.disconnect();
  try { const { mount } = await import("./island.js?v=2b40936a"); model = mount($("#sea"), $("#pins"), { onStop: stopCard, onDone: btn }); ride();
    $("#mplay").onclick = () => { model.playing ? model.pause() : model.play(); btn() }; $("#mleft").onclick = () => model.turn(-.35); $("#mright").onclick = () => model.turn(.35); $("#min").onclick = () => model.zoom(.8); $("#mout").onclick = () => model.zoom(1.25);
  } catch (err) { console.warn(err); $(".ride").classList.add("nogl"); $(".inote").textContent = "이 기기에서는 입체 모형을 볼 수 없어 시간표만 보여 드립니다." }
}, { rootMargin: "500px" }).observe($(".stage"));

function route() {
  const [h, n, w] = location.hash.slice(1).split("/"), v = ["home", "plan", "move", "prep", "say", "credits"].includes(h) ? h : "home";
  if ($("#dlg").open) $("#dlg").close();
  if (v === "plan") { if (DAYS[n]) day = +n; wx = ["sun", "rain", "alt"].includes(w) ? w : wxOf[day] || "sun"; plan() }
  document.querySelectorAll(".view").forEach(x => x.classList.toggle("on", x.id == "v-" + v));
  document.querySelectorAll("nav a").forEach(a => { const on = a.hash == "#" + v; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current") }); scrollTo(0, 0);
}
addEventListener("hashchange", route); plan(); prog(); route();
setInterval(() => { const d = left; today(); if (d !== left && trip) day = mday = -left; if (trip && $("#v-plan").classList.contains("on")) plan() }, 6e4);
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
