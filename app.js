const $ = s => document.querySelector(s);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } };
const ICON = { play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', left: '<path d="M4 9a9 9 0 1 1 0 7M4 4v5h5"/>', right: '<path d="M20 9a9 9 0 1 0 0 7M20 4v5h-5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>' };
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const enc = s => encodeURIComponent(s).replace(/[()]/g, c => "%" + c.charCodeAt(0).toString(16));
const src = (k, w) => { const [d, f] = PHOTOS[k]; return `https://upload.wikimedia.org/wikipedia/commons/thumb/${d}/${enc(f)}/${w}px-${enc(f)}` };
const img = (k, sizes, eager) => `<img src="${src(k, 500)}" srcset="${src(k, 500)} 500w, ${src(k, 1280)} 1280w" sizes="${sizes}" alt="${PHOTOS[k][5]}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const credit = k => `<a class="cr" href="#credits">사진 ${PHOTOS[k][2]}</a>`;
let day = 0, wx = "sun", model = null, mday = 0, midx = 0;

/* 한국과 일본은 시각이 같다 */
const now = new Date(Date.now() + 9 * 36e5), left = Math.round((Date.UTC(2027, 4, 26) - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / 864e5);
const trip = left <= 0 && left >= -4;
$("#dday").textContent = left > 0 ? `출발까지 ${left}일` : trip ? `여행 ${1 - left}일째` : "다녀왔습니다";
if (trip) { day = mday = -left; const hm = now.toISOString().slice(11, 16), n = DAYS[day].sun.find(s => s[0] >= hm); $("#today").hidden = false; $("#today").innerHTML = n ? `다음은 <b>${n[0]} ${n[1]}</b>. <a href="#plan">오늘 일정 보기</a>` : "오늘 일정이 끝났습니다. 푹 쉬세요." }

$("#hero").insertAdjacentHTML("afterbegin", img("hero", "100vw", 1) + credit("hero"));
document.querySelectorAll("[data-ph]").forEach(e => e.insertAdjacentHTML("afterbegin", img(e.dataset.ph, "100vw") + credit(e.dataset.ph)));
$("#mtabs").innerHTML = DAYS.map((d, i) => `<button data-m="${i}"><small>${d.d.slice(-1)}요일</small><b>${d.d.slice(2, 4)}</b><i>${["온나손", "푸른 동굴", "츄라우미", "나하", "슈리성"][i]}</i></button>`).join("");
$("#daytabs").innerHTML = DAYS.map((d, i) => `<button data-day="${i}">${d.d}</button>`).join("");
const TRIO = [["manza", "plane", "champuru"], ["reef", "resort", "window"], ["whale", "kouri", "bise"], ["american", "kokusai", "makishi"], ["shuri", "taco", "plane"]];
const seen = new Set(), PL = DAYS.flatMap((d, i) => d.sun.filter(s => (SPOT[s[1]] || [])[1]).map(s => [i, s, SPOT[s[1]][1]])).filter(x => !["soba", "taco", "champuru", "plane"].includes(x[2]) && !seen.has(x[2]) && seen.add(x[2]));
$("#places").innerHTML = PL.map(([i, s, k]) => `<button class="place" data-go="${i}"><div>${img(k, "250px")}</div><b>${PHOTOS[k][5]}</b><small>${DAYS[i].d} ${s[0]}</small></button>`).join("");
$("#booking").innerHTML = Object.entries(BOOKING).map(([k, v]) => `<tr><td>${k}</td><td>${v || '<span class="todo">미정</span>'}</td></tr>`).join("");
$("#credits").innerHTML = "<thead><tr><th>사진</th><th>찍은 사람</th><th>라이선스</th></tr></thead><tbody>" + Object.values(PHOTOS).map(p => `<tr><td><a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:${enc(p[1])}">${p[5]}</a></td><td>${p[2]}</td><td><a target="_blank" rel="noopener" href="https://creativecommons.org/${p[4].startsWith("zero") ? "publicdomain" : "licenses"}/${p[4]}/">${p[3]}</a></td></tr>`).join("") + "</tbody>";

/* 먹은 도장 */
const ate = store.get("okinawa-ate") || {};
const foods = () => { $("#foods").innerHTML = FOODS.map((f, i) => `<button class="food" data-f="${i}" aria-pressed="${!!ate[f[0]]}"><div class="p">${img(f[0], "180px")}</div><b>${f[1]}</b><small lang="ja">${f[3]}</small></button>`).join(""); count() };
const count = () => $("#ate").textContent = `${FOODS.filter(f => ate[f[0]]).length} / ${FOODS.length} 먹음`;
foods();

function plan() {
  const d = DAYS[day], b = TRIO[day][0];
  $("#dayban").querySelectorAll("img,.cr").forEach(e => e.remove()); $("#dayban").insertAdjacentHTML("afterbegin", img(b, "100vw") + credit(b));
  $("#daytitle").textContent = d.t; $("#dayintro").textContent = d.i;
  $("#stops").innerHTML = d[wx].map(s => { const p = (SPOT[s[1]] || [])[1]; return `<li class="stop"><time>${s[0]}</time><div><h3>${s[1]}</h3><p>${s[2]}</p>${s[3] ? `<div class="links"><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s[3])}">지도 열기</a>${s[4] ? `<a target="_blank" rel="noopener" href="${s[4]}">공식 안내</a>` : ""}</div>` : ""}${p ? `<figure>${img(p, "(min-width:860px) 560px, 90vw")}${credit(p)}</figure>` : ""}</div></li>` }).join("");
  document.querySelectorAll("[data-day]").forEach(b => b.setAttribute("aria-pressed", b.dataset.day == day));
  $("#sun").setAttribute("aria-pressed", wx == "sun"); $("#rain").setAttribute("aria-pressed", wx == "rain");
}
document.addEventListener("click", e => {
  const q = s => e.target.closest(s), g = q("[data-go]"), b = q("[data-day]"), p = q("[data-p]"), f = q("[data-f]"), m = q("[data-m]"), r = q("[data-r]");
  if (r) { stopCard(+r.dataset.r); model && model.seek(+r.dataset.r) }
  if (g) { day = +g.dataset.go; wx = "sun"; plan(); location.hash = "plan" }
  if (b) { day = +b.dataset.day; plan(); scrollTo(0, 0) }
  if (p) { const x = PHRASES[p.dataset.p]; $("#dk").textContent = x[0]; $("#dj").textContent = x[1]; $("#dlg").showModal() }
  if (f) { const k = FOODS[f.dataset.f][0]; ate[k] = !ate[k]; store.set("okinawa-ate", ate); f.setAttribute("aria-pressed", ate[k]); count() }
  if (m) { mday = +m.dataset.m; ride() }
});
$("#sun").onclick = () => { wx = "sun"; plan() }; $("#rain").onclick = () => { wx = "rain"; plan() }; $("#dc").onclick = () => $("#dlg").close();

/* 준비 목록 */
const next3 = () => { const a = CHECKS.filter(c => !done[c[1]]).slice(0, 3); $("#nextup").hidden = !a.length || left < 0; $("#next3").innerHTML = a.map(c => `<li><b>${c[0]}</b><a href="#prep">${c[1]}</a></li>`).join("") };
const done = store.get("okinawa-checks") || {};
const prog = () => { next3(); $("#prog").textContent = `${CHECKS.length}개 중 ${CHECKS.filter(c => done[c[1]]).length}개 완료. 체크 표시는 이 휴대폰에만 저장됩니다.` };
$("#checks").innerHTML = CHECKS.map((c, i) => `<label class="chk ${done[c[1]] ? "done" : ""}"><input type="checkbox" data-c="${i}" ${done[c[1]] ? "checked" : ""}><span><span class="sub">${c[0]}</span><h3>${c[1]}</h3>${c[2]}${c[3] ? ` <a target="_blank" rel="noopener" href="${c[3]}">공식 안내</a>` : ""}</span></label>`).join("");
$("#checks").addEventListener("change", e => { done[CHECKS[e.target.dataset.c][1]] = e.target.checked; store.set("okinawa-checks", done); e.target.closest(".chk").classList.toggle("done", e.target.checked); prog() });
$("#phrases").innerHTML = PHRASES.map((p, i) => `<button class="jp" data-p="${i}"><span class="sub">${p[0]}</span><span class="j" lang="ja">${p[1]}</span></button>`).join("");

/* 섬 모형 */
const NAME = { airport: "나하공항", rent: "렌터카", resort: "온나손", manza: "만자모", mall: "이온몰", maeda: "마에다곶", yachi: "야치문노사토", busena: "부세나", nago: "나고", mura: "류큐무라", churaumi: "츄라우미", bise: "비세", motobu: "모토부", kouri: "고우리대교", pine: "파인애플 파크", chatan: "차탄", naha: "나하", shuri: "슈리성" };
const rides = i => { const a = DAYS[i].sun.filter(s => SPOT[s[1]]).map(s => ({ k: SPOT[s[1]][0], name: NAME[SPOT[s[1]][0]], time: s[0], s })); const st = [null, "resort", null, null, "naha"][i]; if (st && a[0].k !== st) a.unshift({ k: st, name: NAME[st], time: "출발", s: ["아침", NAME[st] + "에서 출발", "", ""] }); return a };
let cur = [];
function ride() { cur = rides(mday); document.querySelectorAll("[data-m]").forEach(b => b.setAttribute("aria-pressed", b.dataset.m == mday)); $("#rtitle").textContent = DAYS[mday].t; $("#rows").innerHTML = cur.map((c, i) => `<li><button data-r="${i}"><time>${c.time}</time><span>${c.s[1]}</span></button></li>`).join(""); stopCard(0); model && (model.setDay(cur, ["in", "", "", "", "out"][mday]), btn()) }
const btn = () => { const p = model.playing; $("#mplay").innerHTML = icon(p ? "pause" : "play"); $("#mplay").setAttribute("aria-label", p ? "멈추기" : "달리기") };
function stopCard(i) { midx = i; document.querySelectorAll("#rows button").forEach((b, n) => b.classList.toggle("now", n === i)); const k = (SPOT[cur[i].s[1]] || [])[1] || TRIO[mday][0], r = $("#rphoto"); if (r.dataset.k !== k) { r.dataset.k = k; r.innerHTML = img(k, "400px") + credit(k) } }
$("#mleft").innerHTML = icon("left"); $("#mright").innerHTML = icon("right"); $("#min").innerHTML = icon("plus"); $("#mout").innerHTML = icon("minus"); $("#mplay").innerHTML = icon("pause");
ride();
new IntersectionObserver(async (e, o) => {
  if (!e.some(x => x.isIntersecting)) return; o.disconnect();
  try { const { mount } = await import("./island.js?v=e42026e9"); model = mount($("#sea"), $("#pins"), { onStop: stopCard, onDone: btn }); ride();
    $("#mplay").onclick = () => { model.playing ? model.pause() : model.play(); btn() }; $("#mleft").onclick = () => model.turn(-.35); $("#mright").onclick = () => model.turn(.35); $("#min").onclick = () => model.zoom(.8); $("#mout").onclick = () => model.zoom(1.25);
  } catch (err) { console.warn(err); $(".ride").classList.add("nogl"); $(".inote").textContent = "이 기기에서는 입체 모형을 볼 수 없어 시간표만 보여 드립니다." }
}, { rootMargin: "500px" }).observe($(".stage"));

function route() {
  const h = location.hash.slice(1), v = ["home", "plan", "move", "prep", "say", "credits"].includes(h) ? h : "home";
  document.querySelectorAll(".view").forEach(x => x.classList.toggle("on", x.id == "v-" + v));
  document.querySelectorAll("nav a").forEach(a => { const on = a.hash == "#" + v; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current") }); scrollTo(0, 0);
}
addEventListener("hashchange", route); plan(); prog(); route();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
