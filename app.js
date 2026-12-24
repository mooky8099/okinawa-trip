const $ = s => document.querySelector(s);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } };
const ICON = { play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', sun: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>', rain: '<path d="M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 14zM8 17l-1 3M12 17l-1 3M16 17l-1 3"/>' };
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const enc = s => encodeURIComponent(s).replace(/[()]/g, c => "%" + c.charCodeAt(0).toString(16));
const src = (k, w) => { const [d, f] = PHOTOS[k]; return `https://upload.wikimedia.org/wikipedia/commons/thumb/${d}/${enc(f)}/${w}px-${enc(f)}?c=2` }; // c: 예전에 잘못 저장된 사진을 피한다
const img = (k, sizes, eager) => `<img src="${src(k, 500)}" srcset="${src(k, 500)} 500w, ${src(k, 1280)} 1280w" sizes="${sizes}" alt="${PHOTOS[k][5]}" crossorigin="anonymous" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const credit = k => `<a class="cr" href="#credits">사진 ${PHOTOS[k][2]}</a>`;
/* 날짜와 고른 일정에 맞는 [제목, 짧은 이름, 대표 사진] */
const HEAD = { "0": ["", "온나손", "manza"], "0alt": ["늦은 도착, 온나손으로", "온나손", "resort"], "1": ["", "푸른 동굴", "reef"], "1rain": ["바닷속 창문과 류큐무라", "부세나", "window"], "2": ["", "츄라우미", "whale"], "2rain": ["츄라우미와 파인애플", "츄라우미", "whale"],
  "3": ["", "나하", "american"], "3rain": ["쇼핑몰과 나하의 시장", "나하", "mall"], "3shuri": ["슈리성과 나하의 밤", "슈리성", "shuri"], "4": ["", "슈리성", "shuri"], "4alt": ["아침에 귀국", "귀국", "plane"] };
const headOf = (d, w) => { const h = HEAD[d === 3 && wxOf[4] === "alt" ? "3shuri" : d + (w === "sun" ? "" : w)] || HEAD[d]; return [h[0] || DAYS[d].t, h[1], h[2]] };
/* 둘째 날과 셋째 날을 통째로 바꾼다. 저녁 식당은 요일과 예약이 걸려 있어 날짜에 그대로 둔다 */
const swapped = !!store.get("okinawa-swap");
if (swapped) {
  const [a, b] = [DAYS[1], DAYS[2]], da = a.d; a.d = b.d; b.d = da; DAYS[1] = b; DAYS[2] = a;
  for (const w of ["sun", "rain"]) { const [x, y] = [a, b].map(d => d[w].find(s => s[1] === "저녁")); [x[2], y[2]] = [y[2], x[2]] }
  for (const k of ["", "rain"]) [HEAD["1" + k], HEAD["2" + k]] = [HEAD["2" + k], HEAD["1" + k]];
  for (const k of Object.keys(EAT)) { const [d, t] = [k[0], k.slice(2)]; if ("12".includes(d) && t !== "저녁") { EAT[(d === "1" ? 2 : 1) + "-" + t] = EAT[k]; delete EAT[k] } }
}
const MORE = { "푸른 동굴 스노클링": ["dive/reef", "바닷속 미리 들어가 보기"], "츄라우미 수족관": ["dive/tank", "큰 수조 미리 보기"], "나하공항 도착": ["move/arrive", "차를 받기까지 순서"], "렌터카 인수": ["move/arrive", "차를 받기까지 순서"], "온나손으로 이동": ["move/toll", "요금소 지나는 법"], "주유와 렌터카 반납": ["move/fuel", "주유하는 법"], "돈키호테 국제거리점": ["eat/donki", "살 것과 세금 환급"], "나하공항": ["eat/refund", "세금 환급 받는 순서"] };
/* 큰 사진을 못 받으면 작은 사진으로, 그것도 안 되면 잠시 뒤 한 번 더 */
document.addEventListener("error", e => { const i = e.target; if (i.tagName !== "IMG" || i.dataset.t === "2") return; const s = i.getAttribute("src"); if (!i.dataset.t) { i.dataset.t = "1"; i.removeAttribute("srcset"); i.src = s + "&s" } else { i.dataset.t = "2"; setTimeout(() => i.src = s.replace("&s", ""), 4000) } }, true);

const hr = t => +t.slice(0, 2) + t.slice(3) / 60;
let day = 0, wx = "sun", model = null, mday = 0;

/* 한국과 일본은 시각이 같다 */
const clock = () => new Date(Date.now() + 9 * 36e5), hm = () => clock().toISOString().slice(11, 16);
let left, trip;
const wxOf = store.get("okinawa-wx") || {};
/* 오후 도착, 이른 귀국을 고르면 밀린 일정이 다른 날에 들어간다 */
function stopsOf(d, w) {
  let l = DAYS[d][w] || DAYS[d].sun; const put = (a, cut) => l.filter(s => !cut.includes(s[1])).concat(a).sort((x, y) => x[0] < y[0] ? -1 : 1);
  const get = (d, t) => DAYS[d].sun.find(s => s[1] === t);
  if (d === 1 && w === "sun" && wxOf[0] === "alt") l = put([get(0, "만자모 노을"), ["19:45", "저녁", "노을을 보고 갑니다. 늦은 시간이니 예약해 두세요."]], ["리조트 해변", "저녁"]);
  if (d === 3 && wxOf[4] === "alt") { const s = get(4, "슈리성"); l = put([["14:45", "나하 호텔 체크인", "짐만 맡기고 바로 나섭니다."], ["15:45", ...s.slice(1)], ["17:45", "국제거리", "걸어서 다닙니다. 그릇과 옷, 잡화를 구경합니다. 과자 선물은 이따 돈키호테에서 삽니다.", "国際通り 那覇"], ["18:30", "마키시 공설시장", "1층에서 고른 생선을 2층 식당에서 요리해 줍니다. 가게마다 일찍 닫으니 먼저 물어봅니다.", "第一牧志公設市場"]], ["나하 호텔 체크인", "국제거리", "마키시 공설시장", "헤이와도리와 마키시 공설시장", "돈키호테 국제거리점"]); l.push(["20:00", ...DAYS[3].sun.find(s => s[1] === "돈키호테 국제거리점").slice(1)]) }
  /* 27일 저녁은 예약이 걸려 있어 날씨나 날짜를 바꿔도 시각을 옮기지 않는다 */
  if (d === 1) l = l.map(s => s[1] === "저녁" ? [wxOf[0] === "alt" ? "19:45" : "18:45", ...s.slice(1)] : s);
  return l;
}
function today() {
  const n = clock(); left = Math.round((Date.UTC(2027, 4, 26) - Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate())) / 864e5); trip = left <= 0 && left >= -4;
  $("#dday").textContent = left > 0 ? `5월 26일(수) ~ 30일(일), 출발까지 ${left}일` : trip ? `여행 ${1 - left}일째, ${hm()}` : "2027년 5월에 다녀왔습니다"; if (!trip) return;
  const d = -left, w = wxOf[d] || "sun", x = stopsOf(d, w).find(s => s[0] > hm()), m = x && ((+x[0].slice(0, 2) - +hm().slice(0, 2)) * 60 + +x[0].slice(3) - +hm().slice(3));
  $("#next").hidden = false; $("#next").href = `#plan/${d}/${w}`; $("#next").innerHTML = x ? `<span>다음</span> ${x[0]} ${x[1]}, ${m < 60 ? m + "분" : Math.floor(m / 60) + "시간" + (m % 60 ? " " + m % 60 + "분" : "")} 뒤` : "오늘 일정이 끝났습니다";
}
today(); if (trip) day = mday = -left;

document.querySelectorAll("[data-ph]").forEach(e => e.insertAdjacentHTML("afterbegin", img(e.dataset.ph, "100vw") + credit(e.dataset.ph)));
$("#mtabs").innerHTML = DAYS.map((d, i) => `<button data-m="${i}"><b>${d.d.slice(2, 4)}</b><small>${d.d.slice(-1)}</small></button>`).join("");
$("#daytabs").innerHTML = DAYS.map((d, i) => `<button data-day="${i}"><small>${d.d.slice(-1)}</small><b>${d.d.slice(2, 4)}</b></button>`).join("");
$("#eattabs").innerHTML = $("#daytabs").innerHTML.replace(/data-day/g, "data-e");
const mine = store.get("okinawa-booking") || {};
$("#booking").innerHTML = Object.entries(BOOKING).map(([k, v], i) => `<label class="bk"><span>${k}</span><input data-b="${i}" placeholder="미정" autocomplete="off" maxlength="80"></label>`).join("");
document.querySelectorAll("[data-b]").forEach(e => { const k = Object.keys(BOOKING)[e.dataset.b]; e.value = mine[k] ?? BOOKING[k]; e.oninput = () => { mine[k] = e.value; store.set("okinawa-booking", mine) } });
$("#credits").innerHTML = "<thead><tr><th>사진</th><th>찍은 사람</th><th>라이선스</th></tr></thead><tbody>" + Object.values(PHOTOS).map(p => `<tr><td><a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:${enc(p[1])}">${p[5]}</a></td><td>${p[2]}</td><td><a target="_blank" rel="noopener" href="https://creativecommons.org/${p[4].startsWith("zero") ? "publicdomain" : "licenses"}/${p[4]}/">${p[3]}</a></td></tr>`).join("") + "</tbody>";

/* 항공편: 막대가 길수록 그날 섬에 오래 있다 */
const bar = (a, b) => `<div class="fbar"><i style="left:${(a - 8) / 14 * 100}%;width:${(b - a) / 14 * 100}%"></i></div>`;
const leg = (t, rows) => `<div><h3>${t}</h3>${rows}<p class="axis"><span>8시</span><span>15시</span><span>22시</span></p></div>`;
$("#flights").innerHTML = leg("5월 26일, 인천 → 나하", FLIGHTS.map(f => `<div class="fl"><p><b>${f[0]}</b><span>${f[1]} → ${f[2]}</span></p>${bar(hr(f[2]), 22)}</div>`).join("")) + leg("5월 30일, 나하 → 인천", FLIGHTS.map(f => `<div class="fl"><p><b>${f[0]}</b><span>${f[3]} → ${f[4]}</span></p>${bar(8, hr(f[3]))}</div>`).join(""));

/* 먹은 도장 */
const ate = store.get("okinawa-ate") || {};
const foods = () => { $("#foods").innerHTML = FOODS.map((f, i) => `<button class="food" data-f="${i}" aria-pressed="${!!ate[f[0]]}"><div class="p">${img(f[0], "180px")}</div><span><b>${f[1]}</b> <small lang="ja">${f[3]}</small><small class="ds">${f[2]}</small><small class="won">${f[4]}</small></span></button>`).join(""); count() };
const count = () => $("#ate").textContent = `${FOODS.filter(f => ate[f[0]]).length} / ${FOODS.length} 먹음.`;
foods();

/* 맛집: 고른 일정에 맞춰 그날 갈 식당만 보여 준다 */
let eday = 0;
const gmap = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`, yen = n => n.toLocaleString() + "엔", man = n => { const w = Math.round(n * 8.2 / 1000) / 10; return w + "만 원" };
const four = p => p[0] === p[1] ? `${yen(p[0])} (약 ${man(p[0])})` : `${p[0].toLocaleString()}~${yen(p[1])} (약 ${man(p[0]).replace(" 원", "")}~${man(p[1])})`;
const shop = k => { const s = SHOPS[k]; return `<p class="sub">${s.t}</p><p>${(eday === 0 && wxOf[0] === "alt" && s.wa) || s.w}</p>${s.m ? `<table class="menu"><tbody>${s.m.map(m => `<tr><td>${m[0]}<small lang="ja">${m[1]}</small></td><td>${m[2] ? yen(m[2]) : ""}</td></tr>`).join("")}</tbody></table>` : ""}${s.p ? `<p class="four"><b>네 명 ${four(s.p)}</b><span>${s.o}</span></p><p class="base">${s.b}</p>` : ""}<div class="links">${s.r ? `<a target="_blank" rel="noopener" href="${s.r}">예약하기</a>` : ""}<a target="_blank" rel="noopener" href="${gmap(s.j)}">지도 열기</a></div>` };
const mealsOf = d => stopsOf(d, wxOf[d] || "sun").filter(s => EAT[d + "-" + s[1]]);
function eat() {
  document.querySelectorAll("[data-e]").forEach(b => b.setAttribute("aria-pressed", b.dataset.e == eday));
  const l = mealsOf(eday), wn = { sun: "맑은 날", rain: "비 오는 날", alt: DAYS[eday].altName }[wxOf[eday] || "sun"];
  $("#meals").innerHTML = `<p class="sub">${wn} 일정 기준입니다. <a href="#plan/${eday}">일정에서 바꾸기</a></p>` + (l.length ? l.map(s => { const [a, ...r] = EAT[eday + "-" + s[1]]; return `<section class="meal"><p class="when">${s[0]} ${s[1]}</p><h3>${SHOPS[a].n}</h3>${shop(a)}${r.map(k => `<details><summary>대신 갈 곳: ${SHOPS[k].n}</summary>${shop(k)}</details>`).join("")}</section>` }).join("") : `<p>${eday === 4 ? "공항에서 먹습니다. 국내선 3층에 A&W가 있습니다." : "이날은 정해 둔 식당이 없습니다."}</p>`);
  let lo = 0, hi = 0, n = 0; DAYS.forEach((_, d) => mealsOf(d).forEach(s => { const p = SHOPS[EAT[d + "-" + s[1]][0]].p; if (p) { lo += p[0]; hi += p[1]; n++ } }));
  $("#eatsum").innerHTML = `추천 식당에서 ${n}끼를 먹으면 네 명이 <b>${lo.toLocaleString()}~${yen(hi)}</b>, 약 ${Math.round(lo * 8.2 / 1e4)}만~${Math.round(hi * 8.2 / 1e4)}만 원입니다. 아침과 간식은 뺐습니다.`;
}

/* 시각에 맞는 하늘색: 아침, 한낮, 노을, 밤 */
const SKY = [[6, 255, 180, 143], [9, 250, 205, 105], [12, 62, 190, 210], [16, 78, 178, 200], [18.4, 255, 128, 84], [20, 62, 74, 146]];
const skyAt = h => { h = Math.max(6, Math.min(20, h)); let i = SKY.findIndex(s => s[0] >= h); if (i < 1) i = 1; const a = SKY[i - 1], b = SKY[i], t = (h - a[0]) / (b[0] - a[0]); return `rgb(${[1, 2, 3].map(k => Math.round(a[k] + (b[k] - a[k]) * t)).join()})` };
function plan() {
  const d = DAYS[day], [title, , b] = headOf(day, wx);
  $("#dayban").querySelectorAll("img,.cr").forEach(e => e.remove()); $("#dayban").insertAdjacentHTML("afterbegin", img(b, "100vw") + credit(b));
  $("#daytitle").textContent = title; $("#dayintro").textContent = (d.intro || {})[wx] || (day === 3 && wxOf[4] === "alt" ? "이른 귀국에 맞춰 슈리성을 이날 오후에 넣었습니다. 점심 뒤 2시 전에 나서야 합니다." : d.i);
  $("#swap").hidden = day !== 1 && day !== 2; $("#swapb").textContent = swapped ? "27일과 28일을 원래대로" : "27일과 28일 바꾸기";
  if (!d[wx]) wx = "sun"; $("#alt").hidden = !d.alt; $("#alt").textContent = d.altName || "";
  const list = stopsOf(day, wx), live = trip && day === -left, t = hm(), cur = live ? list.filter(s => s[0] <= t).length - 1 : -2;
  $("#stops").innerHTML = list.map((s, i) => { const eat = EAT[day + "-" + s[1]]; const p = (SPOT[s[1]] || [])[1]; return `<li class="stop${i === cur ? " cur" : ""}" id="s${i}" style="--a:${skyAt(hr(s[0]))};--b:${skyAt(hr((list[i + 1] || s)[0]))}"${i === cur ? ' aria-current="time"' : ""}><time>${s[0]}</time><div>${i === cur ? "<em>지금</em>" : live && i === cur + 1 ? "<em>다음</em>" : ""}<h3>${s[1]}</h3><p>${s[2]}</p>${s[3] ? `<div class="links"><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s[3])}">지도 열기</a>${s[4] ? `<a target="_blank" rel="noopener" href="${s[4]}">공식 안내</a>` : ""}</div>` : ""}${eat ? `<ul class="eat">${eat.map((k, n) => { const e = SHOPS[k], m = (e.m || [])[0]; return `<li><b>${n ? "" : "추천 "}${e.n}</b> ${e.t}${m ? `<br>${m[0]}${m[2] ? " " + yen(m[2]) : ""}` : ""}${e.p ? `, 네 명 ${e.p[0] === e.p[1] ? yen(e.p[0]) : e.p[0].toLocaleString() + "~" + yen(e.p[1])}` : ""}</li>` }).join("")}</ul><div class="links"><a href="#eat/${day}">메뉴와 가격 보기</a></div>` : ""}${s[1] === "저녁" && day < 3 ? `<div class="links"><a href="#sky/${day}">이날 밤하늘 보기</a></div>` : ""}${MORE[s[1]] ? `<div class="links"><a href="#${MORE[s[1]][0]}">${MORE[s[1]][1]}</a></div>` : ""}${p ? `<figure>${img(p, "(min-width:860px) 560px, 90vw")}${credit(p)}</figure>` : ""}</div></li>` }).join("");
  document.querySelectorAll("[data-day]").forEach(b => b.setAttribute("aria-pressed", b.dataset.day == day));
  $("#sun").setAttribute("aria-pressed", wx == "sun"); $("#rain").setAttribute("aria-pressed", wx == "rain"); $("#alt").setAttribute("aria-pressed", wx == "alt");
}
document.addEventListener("click", e => {
  const q = s => e.target.closest(s), g = q("[data-go]"), b = q("[data-day]"), p = q("[data-p]"), f = q("[data-f]"), m = q("[data-m]"), ed = q("[data-e]");
  if (ed) { eday = +ed.dataset.e; history.replaceState(null, "", "#eat/" + eday); eat(); if ($("#meals").getBoundingClientRect().top < 100) $("#meals").scrollIntoView() }
  const jp = q("[data-j]"); if (jp) [...document.querySelectorAll("#v-prep h2")].find(x => x.textContent === jp.dataset.j).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  if (g) location.hash = "plan/" + g.dataset.go;
  if (b) location.hash = `plan/${b.dataset.day}/${wxOf[b.dataset.day] || "sun"}`;
  if (p) { const x = PHRASES[p.dataset.p]; $("#dk").textContent = x[0]; $("#dj").textContent = x[1]; $("#dlg").showModal() }
  if (f) { const k = FOODS[f.dataset.f][0]; ate[k] = !ate[k]; store.set("okinawa-ate", ate); f.setAttribute("aria-pressed", ate[k]); count() }
  if (m) { stopPlay(); mday = +m.dataset.m; ride(); if (m.classList.contains("go")) { const c = $("#cards").children[0]; c.tabIndex = -1; c.focus({ preventScroll: true }) } }
});
for (const w of ["sun", "rain", "alt"]) $("#" + w).onclick = () => { wxOf[day] = w; store.set("okinawa-wx", wxOf); history.replaceState(null, "", `#plan/${day}/${w}`); wx = w; plan(); today() }; $("#dc").onclick = () => $("#dlg").close();

$("#swapb").onclick = () => { store.set("okinawa-swap", !swapped); location.reload() };

/* 준비 목록 */
const nextUp = () => { if (trip) return; const c = CHECKS.find(c => !done[c[1]]); $("#next").hidden = left < 0; $("#next").innerHTML = c ? `<span>다음 할 일</span> ${c[1]}` : "준비 끝, 떠날 일만 남았습니다" };
const done = store.get("okinawa-checks") || {};
const prog = () => { nextUp(); $("#pbar").style.width = CHECKS.filter(c => done[c[1]]).length / CHECKS.length * 100 + "%"; $("#prog").textContent = `${CHECKS.length}개 중 ${CHECKS.filter(c => done[c[1]]).length}개 완료. 체크 표시는 이 휴대폰에만 저장됩니다.` };
$("#checks").innerHTML = CHECKS.map((c, i) => `<label class="chk ${done[c[1]] ? "done" : ""}"><input type="checkbox" data-c="${i}" ${done[c[1]] ? "checked" : ""}><span><span class="sub">${c[0]}</span><h3>${c[1]}</h3>${c[2]}${c[3] ? c[3][0] === "#" ? ` <a href="${c[3]}">식당 보기</a>` : ` <a target="_blank" rel="noopener" href="${c[3]}">공식 안내</a>` : ""}</span></label>`).join("");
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
const spotOf = (i, t) => SPOT[t] ? SPOT[t][0] : t === "체크아웃" ? (i === 4 ? "naha" : "resort") : t === "샤워와 점심" ? "maeda" : "resort";
const rides = i => { const a = stopsOf(i, wxOf[i] || "sun").map(s => { const k = spotOf(i, s[1]); return { k, name: NAME[k], time: s[0], s } }); const st = [null, "resort", "resort", null, "naha"][i]; if (st && a[0].k !== st) a.unshift({ k: st, name: NAME[st], time: "출발", s: ["아침", NAME[st] + "에서 출발", "", ""] }); return a };
const kst = c => c.time === "출발" ? 8 : hr(c.time), calm = matchMedia("(prefers-reduced-motion: reduce)");
let cur = [], at = -1, want = null, timer = 0;
const wd = d => `5월 ${d.d.slice(2, 4)}일 ${d.d.slice(-1)}요일`, plink = (d, s) => { const l = stopsOf(d, wxOf[d] || "sun"), i = l.findIndex(x => x[0] === s[0] && x[1] === s[1]); return `#plan/${d}/${wxOf[d] || "sun"}${i < 0 ? "" : "/" + i}` };
function ride(to = -1) {
  const d = DAYS[mday], w = wxOf[mday] || "sun", [title, , ph] = headOf(mday, w), end = mday === 4; cur = rides(mday); cur.forEach(c => c.h = kst(c));
  document.querySelectorAll("#mtabs [data-m]").forEach((b, i) => { b.setAttribute("aria-pressed", i === mday); b.setAttribute("aria-label", `${wd(DAYS[i])}, ${headOf(i, wxOf[i] || "sun")[0]}`) });
  const first = cur.find(c => c.time !== "출발"), last = cur[cur.length - 1], plans = cur.filter(c => c.time !== "출발").length;
  $("#cards").innerHTML = `<article class="card cover">${img(ph, "420px", 1)}<div><p>${wd(d)}${w === "alt" ? ", " + d.altName : ""}</p><h2>${title}</h2><p>${first.time}~${last.time}, 일정 ${plans}개</p><p class="act"><button class="go" id="start">출발</button><a href="#plan/${mday}/${w}">시간표</a></p></div><a class="pc" href="#credits">사진 출처</a>${w === "alt" ? "" : `<button class="wxb" id="wxb">${icon(w === "rain" ? "sun" : "rain")}${w === "rain" ? "맑으면?" : "비 오면?"}</button>`}</article>`
    + cur.map((c, i) => { const p = (SPOT[c.s[1]] || [])[1], eat = EAT[mday + "-" + c.s[1]], s = c.s[2] || "아침을 먹고 짐을 챙겨 나섭니다."; return `<article class="card${p ? "" : " np"}${c.s[1].length > 13 ? " long" : ""}">${p ? img(p, "130px") : ""}<div><p class="tm"><i style="background:${skyAt(c.h)}"></i>${c.time}<em></em></p><h2>${c.s[1]}</h2><p class="ds">${s}</p><p class="lk">${c.s[3] ? `<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.s[3])}">길 찾기</a>` : ""}<a href="${eat ? "#eat/" + mday : c.s[1].startsWith("돈키호테") ? "#eat/donki" : plink(mday, c.s)}">${eat ? "메뉴와 가격" : c.s[1].startsWith("돈키호테") ? "살 것 보기" : "자세히"}</a></p></div></article>` }).join("")
    + `<article class="card cover">${img(end ? "hero" : headOf(mday + 1, wxOf[mday + 1] || "sun")[2], "420px")}<div><p>${end ? "여행 끝" : "내일은"}</p><h2>${end ? "집으로 돌아갑니다" : headOf(mday + 1, wxOf[mday + 1] || "sun")[0]}</h2><p class="act"><button class="go" data-m="${end ? 0 : mday + 1}">${end ? "첫날부터 다시 보기" : DAYS[mday + 1].d.slice(2, 4) + "일로 넘어가기"}</button></p></div></article>`;
  $("#back").innerHTML = img(ph, "100vw"); $("#seg").innerHTML = cur.map(c => `<i style="--c:${skyAt(c.h)}"></i>`).join("");
  $("#start").onclick = () => { play(); $("#mplay").focus({ preventScroll: true }) }; if (w !== "alt") $("#wxb").onclick = () => { wxOf[mday] = w === "rain" ? "sun" : "rain"; store.set("okinawa-wx", wxOf); today(); ride(); $("#wxb").focus({ preventScroll: true }) };
  mark(); if (model) { model.size(); model.setDay(cur, ["in", "", "", "", "out"][mday], w === "rain") }
  at = -2; want = null; $("#cards").scrollTo({ left: 0, behavior: "instant" }); pick(-1); if (to >= 0) card(to, true);
}
/* 여행 중이면 지금과 다음 일정에 표시한다 */
function mark() { const n = nowCard(); document.querySelectorAll(".card .tm em").forEach((e, i) => { const live = trip && mday === -left, t = !live ? "" : i === n ? "지금" : i === (n < 0 && cur[0].time === "출발" ? 1 : n + 1) ? "다음" : ""; e.textContent = t; e.hidden = !t }) }
function nowCard() { if (!trip || mday !== -left) return -1; const t = hm(), n = cur.filter(c => c.time !== "출발" && c.time <= t).length; return n ? n - 1 + (cur[0].time === "출발") : -1 }
/* 카드 0번은 하루 표지, 마지막은 다음 날 */
const left0 = i => { const b = $("#cards"), c = b.children[i + 1]; return c.offsetLeft - (b.clientWidth - c.offsetWidth) / 2 };
function card(i, jump) { i = Math.max(-1, Math.min(cur.length, i)); const quick = jump || calm.matches; want = i; pick(i); $("#cards").scrollTo({ left: left0(i), behavior: quick ? "instant" : "smooth" }); clearTimeout(card.t); card.t = setTimeout(() => want = null, quick ? 60 : 900) }
function pick(i) {
  if (i === at) return; const held = $("#cards").contains(document.activeElement) || (document.activeElement === $("#mnext") && i >= cur.length) || (i < 0 && [$("#mprev"), $("#mplay")].includes(document.activeElement)), fresh = at < -1; at = i; const stop = Math.min(i, cur.length - 1); if (model && (stop >= 0 || i < 0)) model.go(stop);
  [...$("#cards").children].forEach((c, n) => { const on = n === i + 1; c.classList.toggle("on", on); c.inert = !on; on && i >= 0 && i < cur.length ? c.setAttribute("aria-current", "step") : c.removeAttribute("aria-current") });
  [...$("#seg").children].forEach((s, n) => s.classList.toggle("on", n <= i)); $("#mprev").disabled = i < 0; $("#mnext").disabled = i >= cur.length;
  $("#dock").classList.toggle("first", i < 0); $("#isle").style.setProperty("--dk", $("#dock").offsetHeight + "px"); const c = $("#cards").children[i + 1]; if (held) { c.tabIndex = -1; c.focus({ preventScroll: true }) }
  if (!fresh) $("#told").textContent = i >= 0 && i < cur.length ? `${cur[i].time} ${cur[i].s[1]}` : c.querySelector("h2").textContent;
  wow(i);
  const h = stop < 0 ? 10 : cur[stop].h; $("#isle").classList.toggle("dark", h >= 19 || h < 5);
}
$("#cards").addEventListener("scroll", () => { if (want !== null) return; const b = $("#cards"), m = b.scrollLeft; let k = 0, best = 1e9; for (let i = 0; i < b.children.length; i++) { const d = Math.abs(left0(i - 1) - m); if (d < best) { best = d; k = i } } pick(k - 1) }, { passive: true });
$("#cards").addEventListener("focusin", () => timer && stopPlay()); $("#cards").addEventListener("pointerdown", () => { want = null; stopPlay() }); $("#cards").addEventListener("wheel", () => { want = null; stopPlay() }, { passive: true });
/* 자동으로 넘기기 */
const btn = () => { $("#mplay").innerHTML = icon(timer ? "pause" : "play"); $("#mplay").setAttribute("aria-label", timer ? "멈추기" : "하루 이어서 보기") };
function stopPlay() { clearInterval(timer); timer = 0; btn() }
function play() { stopPlay(); card(at >= cur.length - 1 ? 0 : at + 1); timer = setInterval(() => { if (at >= cur.length - 1) stopPlay(); else card(at + 1) }, 4600); btn() }
$("#mplay").onclick = () => timer ? stopPlay() : play(); $("#mprev").onclick = () => { stopPlay(); card(at - 1) }; $("#mnext").onclick = () => { stopPlay(); card(at + 1) }; $("#mprev").innerHTML = icon("prev"); $("#mnext").innerHTML = icon("next"); btn();
addEventListener("keydown", e => { if ($("#won").open) return; if (!$("#v-home").classList.contains("on") || e.altKey || e.ctrlKey || e.metaKey || !["ArrowLeft", "ArrowRight"].includes(e.key)) return; e.preventDefault(); stopPlay(); card(at + (e.key === "ArrowRight" ? 1 : -1)) });
addEventListener("resize", () => { if (at >= -1 && $("#v-home").classList.contains("on")) card(at, true) });
document.addEventListener("visibilitychange", () => document.hidden && stopPlay());
ride(); if (trip) card(nowCard(), true);
/* 카드에 맞춰 바닷속이나 별하늘로 가는 문을 띄운다 */
function doorOf(d, t) { return t === "푸른 동굴 스노클링" ? ["dive/reef", "바닷속으로 뛰어들기"] : t === "츄라우미 수족관" ? ["dive/tank", "수조 앞에 서 보기"] : t === "저녁" && d < 3 ? ["sky/" + d, "이날 밤하늘 보기"] : null }
function wow(i) { const d = i >= 0 && i < cur.length && !$("#isle").classList.contains("nogl") && doorOf(mday, cur[i].s[1]), a = $("#wow"); a.hidden = !d; if (d) { a.href = "#" + d[0]; a.textContent = d[1] } }
const lib = () => import("./island.js?v=65cb3b59");
let W = null, under = null;
async function wonder(kind, n) {
  const box = $("#won"), sky = kind === "sky", found = store.get("okinawa-found") || {}, real = store.get("okinawa-real") || {}, chips = $("#wchips"), cap = $("#wcap");
  stopPlay(); if (!box.open) { const r = $("#wow").getBoundingClientRect(); box.style.setProperty("--x", (r.width ? r.left + r.width / 2 : innerWidth / 2) + "px"); box.style.setProperty("--y", (r.width ? r.top + r.height / 2 : innerHeight / 2) + "px"); box.showModal() }
  if (W && W.stop) W.stop(); const me = W = {}; document.body.classList.add("deep"); box.className = sky ? "sky" : "sea"; $("#wtime").hidden = !sky; $("#wpins").replaceChildren(); $("#wclose").textContent = "돌아가기";
  const old = $("#wcan"), can = old.cloneNode(); can.className = ""; old.replaceWith(can);
  const say = (b, p, x = "") => cap.innerHTML = `<b>${b}</b><p>${p}</p>${x}`;
  const pad = () => innerHeight < 480 && innerWidth > innerHeight ? [innerWidth * .23, 0] : [0, Math.max(0, ($(".wdock").offsetHeight - 10 - $(".wtop").offsetHeight) / 2)];
  let lb; try { lb = await lib() } catch { say("불러오지 못했습니다", "인터넷이 되는 곳에서 한 번 열어 두면 나중에는 끊겨도 열립니다."); return } if (W !== me) return;
  if (!sky) {
    const k = DIVE[n] ? n : "reef", D = DIVE[k], ids = Object.keys(D.l), key = x => k + "-" + x; let hint = null;
    $("#wt").textContent = D.t;
    const draw = () => { const c = ids.filter(x => found[key(x)]).length; $("#ws").textContent = c === ids.length ? "모두 찾았습니다" : `${ids.length}가지 가운데 ${c}가지 찾음`; ids.forEach((x, i) => { const b = chips.children[i], f = found[key(x)]; b.textContent = f ? D.l[x][0] : "?"; b.className = f ? "got" : ""; b.setAttribute("aria-label", f ? D.l[x][0] : `아직 못 찾은 것 ${i + 1}, 귀띔 보기`) }) };
    const tell = x => { const e = D.l[x], q = key(x), first = !found[q]; found[q] = 1; store.set("okinawa-found", found); hint = null; draw(); const done = first && ids.every(y => found[key(y)]);
      say(e[0] + (e[1] ? ` <span lang="ja">${e[1]}</span>` : ""), e[3] + (done ? `<br><strong>${D.all}</strong>` : ""), trip && x !== "family" ? `<button id="wreal" aria-pressed="${!!real[q]}">${real[q] ? "진짜로 봤음" : "진짜로 봤어요"}</button>` : ""); const r = $("#wreal"); if (r) r.onclick = () => { real[q] = !real[q]; store.set("okinawa-real", real); r.setAttribute("aria-pressed", real[q]); r.textContent = real[q] ? "진짜로 봤음" : "진짜로 봤어요" } };
    chips.innerHTML = ids.map(() => "<button></button>").join(""); chips.setAttribute("aria-label", "찾을 생물"); [...chips.children].forEach((b, i) => b.onclick = () => { b.scrollIntoView({ block: "nearest", inline: "center" }); const x = ids[i]; if (me.point) me.point(x); if (found[key(x)] || hint === x || !me.point) tell(x); else { hint = x; say("귀띔", D.l[x][2] + " 노란 고리를 눌러 보세요.") } });
    draw(); say(D.o, D.s); try { Object.assign(me, lb.dive(can, k, { onFind: tell, pad })) } catch (e) { console.warn(e); say("이 기기에서는 3D가 열리지 않습니다", "대신 아래 물음표를 누르면 생물 이야기를 읽을 수 있습니다.") }
  } else {
    const d = Math.max(0, Math.min(3, +n || 0)), at = m => Date.UTC(2027, 4, 26 + d, 0, m) - 9 * 36e5, inp = $("#wr"), c = clock(), now = c.getUTCHours() * 60 + c.getUTCMinutes(), live = trip && d === -left && now >= 1170 && now <= 1410; let id = "Dip", m = live ? now : 1240;
    $("#wt").textContent = `5월 ${26 + d}일 밤하늘`; const T = x => String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0");
    const look = { s: "남", n: "북", e: "동", w: "서" }, side = a => ["북", "북동", "동", "남동", "남", "남서", "서", "북서"][Math.round(a / 45) % 8];
    const talk = () => { const t = at(m), s = lb.altaz(lb.STAR.sun, t)[0], hi = lb.altaz(lb.STAR.cru[0], t)[0], dusk = s > -6 ? "아직 하늘이 밝아 별이 거의 안 보입니다. " : s > -12 ? "밝은 별부터 하나씩 켜지는 때입니다. " : "";
      if (id === "Cru") say("남십자성", hi < 1 ? "바다 밑으로 내려갔습니다. 시각을 20시 40분쯤으로 돌려 보세요." : dusk + `한국에서는 1년 내내 볼 수 없는 별입니다. 20시 40분쯤 가장 높은데도 주먹 반 개 높이(6도)입니다. 맨 아래 별은 수평선에 걸려 있으니 위의 세 별을 찾으세요. <strong>온나손은 남쪽이 육지라 가리기 쉽습니다.</strong> 이토만처럼 남쪽 바다가 트인 해안에서 봅니다.`);
      if (id === "Dip") say("북두칠성", dusk + "국자 손잡이의 휜 선을 그대로 이으면 주황색 별 아르크투루스, 더 이으면 하얀 스피카가 나옵니다. 온나손 해변에서도 북쪽 하늘 높이 보입니다.");
      if (id === "Sco") say("전갈자리", dusk + "남동쪽 산 위로 올라오니 밤 10시쯤이 보기 좋습니다. 붉은 별 안타레스가 심장이고, 은하수가 꼬리를 지나갑니다.");
      if (id === "Jup") { const p = lb.altaz(lb.STAR.jup, t); say("목성", p[0] < 1 ? "바다 밑으로 졌습니다." : `${side(p[1])}쪽 하늘에서 가장 밝고 깜빡이지 않는 점입니다. 리조트 해변에서 바다 쪽을 보면 바로 찾습니다. 쌍안경이 있으면 옆에 붙은 달들이 보입니다.`) } };
    const set = () => { $("#wh").textContent = T(m); inp.setAttribute("aria-valuetext", T(m)); if (me.set) me.set(at(m)); if (me.set) $("#ws").textContent = m < 1230 ? "해는 19시 15분쯤 집니다" : "달은 자정 무렵에야 뜹니다" };
    const touch = matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in window;
    chips.setAttribute("aria-label", "찾아볼 별"); chips.innerHTML = Object.keys(SKYT).map(k => `<button data-s="${k}">${SKYT[k]}</button>`).join(""); if (touch) chips.insertAdjacentHTML("afterbegin", `<button id="wg">하늘에 대고 찾기</button>`);
    const mark = () => chips.querySelectorAll("[data-s]").forEach(b => b.setAttribute("aria-pressed", b.dataset.s === id));
    try { Object.assign(me, lb.sky(can, $("#wpins"), { names: SKYN, pad })) } catch (e) { console.warn(e) }
    inp.value = m; inp.oninput = () => { m = +inp.value; set(); talk() }; chips.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { id = b.dataset.s; if (me.aim) me.aim(id); mark(); talk(); if (me.g) me.g.fit() });
    set(); mark(); talk(); if (me.g) me.g.fit(); if (me.aim) me.aim(id, true); else $("#ws").textContent = "이 기기에서는 3D 하늘이 열리지 않아 글로만 안내합니다"; $("#wg") && ($("#wg").onclick = async e => { const b = e.currentTarget; try { const on = await me.gyro(); b.textContent = on ? "손가락으로 보기" : "하늘에 대고 찾기"; if (on) say("휴대폰을 하늘로 들어 보세요", "화면에 보이는 별이 그 방향의 진짜 별입니다. 방향이 어긋나면 휴대폰을 8자로 몇 번 돌려 주세요. 밤에는 물가에서 떨어진 밝은 곳에서 봅니다.") } catch (x) { say("방향을 읽지 못했습니다", x === 1 ? "동작 센서를 허용해야 합니다. 손가락으로 끌어서 볼 수 있습니다." : "이 기기는 방향 센서를 쓸 수 없습니다. 손가락으로 끌어서 보세요.") } });
  }
}
function surface() { if (W && W.stop) W.stop(); W = null; document.body.classList.remove("deep"); if ($("#won").open) $("#won").close() }
const leave = () => { if (under !== null) history.back(); else location.hash = "" };
$("#won").addEventListener("keydown", e => { const g = W && W.g, d = { ArrowLeft: [.16, 0], ArrowRight: [-.16, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!g || !d || e.target.id === "wr") return; e.preventDefault(); g.aim = null; g.idle = 0; g.yaw += d[0]; g.pitch += d[1] });
$("#wclose").onclick = leave; $("#won").addEventListener("cancel", e => { e.preventDefault(); leave() });

let loading = false;
async function island() {
  if (model || loading) return; loading = true;
  try { const { mount } = await lib(); model = mount($("#sea"), $("#pins"), { onPick: i => { stopPlay(); card(i) }, pad: () => ({ t: $(".ttl").offsetHeight + 14, b: matchMedia("(max-height:480px) and (orientation:landscape)").matches ? 14 : $("#dock").offsetHeight + 6 }) }); const k = at; model.setDay(cur, ["in", "", "", "", "out"][mday], wxOf[mday] === "rain"); if (k >= 0) model.go(Math.min(k, cur.length - 1)); $("#isle").classList.add("gl") }
  catch (err) { console.warn(err); $("#isle").classList.add("nogl") }
}

function route() {
  const [h, n, w, k] = location.hash.slice(1).split("/"), v = ["home", "plan", "eat", "move", "prep", "say", "credits"].includes(h) ? h : "home";
  if ($("#dlg").open) $("#dlg").close();
  if (h === "dive" || h === "sky") { const first = !document.querySelector(".view.on"); if (first) show("home"); wonder(h, n); return }
  if (W) { const same = under === location.hash; under = null; surface(); if (same) { seen = location.hash; const a = $("#wow"); if (!a.hidden && v === "home") a.focus({ preventScroll: true }); return } }
  seen = location.hash; show(v, n, w, k);
}
let seen = null;
addEventListener("click", e => { const a = e.target.closest('a[href^="#dive"],a[href^="#sky"]'); if (a) under = location.hash }, true);
function show(v, n, w, k) {
  if (v === "plan") { if (DAYS[n]) day = +n; wx = ["sun", "rain", "alt"].includes(w) ? w : wxOf[day] || "sun"; plan() }
  if (v === "eat") { eday = DAYS[n] ? +n : trip ? -left : eday; eat() }
  document.querySelectorAll(".view").forEach(x => x.classList.toggle("on", x.id == "v-" + v)); document.body.classList.toggle("athome", v === "home");
  document.querySelectorAll("nav a").forEach(a => { const on = a.hash == "#" + v; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current") }); scrollTo(0, 0);
  if (v === "home") { ride(at < 0 ? -1 : Math.min(at, rides(mday).length - 1)); requestAnimationFrame(island) } else { stopPlay(); if (v === "plan" && k) $("#s" + k)?.scrollIntoView(); if ((v === "eat" || v === "move") && n && isNaN(n)) document.getElementById(n)?.scrollIntoView() }
}
let shown = nowCard(); addEventListener("hashchange", route); plan(); prog(); route();
setInterval(() => { const d = left, n = shown; today(); if (d !== left && trip) { day = mday = -left; ride(nowCard()) } else { mark(); if (at === n && !timer && nowCard() !== n && $("#v-home").classList.contains("on") && !$("#cards").contains(document.activeElement)) card(nowCard()) } shown = nowCard(); if (trip && $("#v-plan").classList.contains("on")) plan() }, 6e4);
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
