// NexTime 게임 코드 (레이스 · 마블 룰렛 · 배경음악) — 처음 게임을 열 때만 불러와 앱 코드 안에서 실행
(() => {
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;   // 폰에서 '동작 줄이기'를 켰으면 화면 흔들림 없음
/* 🎵 게임 배경음악: 직접 만든 칩튠 (Web Audio로 그때그때 합성 · 음원 파일 없음) · 🔊 버튼으로 끄고 켜기 · 무음 모드면 안 남 */
const BGM = (() => {
  let ac = null, out = null, timer = 0, song = null, step = 0, nextT = 0, owner = null, speed = 1, noiseBuf = null;
  const isOn = () => store.get("dangjik.bgm") !== "0";
  const ctx = () => { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch (e) {}   // 다른 음악은 안 끊고, 무음 스위치는 따름
      ac = new C(); out = ac.createGain(); out.gain.value = .45; out.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state === "suspended") ac.resume().catch(() => {}); return ac; };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const tone = (m, t, dur, type, vol) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(hz(m), t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .03); };
  const hit = (t, kind) => { const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf;
    f.type = kind === "hat" ? "highpass" : "lowpass"; f.frequency.value = kind === "hat" ? 7000 : 900; const v = kind === "hat" ? .12 : .4, d = kind === "hat" ? .04 : .12;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + .02);
    if (kind === "kick") { const o = ac.createOscillator(), k = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
      k.gain.setValueAtTime(.7, t); k.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(k); k.connect(out); o.start(t); o.stop(t + .17); } };
  // 곡: 코드 진행(근음) + 멜로디 패턴(코드 안 음 번호) — 16분음표 16칸이 한 마디
  const SONGS = {
    race: { bpm: 150, chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
      mel: [0, -1, 1, 2, -1, 1, 0, 2, 3, -1, 2, 1, 0, -1, 2, -1], lead: "square", bass: [0, -1, 0, 12, -1, 0, 12, -1, 0, -1, 0, 12, -1, 0, 12, 7] },
    marble: { bpm: 128, chords: [[62, 65, 69], [60, 64, 67], [58, 62, 65], [57, 61, 64]],
      mel: [2, -1, 1, -1, 0, 1, 2, -1, 3, 2, -1, 1, 0, -1, 1, 2], lead: "triangle", bass: [0, -1, -1, 0, 7, -1, 0, -1, 0, -1, -1, 0, 7, -1, 12, -1] } };
  const tick = () => {
    if (!song || !ac || (owner && !owner.isConnected)) return stop();
    const sp = 60 / (song.bpm * speed) / 4;
    while (nextT < ac.currentTime + .18) {
      const bar = Math.floor(step / 16) % song.chords.length, i = step % 16, ch = song.chords[bar], mi = song.mel[i], bi = song.bass[i];
      if (mi >= 0) tone(ch[mi % 3] + (mi >= 3 ? 12 : 0) + 12, nextT, sp * 1.6, song.lead, .16);
      if (bi >= 0) tone(ch[0] - 24 + bi, nextT, sp * 1.8, "triangle", .32);
      if (i % 4 === 0) hit(nextT, "kick"); if (i % 2 === 1) hit(nextT, "hat"); if (i === 4 || i === 12) hit(nextT, "snare");
      if (speed > 1 && i % 8 === 6) tone(ch[2] + 24, nextT, sp, "square", .08);   // 막판엔 반짝이 추가
      nextT += sp; step++; } };
  function start(name, el) { stop(); if (!isOn() || !ctx()) return; song = SONGS[name]; owner = el || null; step = 0; speed = 1; nextT = ac.currentTime + .05; tick(); timer = setInterval(tick, 40); }
  function stop() { clearInterval(timer); timer = 0; song = null; }
  function fast() { if (song && speed === 1) speed = 1.22; }
  function fanfare() { if (!isOn() || !ctx()) return; const t = ac.currentTime + .05; [72, 76, 79, 84].forEach((m, k) => tone(m, t + k * .11, .3, "square", .2)); tone(84, t + .5, .9, "triangle", .25); tone(48, t + .5, .9, "triangle", .3); }
  function toggle(name, el) { const on = !isOn(); store.set("dangjik.bgm", on ? "1" : "0"); if (on) start(name, el); else stop(); return on; }
  document.addEventListener("visibilitychange", () => { if (document.hidden && ac) ac.suspend().catch(() => {}); else if (ac && song) ac.resume().catch(() => {}); });
  return { start, stop, fast, fanfare, toggle, isOn };
})();
const bgmBtn = () => `<button class="rsnd" aria-label="배경음악">${BGM.isOn() ? "🔊" : "🔇"}</button>`;
function bgmWire(ov, name) { const b = ov.querySelector(".rsnd"); if (!b) return; b.addEventListener("click", (e) => { e.stopPropagation(); const on = BGM.toggle(name, ov); b.textContent = on ? "🔊" : "🔇"; toast(on ? "🔊 배경음악 켬 · 무음 모드면 안 들려요" : "🔇 배경음악 끔"); }); }
function startRace(opt) {
  opt = opt || {};
  const PL = opt.places || null;      // 🍽 가게 레이스: 1등 가게로 가요
  const names = PL ? PL.map(x => x.name) : (opt.names || PAY.names).slice(), n = names.length, amt = PL ? 0 : opt.amt != null ? +opt.amt : (+PAY.amt || 0), rule = PL ? "first" : opt.rule || PAY.rule, ratio = PL ? [100] : opt.ratio || getRatio(n);
  if (rule === "ratio" && ratio.reduce((a, b) => a + b, 0) !== 100) return toast("비율 합계를 100%로 맞춰 주세요");
  closeSheet(); const ov = document.createElement("div"); ov.className = "rov race";
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.random() * a.length | 0];
  const free = ANIMALS.filter(a => !names.some(nm => PAY.ani[nm] === a)).sort(() => Math.random() - .5);
  const THEMES = [{ k: "초원", bg: "#dff3d6", ln: "#cfe9c2", ln2: "#e6f6df", deco: ["🌳", "🌲", "🌼", "⛰️", "🌳"], sky: "#eaf7ff" },
    { k: "해변", bg: "#f8ebc8", ln: "#f3e0b0", ln2: "#fbf1d6", deco: ["🌴", "🌊", "⛱️", "🐚", "🌴"], sky: "#e3f4ff" },
    { k: "설원", bg: "#eef4fb", ln: "#dde9f6", ln2: "#f6f9fd", deco: ["⛄", "🌲", "❄️", "🏔️", "🌲"], sky: "#e9eef7" },
    { k: "밤길", bg: "#262b45", ln: "#2f355a", ln2: "#363d66", deco: ["🌙", "⭐", "🏮", "🌃", "⭐"], sky: "#151a30" }];
  const TH = pick(THEMES), L = Math.round(rnd(5200, 6800)), PX = 1;           // 전체 코스 길이(px) — 화면은 선두를 따라 움직임
  // 레인별 장애물: 허들(점프) · 물웅덩이(느려짐) · 가속판 · ❓아이템 상자(미사일·비행기·탱크·폭탄·번개·방패)
  const obs = names.map(() => { const o = []; for (let x = 450; x < L - 300; x += rnd(240, 480)) { const k = Math.random();
    o.push(k < .32 ? { t: "hurdle", x } : k < .5 ? { t: "mud", x, w: rnd(90, 150) } : k < .62 ? { t: "boost", x, w: 90 } : { t: "item", x }); } return o; });
  const rs = names.map((nm, i) => ({ nm, a: PL ? EMO(PL[i]) : PAY.ani[nm] || free.pop() || pick(ANIMALS), x: 0, v: 4, tv: 4, ev: 0, evt: "", st: 0, jump: 0, fin: 0, i, used: new Set() }));
  ov.innerHTML = `<div class="rbar"><button class="mx" aria-label="닫기">✕</button><b>🏁 ${PL ? "가게" : "동물"} 레이스 · ${TH.k}</b><span class="obs">${PL ? "1등 가게로 가요" : rule === "last" ? "꼴등이 다 내기" : rule === "first" ? "1등이 다 내기" : "등수별 비율"}${amt ? " · " + won(amt) : ""}</span>${bgmBtn()}<button class="rland" aria-label="가로로 보기">↻ 가로</button></div>
    <div class="rmini">${rs.map(r => `<b id="mm${r.i}">${r.a}</b>`).join("")}<i></i></div>
    <div class="rflash"></div><div class="rcount"></div>
    <div class="rstage" style="--bg:${TH.bg};--ln:${TH.ln};--ln2:${TH.ln2};--sky:${TH.sky};--lnc:${TH.k === "밤길" ? "#f1f1f1" : "#222"}">
      <div class="rsky"><div class="rdeco" id="rdeco"></div></div>
      <div class="lanes">${rs.map(r => `<div class="lane"><span class="ln">${esc(r.nm)}</span><div class="lt"><div class="lw" id="lw${r.i}" style="width:${L + 200}px">
        ${obs[r.i].map((o, k) => `<span class="ob ob-${o.t}" data-k="${k}">${o.t === "hurdle" ? "" : o.t === "item" ? "❓" : o.t === "boost" ? "⏩" : ""}</span>`).join("")}
        <span class="finl"></span>
        <span class="ani" id="ani${r.i}"><b class="veh"></b><em>${r.a}</em><small></small></span></div><span class="behind" id="bh${r.i}"></span></div><b class="lr" id="lr${r.i}"></b></div>`).join("")}</div>
    </div><div class="rres hidden"></div>`;
  document.body.appendChild(ov); lockBody();
  // 크기: 인원이 적을수록 크게 · 가로 보기(화면을 돌려서 넓게)
  let land = store.get("dangjik.raceLand") === "1";
  const fit = () => { const iw = innerWidth, ih = innerHeight;
    if (land && ih > iw) Object.assign(ov.style, { width: ih + "px", height: iw + "px", left: iw + "px", top: "0px", right: "auto", bottom: "auto", transform: "rotate(90deg)", transformOrigin: "0 0" });
    else Object.assign(ov.style, { width: "", height: "", left: "", top: "", right: "", bottom: "", transform: "", transformOrigin: "" });
    ov.classList.toggle("land", land && ih > iw);
    const H = (land && ih > iw ? iw : ih) - (land || ih < iw ? 120 : 190);
    ov.style.setProperty("--sc", Math.max(.6, Math.min(1.8, H / (n * 66))).toFixed(2)); LY = null; };
  ov.querySelector(".rland").addEventListener("click", () => { land = !land; store.set("dangjik.raceLand", land ? "1" : "0"); fit(); });
  addEventListener("resize", fit);
  const deco = ov.querySelector("#rdeco"); { let h = ""; for (let x = 0; x < L + 800; x += rnd(90, 200)) h += `<span style="left:${x}px;font-size:${rnd(18, 34) | 0}px">${pick(TH.deco)}</span>`; deco.innerHTML = h; deco.style.width = (L + 800) + "px"; }
  const flash = ov.querySelector(".rflash"), cnt = ov.querySelector(".rcount"), res = ov.querySelector(".rres"), lt0 = ov.querySelector(".lt");
  rs.forEach(r => { r.el = ov.querySelector("#ani" + r.i); r.lw = ov.querySelector("#lw" + r.i); r.bh = ov.querySelector("#bh" + r.i); r.mm = ov.querySelector("#mm" + r.i);
    r.lw.querySelectorAll(".ob").forEach(el => { obs[r.i][+el.dataset.k].el = el; }); r.fl = r.lw.querySelector(".finl"); });
  let zm = 1, zGoal = 1, focus = null, focusT = 0, shakeR = 0, slow = 1, finalSaid = false, photo = false;
  const stage = ov.querySelector(".rstage"), buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const cut = (r, now) => { focus = r; focusT = now + 1100; };
  const say = (t) => { flash.textContent = t; flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on"); };
  const order = []; let raf = 0, start = performance.now() + 2600, lead = null, lastSay = 0, done = false, cam = 0, lastF = performance.now();
  const shout = (now, t, pri) => { if (pri || now - lastSay > 1100) { say(t); lastSay = now; } };
  const close = () => { cancelAnimationFrame(raf); removeEventListener("resize", fit); BGM.stop(); ov.remove(); unlockBody(); };
  bgmWire(ov, "race"); BGM.start("race", ov);
  ov.querySelector(".mx").addEventListener("click", close);
  const share = (rank) => !amt ? 0 : rule === "last" ? (rank === n ? amt : 0) : rule === "first" ? (rank === 1 ? amt : 0) : Math.round(amt * ratio[rank - 1] / 100 / 10) * 10;
  const finishUp = () => { done = true; const ord = order.slice(); BGM.stop(); BGM.fanfare();
    if (PL) { const w = PL[names.indexOf(ord[0].nm)]; res.classList.remove("hidden");
      res.innerHTML = `<div class="rw-k">🏁 1등! 오늘은 여기</div><div class="rw-n">${EMO(w)} ${esc(w.name)}</div><div class="rw-s">${esc(w.cat)} · 걸어서 ${walkMin(w.dist)}분</div>
        <div class="rlist ${n > 6 ? "many" : ""}">${ord.map((r, i) => `<div class="${i === 0 ? "pay" : ""}"><span>${i + 1}등</span><em>${r.a}</em><b>${esc(r.nm)}</b><i></i></div>`).join("")}</div>
        <div class="mc-a"><button class="btn" data-rwev="1">📅 일정에 넣기</button><button class="btn ghost" data-rwmap="1">🧭 길 안내</button></div>
        <div class="mc-a"><button class="btn ghost" data-rwmeet="1">👥 같이 먹을 사람</button><button class="btn ghost" data-ragain="1">🏁 다시</button></div>`;
      res.querySelector("[data-rwev]").addEventListener("click", () => { close(); setTimeout(() => placeEvent(w.id, new Date().getHours() < 15 ? "lunch" : "dinner"), 80); });
      res.querySelector("[data-rwmap]").addEventListener("click", () => { close(); setTimeout(() => openMap([w], w.id, w.name), 80); });
      res.querySelector("[data-rwmeet]").addEventListener("click", () => { close(); setTimeout(() => openMeetForm(w.id), 80); });
      res.querySelector("[data-ragain]").addEventListener("click", () => { close(); setTimeout(() => startRace(opt), 80); });
      if (opt.meet) { const box = document.createElement("div"); box.className = "mc-a";
        box.innerHTML = `${opt.host ? `<button class="btn" data-rwfix="1">📍 ${esc(w.name)}로 확정</button>` : ""}<button class="btn ghost" data-rwchat="1">💬 채팅방으로</button>`; res.appendChild(box);
        const back = () => { close(); setTimeout(() => openChat(opt.meet), 120); };
        box.querySelector("[data-rwchat]").addEventListener("click", back);
        const fx = box.querySelector("[data-rwfix]"); if (fx) fx.addEventListener("click", async () => { const r = await sx("nt_meet_place", { p_meet: opt.meet, p_place_id: w.id, p_place_name: w.name, p_place_cat: w.cat, p_emo: EMO(w) }); if (r) { toast("가게를 확정했어요"); await loadMeets(true); back(); } }); }
      return; }
    let amts = ord.map((_, i) => share(i + 1)); if (amt && rule === "ratio") amts[n - 1] += amt - amts.reduce((a, b) => a + b, 0);
    res.classList.remove("hidden");
    const payer = rule === "last" ? ord[n - 1] : rule === "first" ? ord[0] : null;
    res.innerHTML = `<div class="rw-k">${payer ? "오늘 계산은" : "등수별 계산"}</div>${payer ? `<div class="rw-n">${payer.a} ${esc(payer.nm)}${amt ? ` · ${won(amt)}` : ""}</div>` : ""}
      <div class="rlist ${n > 6 ? "many" : ""}">${ord.map((r, i) => `<div class="${r === payer || (!payer && amts[i]) ? "pay" : ""}"><span>${i + 1 === n ? "꼴등" : i + 1 + "등"}</span><em>${r.a}</em><b>${esc(r.nm)}</b><i>${amt ? won(amts[i]) : ""}</i></div>`).join("")}</div>
      <div class="mc-a"><button class="btn" data-ragain="1">🏁 새 코스로 다시</button><button class="btn ghost" data-rclose="1">닫기</button></div>`;
    { const rl = res.querySelector(".rlist"); if (rl && rule === "last") requestAnimationFrame(() => { rl.scrollTop = rl.scrollHeight; }); }   // 꼴등(내는 사람)이 목록 밖에 숨지 않게
    if (opt.onDone) { const ra = res.querySelector("[data-ragain]"); ra.textContent = "💬 채팅방으로"; ra.addEventListener("click", () => { close(); opt.back && opt.back(); }); res.querySelector("[data-rclose]").addEventListener("click", close);
      opt.onDone(ord.map(r => r.nm), amts); return; }
    res.querySelector("[data-ragain]").addEventListener("click", () => { close(); setTimeout(startRace, 80); });
    res.querySelector("[data-rclose]").addEventListener("click", close); };
  /* ---- 무기·탈것 ---- */
  const projs = [], bombs = [], fx = [];
  const laneY = () => rs.map(r => { let el = r.lw.parentElement, x = 0, y = el.offsetHeight / 2; while (el && el !== stage) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { y, x0: x }; });   // 화면을 돌려도 맞게
  let LY = null;
  const fxEl = (cls, txt, x, y, life) => { const e = document.createElement("span"); e.className = cls; e.textContent = txt; e.style.left = x + "px"; e.style.top = y + "px"; stage.appendChild(e); fx.push({ e, end: performance.now() + life }); return e; };
  const hit = (r, now, by, how) => {
    if (r.ride) return shout(now, `${r.a} ${r.nm} ${r.ride.k === "fly" ? "공중이라 빗나감!" : "탱크라 끄떡없음!"}`, true);
    if (r.shield > now) { r.shield = 0; r.evt = "🛡"; return shout(now, `${r.a} ${r.nm} 방패로 막음!`, true); }
    r.st = now + rnd(1000, 1500); r.evt = "😵"; r.x = Math.max(0, r.x - rnd(40, 90)); r.v = 0;
    shout(now, by ? `${by.a} ${by.nm} ${how} → ${r.a} ${r.nm} 명중!` : `${r.a} ${r.nm} ${how}!`, true); shakeR = 13; buzz([30, 30, 60]); cut(r, now); };
  const aimAhead = (r) => rs.filter(o => o !== r && !o.fin && o.x > r.x).sort((a, b) => a.x - b.x)[0] || rs.filter(o => o !== r && !o.fin).sort((a, b) => b.x - a.x)[0];
  const fire = (r, now, kind, tgt) => { const t = tgt || aimAhead(r); if (!t) return;
    const el = document.createElement("span"); el.className = "rproj" + (kind === "shell" ? " shell" : kind === "sam" ? " sam" : ""); el.textContent = kind === "shell" ? "●" : kind === "sam" ? "🎯" : "🚀"; stage.appendChild(el);
    projs.push({ el, from: r, to: t, sx: r.x, t0: now, dur: kind === "shell" ? 450 : rnd(700, 950), kind, puff: 0 }); focus = t; focusT = now + 1500;   // 맞는 쪽으로 카메라
    shout(now, kind === "shell" ? `${r.a} ${r.nm} 탱크 포격!` : kind === "sam" ? `${r.a} ${r.nm} 요격 미사일! 🎯 ${t.a} ${t.nm}의 ${t.ride ? t.ride.n : "탈것"}` : `${r.a} ${r.nm} 미사일 발사! 🎯 ${t.a} ${t.nm}`, true); buzz(25); };
  // 🎯 요격: 탈것 탄 사람을 노려 떨어뜨림 (방패가 있으면 막힘)
  const shootDown = (t, now, by) => { if (t.shield > now) { t.shield = 0; t.evt = "🛡"; return shout(now, `${t.a} ${t.nm} 방패로 요격 막음!`, true); }
    if (!t.ride) return hit(t, now, by, "요격 미사일");
    const n = t.ride.n; t.ride = null; const vh = t.el.querySelector(".veh"); vh.className = "veh"; vh.textContent = "";
    t.st = now + rnd(900, 1300); t.v = 0; t.x = Math.max(0, t.x - rnd(30, 70)); t.evt = "💥";
    shout(now, `${by.a} ${by.nm} 요격 성공! ${t.a} ${t.nm} ${n} ${n === "탱크" ? "파괴" : "격추"} 💥`, true); shakeR = 14; buzz([40, 30, 70]); cut(t, now); };
  const riders = (r) => rs.filter(o => o !== r && !o.fin && o.ride).sort((a, b) => b.x - a.x);
  const ride = (r, now) => { const v = pick([{ e: "✈️", n: "비행기", k: "fly", sp: [15, 19], d: [1300, 2000] }, { e: "🚀", n: "로켓", k: "fly", sp: [19, 24], d: [900, 1300] },
      { e: "🚁", n: "헬기", k: "fly", sp: [13, 16], d: [1600, 2300] }, { e: "🛸", n: "UFO", k: "fly", sp: [14, 20], d: [1300, 1900] }, { e: "", n: "탱크", k: "tank", sp: [8.5, 10], d: [2200, 3000] }]);
    r.ride = { ...v, until: now + rnd(...v.d), tv: rnd(...v.sp), rank0: rankOf(r), shot: v.k === "tank" ? now + 700 : 0 };
    r.el.querySelector(".veh").className = "veh " + (v.k === "tank" ? "tank" : "v-" + v.n); r.el.querySelector(".veh").textContent = v.e;
    shout(now, `${r.a} ${r.nm} ${v.n} 탑승!`, true); cut(r, now); buzz(20); };
  const rankOf = (r) => 1 + rs.filter(o => o !== r && (o.fin || o.x > r.x)).length;
  const behind = (r) => rs.filter(o => o !== r && !o.fin && o.x < r.x).sort((a, b) => b.x - a.x)[0];   // 바로 뒤 사람
  const trap = (r, now, e, what) => { const t = behind(r) || aimAhead(r); if (!t) return false;           // 함정은 그 사람 레인 앞에 던짐 (레인이 사람마다 따로라)
    bombs.push({ x: t.x + rnd(50, 110), i: t.i, by: r, el: null, e }); r.evt = e; shout(now, `${r.a} ${r.nm} ${what}!`); return true; };
  const useItem = (r, now) => { const k = Math.random(), air = riders(r), alive = rs.filter(o => !o.fin);
    if (air.length && Math.random() < .55) fire(r, now, "sam", air[0]);        // 누가 탈것을 타고 있으면 요격 우선
    else if (alive.length > 2 && rankOf(r) === alive.length && Math.random() < .45) {   // 🔥 꼴찌만: 역전 부스터
      r.tv = 17; r.ev = now + 1500; r.st = 0; r.evt = "🔥"; r.boostT = now + 1500; shout(now, `🔥 꼴찌 ${r.nm} 역전 부스터!`, true); buzz([20, 20, 20]); cut(r, now); }
    else if (k < .2) fire(r, now, "missile");
    else if (k < .38) ride(r, now);
    else if (k < .48) { if (!trap(r, now, "💣", "폭탄 투척")) fire(r, now, "missile"); }
    else if (k < .58) { if (!trap(r, now, "🍌", "바나나 껍질")) fire(r, now, "missile"); }
    else if (k < .67) { const t = rs.filter(o => o !== r && !o.fin && o.x > r.x).sort((a, b) => a.x - b.x)[0];   // 🧲 바로 앞 사람과 자리 바꾸기
      if (!t || t.ride || t.shield > now) { if (t && t.shield > now) { t.shield = 0; t.evt = "🛡"; return shout(now, `🛡 ${t.nm} 자석 튕겨냄!`, true); } return fire(r, now, "missile"); }
      LY = laneY(); fxEl("rboom", "🧲", LY[t.i].x0 + (t.x - cam) * zm, LY[t.i].y, 700); fxEl("rboom", "🧲", LY[r.i].x0 + (r.x - cam) * zm, LY[r.i].y, 700);
      [r.x, t.x] = [t.x, r.x]; t.v *= .3; t.evt = "🧲"; r.evt = "🧲"; shout(now, `🧲 ${r.nm} ↔ ${t.nm} 자석!`, true); buzz(40); }
    else if (k < .76) { const vs = rs.filter(o => o !== r && !o.fin && o.x < r.x && r.x - o.x < 420 && !o.ride);   // 💨 연막: 뒤따라오는 사람들 느려짐
      if (!vs.length) return fire(r, now, "missile"); LY = laneY();
      vs.forEach(o => { if (o.shield > now) return; o.tv = .9; o.ev = now + 1300; o.evt = "💨"; fxEl("rsmoke", "💨", LY[o.i].x0 + (o.x - cam) * zm + 30, LY[o.i].y, 1400); });
      r.evt = "💨"; shout(now, `💨 ${r.nm} 연막! 뒤 ${vs.length}명 느려짐`, true); }
    else if (k < .82) { const vs = rs.filter(o => o !== r && !o.fin); vs.forEach(o => { if (!o.ride && !(o.shield > now)) { o.st = now + rnd(600, 900); o.evt = "⚡"; } }); stage.classList.add("bolt"); setTimeout(() => stage.classList.remove("bolt"), 380);
      shout(now, `${r.a} ${r.nm} 번개! 모두 감전 ⚡`, true); shakeR = 10; buzz([40, 20, 40]); }
    else { r.shield = now + 6000; r.evt = "🛡"; shout(now, `${r.a} ${r.nm} 방패 장착 🛡 (공격 1번 막음)`); } };
  const zap = (from, to) => { const f = document.createElement("span"); f.className = "zap"; f.textContent = pick(["💥", "⚡", "🥊", "🪨"]);
    const a = from.el.getBoundingClientRect(), b = to.el.getBoundingClientRect(), st = ov.getBoundingClientRect();
    f.style.left = (a.left - st.left + 10) + "px"; f.style.top = (a.top - st.top) + "px"; ov.appendChild(f);
    requestAnimationFrame(() => { f.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(1.4)`; }); setTimeout(() => f.remove(), 600); };
  const loop = (now) => { if (!ov.isConnected) return;
    const dt = Math.min(2.5, (now - lastF) / 16.67); lastF = now;
    const left = Math.ceil((start - now) / 800); cnt.textContent = now < start ? (left > 0 ? left : "") : now < start + 600 ? "출발!" : ""; cnt.classList.toggle("on", now < start + 600);
    if (now >= start && !done) {
      const run = rs.filter(r => !r.fin);
      for (const r of run) {
        if (now > r.ev && now > r.st) { r.evt = ""; r.ev = now + rnd(350, 1300); r.tv = rnd(1.8, 8.5);       // 속도는 완전 무작위
          const k = Math.random();
          if (k < .05) { r.evt = "🔥"; r.tv = 13; r.ev = now + 700; shout(now, `${r.a} ${r.nm} 폭주!`); }
          else if (k < .09 && r.x > 300) { r.evt = "💤"; r.tv = .6; r.ev = now + 900; shout(now, `${r.a} ${r.nm} 졸음…`); }
          else if (k < .12 && run.length > 1 && !r.ride) { r.evt = "😈"; fire(r, now, "missile"); } }
        if (r.ride && now > r.ride.until) { const g = r.ride.rank0 - rankOf(r); shout(now, g > 0 ? `${r.a} ${r.nm} ${r.ride.n}로 ${g}명 추월! 역전!` : `${r.a} ${r.nm} 착지`, g > 0); r.ride = null; r.el.querySelector(".veh").className = "veh"; r.el.querySelector(".veh").textContent = ""; r.tv = rnd(3, 7); }
        if (r.ride) { r.st = 0; r.v += (r.ride.tv - r.v) * .12; if (r.ride.k === "tank" && r.ride.shot && now > r.ride.shot) { r.ride.shot = Math.random() < .6 ? now + 1100 : 0; fire(r, now, "shell"); } }
        else {
        for (const bm of bombs) if (!bm.boom && bm.i === r.i && r !== bm.by && r.x > bm.x - 10 && r.x < bm.x + 20) { bm.boom = 1;
          if (bm.e !== "🍌") hit(r, now, bm.by, "폭탄 쾅");
          else if (r.shield > now) { r.shield = 0; r.evt = "🛡"; shout(now, `${r.a} ${r.nm} 방패로 바나나 피함!`); }
          else { r.st = now + 800; r.v = 0; r.evt = "🍌"; r.spin = now + 800; shout(now, `🍌 ${r.nm} 미끄덩!`, true); buzz(30); } }
        if (now < r.st) { r.v *= .8; }                                                      // 기절·넘어짐
        else { let tv = r.tv;
          for (const o of obs[r.i]) {
            if (o.t === "mud" && r.x > o.x && r.x < o.x + o.w) { tv = Math.min(tv, 1.6); if (!r.used.has(o)) { r.used.add(o); r.evt = "💦"; } }
            if (o.t === "boost" && r.x > o.x && r.x < o.x + o.w && !r.used.has(o)) { r.used.add(o); r.tv = 12; r.ev = now + 600; r.evt = "⏩"; }
            if (o.t === "item" && !r.used.has(o) && r.x > o.x - 6 && r.x < o.x + 24) { r.used.add(o); o.el.classList.add("got"); useItem(r, now); }
            if (o.t === "hurdle" && !r.used.has(o) && r.x > o.x - 34 && r.x < o.x) { r.used.add(o);
              if (Math.random() < .82) r.jump = now; else { r.st = now + 850; r.evt = "💥"; r.x = o.x - 30; shout(now, `${r.a} ${r.nm} 허들에 걸림!`); shakeR = 7; buzz(30); cut(r, now); } } }
          r.v += (tv - r.v) * .14; } }
        r.x = Math.min(L, r.x + r.v * dt * slow);
        if (r.x >= L) { r.fin = order.length + 1; order.push(r); r.evt = ""; ov.querySelector("#lr" + r.i).textContent = r.fin === 1 ? "🥇" : r.fin === 2 ? "🥈" : r.fin === 3 ? "🥉" : r.fin + "등"; if (r.fin === 1) shout(now, `${r.a} ${r.nm} 1등!`, true);
          if (r.fin === 1 && !done && (PL || rule === "first")) { done = true;            // 1등만 정하면 되는 판은 1등 들어오는 순간 끝 (나머지는 지금 위치 순)
            rs.filter(o => !o.fin).sort((a, b) => b.x - a.x).forEach(o => { o.fin = order.length + 1; order.push(o); ov.querySelector("#lr" + o.i).textContent = o.fin + "등"; }); setTimeout(finishUp, 900); } }
      }
      const ld = rs.filter(r => !r.fin).sort((a, b) => b.x - a.x)[0];
      if (ld && !finalSaid && ld.x > L * .85) { finalSaid = true; shout(now, "🏁 마지막 직선!", true); stage.classList.add("final"); BGM.fast(); }
      // 사진 판독: 승부가 갈리는 두 마리가 결승 직전에 붙어 있으면 슬로모션
      const alive = rs.filter(r => !r.fin).sort((a, b) => b.x - a.x), key2 = rule === "last" ? alive.slice(-2) : alive.slice(0, 2);
      const close2 = key2.length === 2 && Math.abs(key2[0].x - key2[1].x) < 70 && Math.max(key2[0].x, key2[1].x) > L - 260 && (rule !== "last" || alive.length === 2);
      if (close2 && !photo) { photo = true; shout(now, "📸 사진 판독 접전!", true); stage.classList.add("slowmo"); buzz([20, 40, 20]); }
      if (!close2 && photo) { photo = false; stage.classList.remove("slowmo"); }
      slow += ((photo ? .3 : 1) - slow) * .15;
      if (ld && !order.length && lead && ld !== lead && ld.x > 400) shout(now, `선두 교체! ${ld.a} ${ld.nm}`);
      if (ld) lead = ld;
      const remain = rs.filter(r => !r.fin);
      if (remain.length === 1 && n > 1) { const r = remain[0]; r.fin = n; order.push(r); ov.querySelector("#lr" + r.i).textContent = "꼴등"; shout(now, `${r.a} ${r.nm} 꼴등…`, true); done = true; setTimeout(finishUp, 900); }
    }
    // 화면: 달리는 무리 전체가 보이게 따라가며 확대·축소 (코스 전체는 화면보다 훨씬 김)
    // 중계 카메라: 승부가 걸린 무리(꼴등 내기면 뒤쪽, 아니면 앞쪽)를 크게, 사건이 나면 그쪽으로 잠깐 컷
    const vw = lt0.clientWidth, runs = rs.filter(r => !r.fin).sort((a, b) => b.x - a.x);
    let grp = runs.length ? runs : rs.slice();
    if (grp.length > 2) grp = rule === "last" && !PL ? grp.slice(-Math.min(3, grp.length)) : grp.slice(0, Math.min(3, grp.length));   // 1등 뽑기면 선두 무리, 꼴등 뽑기면 꼴찌 무리만 크게
    const key = grp.length ? (rule === "last" && !PL ? grp.reduce((a, r) => r.x < a.x ? r : a) : grp.reduce((a, r) => r.x > a.x ? r : a)) : null;   // 승부가 걸린 한 명(선두 또는 꼴찌)은 늘 화면 안
    if (focus && now < focusT) {                         // 사건은 '컷' 대신 화면을 넓혀 같이 보여줌 (승부 무리와 같이 담길 때만)
      const g2 = grp.concat(focus), x2 = g2.map(r => r.x);
      if (!grp.includes(focus) && (Math.max(...x2) - Math.min(...x2) + 140) * .55 <= vw - 80) grp = g2; } else focus = null;
    const xsR = grp.map(r => r.x), lo = Math.min(...xsR), hi = Math.max(...xsR);
    // 어지럽지 않게: 확대 정도는 0.1 단위로만 · 넓힐 땐 바로, 좁힐 땐 많이 달라졌을 때만 · 아주 천천히 · 이동도 한 번에 조금씩
    const zRaw = Math.max(.55, Math.min(1, (vw - 80) / (hi - lo + 140)));
    if (zRaw < zGoal - .02 || zRaw > zGoal + .15) zGoal = Math.max(.55, Math.min(1, Math.floor(zRaw * 10) / 10));
    zm += (zGoal - zm) * (zGoal < zm ? .05 : .025);      // 넓힐 땐 조금 빨리, 당길 땐 천천히
    const ct = Math.max(-20, Math.min(L + 60 - vw / zm, (lo + hi) / 2 - vw / zm / 2 + 30 / zm)), dc = (ct - cam) * .08, mx = vw / zm * .025;
    cam += Math.max(-mx, Math.min(mx, dc));
    if (key) { const a = key.x - 70 / zm, b = key.x + 90 / zm - vw / zm; if (cam > a) cam = a; else if (cam < b) cam = b; }   // 그래도 벗어나려 하면 그만큼만 밀어줌
    shakeR = Math.min(shakeR, CALM ? 0 : 4) * .85; stage.style.transform = shakeR > .4 ? `translate(${(shakeR * Math.sin(now / 45)).toFixed(1)}px, ${(shakeR * .6 * Math.cos(now / 60)).toFixed(1)}px)` : "";
    const P = (x) => (x - cam) * zm;
    rs.forEach(r => { for (const o of obs[r.i]) { const px = P(o.x); if (px < -200 || px > vw + 50) { o.el.style.display = "none"; continue; } o.el.style.display = ""; o.el.style.transform = `translate(${px}px,-50%)`; if (o.w) o.el.style.width = o.w * zm + "px"; }
      r.fl.style.transform = `translateX(${P(L)}px)`;
      const fly = r.ride && r.ride.k === "fly", jy = fly ? -26 + Math.sin(now / 160) * 4 : r.jump && now - r.jump < 420 ? -Math.sin((now - r.jump) / 420 * Math.PI) * 30 : 0, run = !r.fin && now >= start && now > r.st;
      r.el.classList.toggle("riding", !!r.ride); r.el.classList.toggle("flying", !!fly); r.el.classList.toggle("shielded", r.shield > now); r.el.classList.toggle("spin", r.spin > now);
      r.ph = (r.ph || 0) + (run ? r.v * .09 * dt * slow : 0); const bob = run ? -Math.abs(Math.sin(r.ph)) * Math.min(7, 2 + r.v * .6) : 0;
      r.el.style.transform = `translate(${P(r.x) - 14}px, calc(-50% + ${jy + bob}px)) rotate(${run ? Math.min(14, r.v * 1.4) * -1 : 0}deg)`;
      r.el.classList.toggle("fast", run && r.v > 7); r.el.querySelector("small").textContent = r.evt;
      r.el.classList.toggle("boost", r.evt === "🔥" || r.evt === "⏩" || r.evt === "😈" || r.boostT > now); r.el.classList.toggle("fall", now < r.st);
      const px0 = P(r.x), gap = Math.round(px0 < 0 ? -px0 / zm / 10 : (px0 - vw + 20) / zm / 10);
      r.bh.textContent = !r.fin && px0 < 0 ? `◀ ${gap}m` : !r.fin && px0 > vw - 20 ? `${gap}m ▶` : ""; r.bh.classList.toggle("ahead", px0 > vw - 20);
      r.lt = r.lt || r.lw.parentElement; r.lt.style.backgroundPositionX = `${-cam * zm}px`; r.lt.style.backgroundSize = `${80 * zm}px 100%`; r.mm.style.left = `${r.x / L * 100}%`; });
    deco.style.transform = `translateX(${-cam * zm * .5}px)`;
    // 미사일·포탄·폭탄·연기 그리기
    if (projs.length || bombs.length || fx.length) { LY = LY && Math.random() > .05 ? LY : laneY();
      for (let k = projs.length - 1; k >= 0; k--) { const p = projs[k], q = Math.min(1, (now - p.t0) / p.dur), e = q * q * (3 - 2 * q);
        const wx = p.sx + (p.to.x - p.sx) * e, ya = LY[p.from.i].y, yb = LY[p.to.i].y, yy = ya + (yb - ya) * e - Math.sin(q * Math.PI) * (p.kind === "shell" ? 18 : 60);
        const sx = LY[p.to.i].x0 + P(wx), ang = Math.atan2((yb - ya) - Math.cos(q * Math.PI) * (p.kind === "shell" ? 18 : 60) * Math.PI, (p.to.x - p.sx) * zm + 1) * 57.3;
        p.el.style.transform = `translate(${sx}px, ${yy}px) translate(-50%,-50%) rotate(${p.kind === "shell" ? 0 : ang - 45}deg)`;
        if (p.kind !== "shell" && now - p.puff > 45) { p.puff = now; fxEl("rpuff", "", sx - 8, yy, 600); }
        if (q >= 1) { p.el.remove(); projs.splice(k, 1); fxEl("rboom", "💥", sx, yy, 650); if (!p.to.fin) p.kind === "sam" ? shootDown(p.to, now, p.from) : hit(p.to, now, p.from, p.kind === "shell" ? "포탄" : "미사일"); } }
      for (const bm of bombs) { if (!bm.el) { bm.el = document.createElement("span"); bm.el.className = "rbomb"; bm.el.textContent = bm.e || "💣"; stage.appendChild(bm.el); }
        if (bm.boom === 1) { bm.boom = 2; if (bm.e !== "🍌") fxEl("rboom", "💥", LY[bm.i].x0 + P(bm.x), LY[bm.i].y, 650); bm.el.remove(); }
        else if (!bm.boom) bm.el.style.transform = `translate(${LY[bm.i].x0 + P(bm.x)}px, ${LY[bm.i].y}px) translate(-50%,-30%)`; }
      for (let k = fx.length - 1; k >= 0; k--) if (now > fx[k].end) { fx[k].e.remove(); fx.splice(k, 1); } }
    raf = requestAnimationFrame(loop); };
  fit(); raf = requestAnimationFrame(loop);
}

function openRoulette(ids, opt) {
  opt = opt || {};
  const xs = opt.people ? opt.people.map((n, i) => ({ id: "pp" + i, name: n, cat: "", k: "person", emo: ["🙋", "🙆", "🙋‍♂️", "💁", "🙌", "🤸", "🕺", "💃"][i % 8], dist: 0 })) : (ids || CANDS).map(placeById).filter(Boolean);
  if (xs.length < 2) return toast(opt.people ? "2명 이상이어야 해요" : "후보를 2곳 이상 담아 주세요");
  const last = opt.last != null ? !!opt.last : store.get("dangjik.rlast") === "1";        // 꼴등 당첨 모드
  const NUM = (x) => opt.people ? 1 : Math.max(1, Math.min(5, CANDN[x.id] || 1));
  closeSheet(); const ov = document.createElement("div"); ov.className = "rov";
  ov.innerHTML = `<div class="rbar"><button class="mx" aria-label="닫기">✕</button><b>🎱 마블 룰렛</b><span class="obs" id="rMap"></span>${bgmBtn()}</div>
    <canvas class="rcv"></canvas><div class="rrank"></div><div class="rtrack"><i class="rt-f"></i></div><div class="rflash"></div><div class="rcount"></div><div class="rres hidden"></div>`;
  document.body.appendChild(ov); lockBody();
  const cv = ov.querySelector(".rcv"), g = cv.getContext("2d"), rank = ov.querySelector(".rrank"), res = ov.querySelector(".rres"), cnt = ov.querySelector(".rcount"), track = ov.querySelector(".rtrack"), flash = ov.querySelector(".rflash");
  let leaderId = null, flashT = 0;
  const say = (t, c) => { flash.textContent = t; flash.style.setProperty("--c", c || "#e4002b"); flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on"); };
  let W = 0, VHh = 0; const dpr = Math.min(2, devicePixelRatio || 1);
  { const r = cv.getBoundingClientRect(); W = r.width; VHh = r.height; cv.width = W * dpr; cv.height = VHh * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  const MR = 10, rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.random() * a.length | 0];
  /* ---------- 맵: 구간을 무작위로 쌓아서 매번 다른 판 ---------- */
  const pegs = [], segs = [], bars = [], bumps = [], boosts = [], portals = [], names = [], holes = [], sliders = [], tramps = [], mines = [], cannons = [], fans = [], lasers = [], bolts = [];
  let grav = .2, gravT = 0, whiteA = 0, nextEv = 0, turbo = null;
  const THEMES = [["#fff4f5", "#ffd9e1", "#e9b3bd", "#e4002b"], ["#eef6ff", "#cfe3ff", "#9dbbe6", "#2563eb"], ["#f1fbf4", "#cdeed8", "#94cfa8", "#059669"], ["#fff8e6", "#ffe7a8", "#e7c46d", "#d97706"], ["#f5f0ff", "#ddd0ff", "#b9a6ee", "#7c3aed"], ["#141a2e", "#273056", "#4a5590", "#f472b6"]];
  const TH = pick(THEMES), dark = TH === THEMES[5];
  const SEC = {
    "핀볼": (y, h) => { const gap = rnd(44, 56), dens = rnd(.78, .95); for (let yy = y + 20, row = 0; yy < y + h - 10; yy += gap, row++) for (let x = 22 + (row % 2 ? gap / 2 : 0); x < W - 14; x += gap) if (Math.random() < dens) pegs.push({ x, y: yy, r: 5 }); },
    "지그재그": (y, h) => { const n = Math.max(2, Math.floor(h / 120)); for (let k = 0; k < n; k++) { const yy = y + 40 + k * (h - 60) / n, L = k % 2 === 0, len = W * rnd(.6, .7), dy = Math.min(len * rnd(.2, .28), y + h - 30 - yy, (h - 60) / n - 2 * MR - 18);
      L ? segs.push({ ax: 0, ay: yy, bx: len, by: yy + dy, e: .25 }) : segs.push({ ax: W, ay: yy, bx: W - len, by: yy + dy, e: .25 }); } },
    "풍차": (y, h) => { const n = Math.round(rnd(4, 7)); for (let k = 0; k < n; k++) bars.push({ x: rnd(W * .18, W * .82), y: y + 40 + (h - 80) * k / n + rnd(-20, 20), len: rnd(34, 62), a: rnd(0, 6.28), w: rnd(.025, .06) * (Math.random() < .5 ? -1 : 1) }); for (let k = 0; k < 10; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(y + 20, y + h - 20), r: 4 }); },
    "범퍼": (y, h) => { const n = Math.round(rnd(6, 10)); for (let k = 0; k < n; k++) bumps.push({ x: rnd(30, W - 30), y: y + 30 + (h - 60) * k / n + rnd(-25, 25), r: rnd(13, 21), f: 0 }); },
    "깔때기": (y, h) => { const gp = rnd(28, 40), cx = rnd(W * .35, W * .65); segs.push({ ax: 0, ay: y + 30, bx: cx - gp, by: y + h * .55, e: .3 }); segs.push({ ax: W, ay: y + 30, bx: cx + gp, by: y + h * .55, e: .3 });
      for (let x = 30; x < W - 20; x += 46) pegs.push({ x: x + rnd(-6, 6), y: y + h * .8, r: 5 }); },
    "가속": (y, h) => { for (let k = 0; k < 3; k++) boosts.push({ x: rnd(10, W * .55), y: y + 30 + k * (h - 60) / 3, w: rnd(W * .3, W * .45), h: 26, dx: Math.random() < .5 ? -1 : 1 }); for (let k = 0; k < 14; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(y + 10, y + h - 10), r: 5 }); },
    "블랙홀": (y, h) => { holes.push({ x: rnd(W * .3, W * .7), y: y + h * .45, r: 95, a: 0 }); for (let k = 0; k < 12; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(y + 10, y + h - 10), r: 4 }); },
    "슬라이더": (y, h) => { const n = Math.max(2, Math.floor(h / 120)); for (let k = 0; k < n; k++) sliders.push({ y: y + 50 + k * (h - 70) / n, w: rnd(W * .3, W * .45), ph: rnd(0, 6.28), sp: rnd(.02, .04), x: 0 }); },
    "트램펄린": (y, h) => { for (let k = 0; k < 4; k++) tramps.push({ x: rnd(20, W - 90), y: y + 60 + k * (h - 90) / 4, w: rnd(55, 80), f: 0 }); for (let k = 0; k < 10; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(y + 10, y + h - 10), r: 5 }); },
    "지뢰밭": (y, h) => { const n = Math.round(rnd(4, 7)); for (let k = 0; k < n; k++) mines.push({ x: rnd(30, W - 30), y: y + 40 + (h - 80) * k / n + rnd(-20, 20), r: 11, live: 1, t: rnd(0, 6) }); for (let k = 0; k < 10; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(y + 10, y + h - 10), r: 4 }); },
    "대포": (y, h) => { const R = Math.random() < .5, cy = y + h * .45; cannons.push({ x: R ? W - 22 : 22, y: cy, dir: R ? -1 : 1, f: 0 }); segs.push({ ax: R ? 0 : W, ay: y + 30, bx: R ? W - 40 : 40, by: cy - 14, e: .2 });
      for (let k = 0; k < 12; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(cy + 50, y + h - 10), r: 5 }); },
    "선풍기": (y, h) => { fans.push({ x: rnd(10, W * .45), y: y + h * .35, w: rnd(W * .4, W * .5), h: h * .45, ph: rnd(0, 6.28) }); for (let k = 0; k < 12; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(y + 10, y + h - 10), r: 5 }); },
    "레이저": (y, h) => { const n = 2; for (let k = 0; k < n; k++) lasers.push({ y: y + 80 + k * (h - 120) / n, ph: rnd(0, 6.28), sp: rnd(.025, .04), on: 0 }); for (let k = 0; k < 14; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(y + 10, y + h - 10), r: 5 }); },
    "워프": (y, h) => { for (let k = 0; k < 14; k++) pegs.push({ x: rnd(16, W - 16), y: rnd(y + 10, y + h - 10), r: 5 }); portals.push({ x: rnd(40, W - 40), y: y + h * .35, r: 18, ty: null }); },
  };
  let y = 120; const nsec = Math.round(rnd(14, 17)), keys = Object.keys(SEC);       // 길게: 20–30초 레이스
  for (let k = 0; k < nsec; k++) { const key = k === 0 ? pick(["핀볼", "범퍼", "풍차"]) : pick(keys.filter(x => x !== names[names.length - 1])), h = rnd(380, 520); SEC[key](y, h); names.push(key); y += h + 50; }   // 구간 사이 여유
  // 막힘 검사: 벽 막대끼리 구슬이 못 지나갈 만큼 붙거나 겹치면 뒤에 생긴 막대를 없앰
  { const pd = (px, py, s2) => { const dx = s2.bx - s2.ax, dy = s2.by - s2.ay, t = Math.max(0, Math.min(1, ((px - s2.ax) * dx + (py - s2.ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - s2.ax - dx * t, py - s2.ay - dy * t); };
    const cross = (a, b) => { const o = (p1x, p1y, p2x, p2y, p3x, p3y) => Math.sign((p2x - p1x) * (p3y - p1y) - (p2y - p1y) * (p3x - p1x));
      return o(a.ax, a.ay, a.bx, a.by, b.ax, b.ay) !== o(a.ax, a.ay, a.bx, a.by, b.bx, b.by) && o(b.ax, b.ay, b.bx, b.by, a.ax, a.ay) !== o(b.ax, b.ay, b.bx, b.by, a.bx, a.by); };
    const sd = (a, b) => cross(a, b) ? 0 : Math.min(pd(a.ax, a.ay, b), pd(a.bx, a.by, b), pd(b.ax, b.ay, a), pd(b.bx, b.by, a));
    for (let i = segs.length - 1; i > 0; i--) for (let j = 0; j < i; j++) if (sd(segs[i], segs[j]) < MR * 2 + 12) { segs.splice(i, 1); break; } }
  const H = y + 260, finish = H - 70;
  portals.forEach(pt => { pt.ty = Math.min(finish - 300, pt.y + rnd(250, 600)); pt.tx = rnd(40, W - 40); });           // 워프: 아래쪽 어딘가로
  segs.push({ ax: 0, ay: H - 230, bx: W / 2 - 30, by: H - 120, e: .3 }); segs.push({ ax: W, ay: H - 230, bx: W / 2 + 30, by: H - 120, e: .3 });   // 결승 깔때기
  ov.querySelector("#rMap").textContent = `🗺 ${names.length}구간 · ${[...new Set(names)].join("·")}`;
  /* ---------- 구슬: 후보별 개수만큼 ---------- */
  const ms = []; xs.forEach((x, i) => { const n = NUM(x); for (let k = 0; k < n; k++) ms.push({ c: MCOL[i % MCOL.length], p: x, fin: 0, tr: [], cd: 0 }); });
  { const cols = Math.max(1, Math.min(ms.length, Math.floor((W - 40) / (MR * 2.6))));      // 화면 폭 전체에 고르게 퍼져서 출발
  ms.sort(() => Math.random() - .5).forEach((m, i) => { const row = Math.floor(i / cols), inRow = Math.min(cols, ms.length - row * cols), k = i % cols;
    m.x = W * (k + 1) / (inRow + 1) + rnd(-6, 6); m.y = 30 + row * MR * 2.3; m.vx = rnd(-1.2, 1.2); m.vy = 0; }); }
  let lastBuzz = 0; const buzzR = (ms) => { const t = performance.now(); if (t - lastBuzz < 250) return; lastBuzz = t; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const parts = [], fx = (x, y, c, n, sp) => { for (let k = 0; k < n; k++) { const a = rnd(0, 6.28), v = rnd(.5, sp || 3); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c }); } };
  let tws = [], zoomR = 1, zx = null, zy = null, camT = null, order = [], cam = 0, shake = 0, ts = 1, acc = 0, start = performance.now() + 2600, done = false, raf = 0;
  if (store.get("t.debug")) window.__RL = { ms, segs };   // 테스트용
  const segHit = (m, ax, ay, bx, by, e, th) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((m.x - ax) * dx + (m.y - ay) * dy) / L)), px = ax + dx * t, py = ay + dy * t, ex = m.x - px, ey = m.y - py, d = Math.hypot(ex, ey), md = MR + (th || 2);
    if (d < md && d > 0) { const nx = ex / d, ny = ey / d, vn = m.vx * nx + m.vy * ny; m.x = px + nx * md; m.y = py + ny * md; if (vn < 0) { m.vx -= (1 + e) * vn * nx; m.vy -= (1 + e) * vn * ny; return -vn; } } return 0; };
  // 위로 되돌릴 때(레이저·낙뢰) 선을 건너뛰지 않게: 조금씩 올리다 벽에 닿기 직전에 멈춤
  const blocked = (x, y) => { const near = (ax, ay, bx, by, th) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); return Math.hypot(x - ax - dx * t, y - ay - dy * t) < MR + th; };
    return segs.some(sg => near(sg.ax, sg.ay, sg.bx, sg.by, 2)) || sliders.some(sl => near(sl.x, sl.y, sl.x + sl.w, sl.y + 6, 4)); };
  const liftBy = (m, up) => { let y = m.y; for (let k = 0; k < up; k += 4) { if (y - 4 < 110 || blocked(m.x, y - 4)) break; y -= 4; } m.y = y; };
  const step = () => {
    for (const b of bars) b.a += b.w;
    for (const sl of sliders) { sl.ph += sl.sp; sl.x = (W - sl.w) * (.5 + .5 * Math.sin(sl.ph)); }
    for (const ho of holes) ho.a += .05; for (const tp of tramps) tp.f *= .9;
    for (const m of ms) { if (m.fin) continue;
      m.px = m.x; m.py = m.y;
      if (m.frz > 0) { m.frz--; m.vx = m.vy = 0; continue; }                       // 🧊 얼어서 잠깐 멈춤
      if (m.blo > 0) { m.blo--; m.vy -= grav + .12; if (m.vy < -2.2) m.vy = -2.2; }   // 🎈 둥실 (천천히 위로)
      if (m.gh > 0) m.gh--;
      m.vy += grav; m.vx *= .997; m.vy *= .998; const sp = Math.hypot(m.vx, m.vy), cap = m === turbo ? 19 : 13; if (sp > cap) { m.vx *= cap / sp; m.vy *= cap / sp; }
      if (m.cd) m.cd--;
      // 빠르면 여러 번 나눠 움직이며 벽·핀에 부딪히는지 확인 — 한 번에 선을 뚫고 넘어가지 않게
      const nSub = Math.max(1, Math.ceil(Math.hypot(m.vx, m.vy) / 5));
      for (let su = 0; su < nSub; su++) { m.x += m.vx / nSub; m.y += m.vy / nSub;
      if (m.x < MR) { m.x = MR; m.vx = Math.abs(m.vx) * .6; } if (m.x > W - MR) { m.x = W - MR; m.vx = -Math.abs(m.vx) * .6; }
      for (const sg of segs) segHit(m, sg.ax, sg.ay, sg.bx, sg.by, sg.e, 2);
      for (const sl of sliders) segHit(m, sl.x, sl.y, sl.x + sl.w, sl.y + 6, .5, 4);
      if (!(m.gh > 0)) for (const b of bars) { const cx = Math.cos(b.a) * b.len, cy = Math.sin(b.a) * b.len; if (segHit(m, b.x - cx, b.y - cy, b.x + cx, b.y + cy, .7, 3) > 2 && su === 0) fx(m.x, m.y, TH[3], 3, 2); } }
      if (!(m.gh > 0)) for (const pg of pegs) { const dx = m.x - pg.x, dy = m.y - pg.y; if (Math.abs(dy) > 20 || Math.abs(dx) > 20) continue; const d = Math.hypot(dx, dy), md = MR + pg.r;
        if (d < md && d > 0) { const nx = dx / d, ny = dy / d, vn = m.vx * nx + m.vy * ny; m.x = pg.x + nx * md; m.y = pg.y + ny * md; if (vn < 0) { m.vx -= 1.5 * vn * nx + rnd(-.3, .3); m.vy -= 1.5 * vn * ny; if (-vn > 3) fx(pg.x, pg.y, TH[3], 2, 1.5); } } }
      if (!(m.gh > 0)) for (const bp of bumps) { const dx = m.x - bp.x, dy = m.y - bp.y, d = Math.hypot(dx, dy), md = MR + bp.r;
        if (d < md && d > 0) { const nx = dx / d, ny = dy / d; m.x = bp.x + nx * md; m.y = bp.y + ny * md; m.vx = nx * 7.5 + rnd(-.5, .5); m.vy = ny * 7.5; bp.f = 1; shake = Math.max(shake, 4); fx(m.x, m.y, "#ffd166", 12, 4.5); buzzR(15); } }
      for (const ho of holes) { const dx = ho.x - m.x, dy = ho.y - m.y, d = Math.hypot(dx, dy);
        if (d < ho.r && d > 4) { const f = .5 * (1 - d / ho.r); m.vx += dx / d * f + (-dy / d) * f * .9; m.vy += dy / d * f + (dx / d) * f * .9; }      // 빨려 들어가며 소용돌이
        if (d < 12 && !m.cd) { m.cd = 50; m.vx = rnd(-7, 7); m.vy = rnd(4, 8); fx(ho.x, ho.y, "#a78bfa", 22, 5); shake = Math.max(shake, 4); buzzR(25); } }
      for (const tp of tramps) if (m.vy > 0 && m.x > tp.x && m.x < tp.x + tp.w && Math.abs(m.y + MR - tp.y) < 8) { m.vy = -rnd(8, 11); m.vx += rnd(-1.5, 1.5); tp.f = 1; fx(m.x, tp.y, "#34d399", 8, 3); }
      for (const bo of boosts) if (m.x > bo.x && m.x < bo.x + bo.w && m.y > bo.y && m.y < bo.y + bo.h) { m.vx += bo.dx * .5; m.vy += .35; if (Math.random() < .3) fx(m.x, m.y, "#60a5fa", 1, 1.5); }
      for (const mn of mines) if (mn.live && Math.hypot(m.x - mn.x, m.y - mn.y) < MR + mn.r) { mn.live = 0; boom(mn.x, mn.y, 95, 10); say(`💣 ${m.p.name} 지뢰 펑!`, "#ef4444"); }
      for (const cn of cannons) if (!m.cd && Math.abs(m.y - cn.y) < 18 && Math.abs(m.x - cn.x) < 26) { m.cd = 45; m.x = cn.x + cn.dir * 30; m.y = cn.y; m.vx = cn.dir * rnd(12, 15); m.vy = -rnd(3, 6.5); cn.f = 1; fx(cn.x + cn.dir * 30, cn.y, "#9ca3af", 18, 4); fx(cn.x + cn.dir * 30, cn.y, "#f97316", 10, 5); shake = Math.max(shake, 7); buzzR(30); }
      for (const fn of fans) if (Math.sin(fn.ph) > -.2 && m.x > fn.x && m.x < fn.x + fn.w && m.y > fn.y && m.y < fn.y + fn.h) { m.vy -= .42; m.vx += rnd(-.25, .25) + (m.x < fn.x + fn.w / 2 ? -.06 : .06); }
      for (const lz of lasers) if (lz.on && !m.cd && Math.abs(m.y - lz.y) < MR) { m.cd = 60; fx(m.x, m.y, "#ef4444", 16, 4); liftBy(m, 170); m.vy = 0; m.vx = rnd(-2, 2); fx(m.x, m.y, "#ef4444", 12, 3); say(`🔴 ${m.p.name} 레이저 맞고 후퇴!`, "#ef4444"); buzzR(20); }
      for (const pt of portals) if (!m.cd && Math.hypot(m.x - pt.x, m.y - pt.y) < pt.r) { fx(pt.x, pt.y, "#a78bfa", 16, 3.5); m.x = pt.tx; m.y = pt.ty; m.cd = 40; m.tp = 1; fx(m.x, m.y, "#a78bfa", 16, 3.5); shake = Math.max(shake, 2); }
      if (m.y > finish) { m.fin = order.length + 1; order.push(m); fx(m.x, finish, m.c, 18, 4); if (order.length === 1) shake = 5; }
      if (sp < .06 && m.y < finish) { m.vx += rnd(-1.2, 1.2); m.vy -= 1.5; }
      m.tr.push(m.x, m.y); if (m.tr.length > 16) m.tr.splice(0, 2);
    }
    for (let i = 0; i < ms.length; i++) { const a = ms[i]; if (a.fin) continue; for (let j = i + 1; j < ms.length; j++) { const b = ms[j]; if (b.fin) continue;
      const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > MR * 2 || Math.abs(dy) > MR * 2) continue; const d = Math.hypot(dx, dy); if (d < MR * 2 && d > 0) { const nx = dx / d, ny = dy / d, o = (MR * 2 - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        const dv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (dv < 0) { a.vx += dv * nx; a.vy += dv * ny; b.vx -= dv * nx; b.vy -= dv * ny; } } } }
    // 마지막 안전장치: 이번 걸음에 어떤 이유로든(구슬끼리 밀기·대포 등) 선을 넘었으면 원래 자리로 되돌리고 튕김 (포털·자리 바꾸기는 제외)
    const cross = (x1, y1, x2, y2, sg) => { const o = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      return (o(sg.ax, sg.ay, sg.bx, sg.by, x1, y1) > 0) !== (o(sg.ax, sg.ay, sg.bx, sg.by, x2, y2) > 0) && (o(x1, y1, x2, y2, sg.ax, sg.ay) > 0) !== (o(x1, y1, x2, y2, sg.bx, sg.by) > 0); };
    for (const m of ms) { if (m.fin || m.px == null) continue; if (m.tp) { m.tp = 0; continue; }
      for (const sg of segs) if (cross(m.px, m.py, m.x, m.y, sg)) { const dx = sg.bx - sg.ax, dy = sg.by - sg.ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, vn = m.vx * nx + m.vy * ny;
        m.x = m.px; m.y = m.py; m.vx -= 1.6 * vn * nx; m.vy -= 1.6 * vn * ny; break; } }
    for (let k = parts.length - 1; k >= 0; k--) { const q = parts[k]; q.x += q.vx; q.y += q.vy; q.vy += .06; q.l -= .03; if (q.l <= 0) parts.splice(k, 1); }
    for (const bp of bumps) bp.f *= .9;
    for (const cn of cannons) cn.f *= .9; for (const fn of fans) fn.ph += .012; for (const lz of lasers) { lz.ph += lz.sp; lz.on = Math.sin(lz.ph) > .35; } for (const mn of mines) mn.t += .15;
    if (gravT > 0 && --gravT === 0) grav = .2;
    if (turbo && (turbo.fin || --turbo.tt <= 0)) turbo = null; else if (turbo) { turbo.vy += .5; if (Math.random() < .7) fx(turbo.x, turbo.y - MR, "#f97316", 1, 1.5); }
  };
  // 폭발: 반경 안 구슬을 모두 날려버림
  const boom = (x, y, R, pw) => { for (const o of ms) { if (o.fin) continue; const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy); if (d < R && d > 0) { const k = (1 - d / R) * pw; o.vx += dx / d * k; o.vy += dy / d * k - 2; } }
    fx(x, y, "#f97316", 26, 6); fx(x, y, "#fde047", 16, 4); fx(x, y, "#6b7280", 14, 2.5); shake = Math.max(shake, 12); whiteA = Math.max(whiteA, .35); buzzR([30, 20, 50]); };
  // 판 전체 이벤트: 지진 · 낙뢰 · 무중력 · 자리 바꾸기 · 터보
  const bigEvent = (now) => { const live = ms.filter(m => !m.fin).sort((a, b) => b.y - a.y); if (live.length < 2) return; const lead = live[0], tail = live[live.length - 1], k = Math.random();
    const mid = live[1 + Math.floor(Math.random() * Math.max(1, live.length - 2))] || tail;
    if (k < .5) {                                                    // 새 이벤트 5가지 (절반 확률)
      const j = Math.random();
      if (j < .22) { lead.frz = 75; lead.vx = lead.vy = 0; fx(lead.x, lead.y, "#7dd3fc", 18, 3.5); say(`🧊 ${lead.p.name} 꽁꽁!`, "#0284c7"); buzzR(30); }
      else if (j < .42) { mid.blo = 90; say(`🎈 ${mid.p.name} 둥실~`, "#db2777"); fx(mid.x, mid.y, "#f9a8d4", 12, 3); }
      else if (j < .62) { const cx = lead.x, cy = lead.y - 40; tws.push({ x: cx, y: cy, l: 1 });
        live.forEach(m => { const dx = m.x - cx, dy = m.y - cy, d = Math.hypot(dx, dy); if (d < 220) { m.vx += (-dy / (d || 1)) * 9 + rnd(-2, 2); m.vy -= rnd(3, 6); } });
        shake = Math.max(shake, 6); say("🌪 회오리!", "#0f766e"); buzzR([30, 30]); }
      else if (j < .8) { const fr = live[live.length - 2]; if (!fr || fr === lead) return bigEvent(now);
        fx(tail.x, tail.y, "#ef4444", 14, 3); liftBy(fr, rnd(140, 220)); fr.vy = 0; fr.vx = rnd(-2, 2); fr.tr.length = 0; fx(fr.x, fr.y, "#ef4444", 14, 3);
        say(`🧲 ${fr.p.name} 끌려옴!`, "#dc2626"); buzzR(30); }
      else { mid.gh = 150; say(`👻 ${mid.p.name} 유령 모드`, "#6b7280"); }
      return; }
    if (k < .62) { live.forEach(m => { m.vx += rnd(-6, 6); m.vy -= rnd(2, 6); }); shake = 16; say("🌋 지진 발생!", "#b45309"); buzzR([50, 30, 50]); }
    else if (k < .74) { bolts.push({ x: lead.x, y1: lead.y, l: 1 }); fx(lead.x, lead.y, "#fde047", 24, 5); liftBy(lead, rnd(180, 300)); lead.vy = 0; lead.vx = rnd(-3, 3); lead.tr.length = 0; whiteA = .6; shake = 10; say(`⚡ 선두 낙뢰! ${lead.p.name}`, "#ca8a04"); buzzR([20, 20, 60]); }
    else if (k < .83) { grav = -.06; gravT = 80; live.forEach(m => { m.vy -= rnd(1, 3); }); say("🌀 무중력!", "#7c3aed"); }
    else if (k < .93) { const lo = live.find(m => m.p.id !== lead.p.id && m.y < lead.y - 120) ? live.slice().reverse().find(m => m.p.id !== lead.p.id) : null;
      if (!lo) return bigEvent(now); const t = [lead.x, lead.y]; fx(lead.x, lead.y, "#a78bfa", 20, 4); fx(lo.x, lo.y, "#a78bfa", 20, 4); [lead.x, lead.y] = [lo.x, lo.y]; [lo.x, lo.y] = t; lead.tp = lo.tp = 1; lead.tr.length = lo.tr.length = 0;
      whiteA = .4; say(`🔀 자리 바꾸기! ${lo.p.name} ↔ ${lead.p.name}`, "#7c3aed"); buzzR(40); }
    else { turbo = tail; tail.tt = 90; say(`🚀 꼴찌 ${tail.p.name} 터보!`, "#ea580c"); fx(tail.x, tail.y, "#f97316", 20, 4); } };
  const winnerP = () => { if (!last) return order[0] && order[0].p; const left = new Set(ms.filter(m => !m.fin).map(m => m.p.id)); if (left.size === 1 && order.length) return ms.find(m => !m.fin).p; if (!left.size && order.length) return order[order.length - 1].p; return null; };
  const draw = (now) => {
    const live = ms.filter(m => !m.fin), ys = live.map(m => m.y).sort((a, b) => a - b);
    // 꼴등 뽑기: 꼴찌만 보면 심심하니 6초 꼴찌 → 4초 선두 쪽을 오가며 보여줌 · 3명 이하 남았거나 꼴찌가 결승 가까우면 꼴찌 고정
    let lead; if (!live.length) lead = finish; else if (!last) lead = ys[ys.length - 1];
    else { const tailY = (ys.length > 1 ? (ys[0] + ys[1]) / 2 : ys[0]) + VHh * .15, topY = ys[ys.length - 1], ph = Math.max(0, now - start) / 1000 % 10;
      const decisive = live.length <= 3 || ys[0] > finish - VHh * 1.3;
      lead = decisive || ph < 6 || topY - tailY < VHh * .5 ? tailY : topY; }
    { const d0 = camT == null ? 0 : lead - camT; camT = camT == null ? lead : camT + (Math.abs(d0) < 60 ? d0 : d0 * .06); }   // 따라갈 구슬이 바뀌어 목표가 튀면 천천히 옮김
    { const d = (Math.max(0, Math.min(H - VHh, camT - VHh * .55)) - cam) * .08, mx = VHh * .04; cam += Math.max(-mx, Math.min(mx, d)); }
    g.clearRect(0, 0, W, VHh); g.save();
    zoomR += ((ts < 1 ? 1.22 : 1) - zoomR) * .035;                                          // 접전이면 살짝만 확대 (천천히)
    if (live.length) { const lm = live.reduce((a, b) => last ? (a.y < b.y ? a : b) : (a.y > b.y ? a : b));
      zx = zx == null ? lm.x : zx + (lm.x - zx) * .05; zy = zy == null ? lm.y : zy + (lm.y - zy) * .08; }        // 확대 중심도 부드럽게 따라감
    if (zoomR > 1.01 && zx != null) { const k = Math.min(1, (zoomR - 1) / .22); g.translate(W / 2, VHh * .55); g.scale(zoomR, zoomR); g.translate(-(W / 2 + (zx - W / 2) * k), -(VHh * .55 + ((zy - cam) - VHh * .55) * k) - VHh * .05 * k); }
    shake = Math.min(shake, CALM ? 0 : 4);                                                  // 흔들림: 작게 · 부드럽게 출렁 (덜덜 떨지 않게)
    g.translate(shake * Math.sin(now / 45), -cam + shake * .6 * Math.cos(now / 60)); shake *= .9; if (shake < .2) shake = 0;
    const bg = g.createLinearGradient(0, cam, 0, cam + VHh); bg.addColorStop(0, TH[0]); bg.addColorStop(1, TH[1]); g.fillStyle = bg; g.fillRect(-10, cam - 10, W + 20, VHh + 20);
    const vis = (yy) => yy > cam - 60 && yy < cam + VHh + 60;
    for (const bo of boosts) if (vis(bo.y)) { g.fillStyle = "rgba(96,165,250,.25)"; g.fillRect(bo.x, bo.y, bo.w, bo.h); g.fillStyle = "rgba(37,99,235,.7)"; g.font = "900 14px sans-serif"; g.textAlign = "center";
      for (let x = bo.x + 14; x < bo.x + bo.w; x += 26) g.fillText(bo.dx > 0 ? "»" : "«", x + ((now / 40) % 26) * bo.dx * .3, bo.y + 18); }
    for (const pt of portals) { if (vis(pt.y)) { g.save(); g.translate(pt.x, pt.y); g.rotate(now / 300); for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(167,139,250,${.9 - k * .25})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, pt.r - k * 5, k, k + 4.2); g.stroke(); } g.restore(); }
      if (vis(pt.ty)) { g.strokeStyle = "rgba(167,139,250,.5)"; g.setLineDash([4, 4]); g.beginPath(); g.arc(pt.tx, pt.ty, 14, 0, 6.28); g.stroke(); g.setLineDash([]); } }
    for (const fn of fans) if (vis(fn.y) || vis(fn.y + fn.h)) { const on = Math.sin(fn.ph) > -.2; g.fillStyle = on ? "rgba(56,189,248,.13)" : "rgba(56,189,248,.04)"; g.fillRect(fn.x, fn.y, fn.w, fn.h);
      if (on) { g.strokeStyle = "rgba(56,189,248,.55)"; g.lineWidth = 2; for (let x = fn.x + 10; x < fn.x + fn.w; x += 22) { const yy = fn.y + fn.h - ((now / 6 + x * 3) % fn.h); g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy - 16); g.stroke(); } }
      g.fillStyle = "#0284c7"; g.fillRect(fn.x, fn.y + fn.h, fn.w, 6); g.font = "16px sans-serif"; g.textAlign = "center"; g.fillText("🌀", fn.x + fn.w / 2, fn.y + fn.h + 22); }
    for (const lz of lasers) if (vis(lz.y)) { g.fillStyle = "#475569"; g.fillRect(0, lz.y - 7, 10, 14); g.fillRect(W - 10, lz.y - 7, 10, 14);
      if (lz.on) { g.strokeStyle = "rgba(239,68,68,.35)"; g.lineWidth = 9; g.beginPath(); g.moveTo(8, lz.y); g.lineTo(W - 8, lz.y); g.stroke(); g.strokeStyle = "#ff3b3b"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(8, lz.y); g.lineTo(W - 8, lz.y); g.stroke(); }
      else { g.strokeStyle = "rgba(239,68,68,.25)"; g.setLineDash([3, 7]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(8, lz.y); g.lineTo(W - 8, lz.y); g.stroke(); g.setLineDash([]); } }
    for (const mn of mines) if (mn.live && vis(mn.y)) { const pu = .5 + .5 * Math.sin(mn.t); g.fillStyle = `rgba(239,68,68,${.18 + pu * .2})`; g.beginPath(); g.arc(mn.x, mn.y, mn.r + 6 + pu * 4, 0, 6.28); g.fill();
      g.fillStyle = "#1f2937"; g.beginPath(); g.arc(mn.x, mn.y, mn.r, 0, 6.28); g.fill(); g.fillStyle = pu > .5 ? "#ef4444" : "#7f1d1d"; g.beginPath(); g.arc(mn.x, mn.y - 3, 3.5, 0, 6.28); g.fill(); }
    for (const cn of cannons) if (vis(cn.y)) { g.save(); g.translate(cn.x, cn.y); g.scale(cn.dir, 1); g.fillStyle = "#374151"; g.beginPath(); g.arc(-6, 6, 14, 0, 6.28); g.fill();
      g.fillStyle = "#4b5563"; g.fillRect(-4 - cn.f * 6, -9, 34, 18); g.fillStyle = "#111827"; g.fillRect(26 - cn.f * 6, -11, 6, 22); if (cn.f > .3) { g.fillStyle = `rgba(249,115,22,${cn.f})`; g.beginPath(); g.arc(40, 0, 14 * cn.f, 0, 6.28); g.fill(); } g.restore(); }
    g.fillStyle = TH[2]; for (const pg of pegs) if (vis(pg.y)) { g.beginPath(); g.arc(pg.x, pg.y, pg.r, 0, 6.28); g.fill(); }
    for (const bp of bumps) if (vis(bp.y)) { const rr = bp.r + bp.f * 5; g.fillStyle = bp.f > .1 ? "#ffd166" : TH[3]; g.beginPath(); g.arc(bp.x, bp.y, rr, 0, 6.28); g.fill(); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 3; g.beginPath(); g.arc(bp.x, bp.y, rr * .62, 0, 6.28); g.stroke(); }
    g.lineCap = "round"; g.strokeStyle = dark ? "#8b95c9" : "#b88a94"; g.lineWidth = 5; for (const sg of segs) if (vis(sg.ay) || vis(sg.by)) { g.beginPath(); g.moveTo(sg.ax, sg.ay); g.lineTo(sg.bx, sg.by); g.stroke(); }
    for (const ho of holes) if (vis(ho.y)) { g.save(); g.translate(ho.x, ho.y); g.rotate(ho.a);
      for (let k = 0; k < 4; k++) { g.strokeStyle = `rgba(124,58,237,${.6 - k * .12})`; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 18 + k * 18, k, k + 4.4); g.stroke(); }
      g.fillStyle = "#1e1033"; g.beginPath(); g.arc(0, 0, 14, 0, 6.28); g.fill(); g.restore(); }
    for (const sl of sliders) if (vis(sl.y)) { g.fillStyle = TH[3]; g.beginPath(); g.roundRect ? g.roundRect(sl.x, sl.y - 2, sl.w, 8, 4) : g.rect(sl.x, sl.y - 2, sl.w, 8); g.fill(); }
    for (const tp of tramps) if (vis(tp.y)) { g.strokeStyle = "#10b981"; g.lineWidth = 5; g.beginPath(); g.moveTo(tp.x, tp.y); g.quadraticCurveTo(tp.x + tp.w / 2, tp.y + 10 * tp.f + 3, tp.x + tp.w, tp.y); g.stroke();
      g.fillStyle = "#065f46"; g.fillRect(tp.x - 2, tp.y - 3, 5, 12); g.fillRect(tp.x + tp.w - 3, tp.y - 3, 5, 12); }
    g.strokeStyle = TH[3]; g.lineWidth = 6; for (const b of bars) if (vis(b.y)) { const cx = Math.cos(b.a) * b.len, cy = Math.sin(b.a) * b.len; g.beginPath(); g.moveTo(b.x - cx, b.y - cy); g.lineTo(b.x + cx, b.y + cy); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(b.x, b.y, 4, 0, 6.28); g.fill(); }
    for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? "#222" : "#fff"; g.fillRect(W / 2 - 70 + k * 10, finish, 10, 8); g.fillStyle = k % 2 ? "#fff" : "#222"; g.fillRect(W / 2 - 70 + k * 10, finish + 8, 10, 8); }
    if (now < start) { g.strokeStyle = TH[3]; g.lineWidth = 5; g.beginPath(); g.moveTo(10, 100); g.lineTo(W - 10, 100); g.stroke(); }
    for (const m of ms) { if (m.fin) continue; if (m.tr.length > 4) { g.strokeStyle = m.c; g.globalAlpha = .25; g.lineWidth = MR * 1.2; g.beginPath(); g.moveTo(m.tr[0], m.tr[1]); for (let k = 2; k < m.tr.length; k += 2) g.lineTo(m.tr[k], m.tr[k + 1]); g.stroke(); g.globalAlpha = 1; } }
    g.font = "800 10.5px 'Noto Sans KR',sans-serif"; g.textAlign = "center";
    for (let k = tws.length - 1; k >= 0; k--) { const t = tws[k]; t.l -= .012; if (t.l <= 0) { tws.splice(k, 1); continue; } g.save(); g.globalAlpha = t.l * .8; g.font = `${60 + (1 - t.l) * 40}px sans-serif`; g.translate(t.x, t.y); g.rotate((1 - t.l) * 12); g.fillText("🌪", 0, 0); g.restore(); }
    for (const m of ms) { if (m.fin) continue; if (m.gh > 0) g.globalAlpha = .35 + .15 * Math.sin(now / 90); g.fillStyle = m.c; g.beginPath(); g.arc(m.x, m.y, MR, 0, 6.28); g.fill(); g.globalAlpha = 1;
      if (m.frz > 0) { g.fillStyle = "rgba(186,230,253,.55)"; g.strokeStyle = "#7dd3fc"; g.lineWidth = 2; g.beginPath(); g.rect(m.x - MR - 4, m.y - MR - 4, MR * 2 + 8, MR * 2 + 8); g.fill(); g.stroke(); }
      if (m.blo > 0) { g.font = "20px sans-serif"; g.fillText("🎈", m.x + MR, m.y - MR - 16); g.font = "800 10.5px 'Noto Sans KR',sans-serif"; } g.fillStyle = "rgba(255,255,255,.65)"; g.beginPath(); g.arc(m.x - 3, m.y - 3, 3, 0, 6.28); g.fill();
      g.fillStyle = dark ? "#fff" : "#1f1f1f"; g.fillText(m.p.name.slice(0, 6), m.x, m.y - MR - 3); }
    for (const q of parts) { g.globalAlpha = q.l; g.fillStyle = q.c; g.fillRect(q.x - 2, q.y - 2, 4, 4); } g.globalAlpha = 1;
    if (turbo && !turbo.fin) { g.fillStyle = "rgba(249,115,22,.35)"; g.beginPath(); g.arc(turbo.x, turbo.y, MR + 7 + Math.sin(now / 40) * 2, 0, 6.28); g.fill(); g.font = "18px sans-serif"; g.fillText("🔥", turbo.x, turbo.y - MR - 14); }
    for (let k = bolts.length - 1; k >= 0; k--) { const bt = bolts[k]; bt.l -= .05; if (bt.l <= 0) { bolts.splice(k, 1); continue; }
      g.strokeStyle = `rgba(253,224,71,${bt.l})`; g.lineWidth = 6; g.beginPath(); let x = bt.x + rnd(-30, 30); g.moveTo(x, cam - 20);
      for (let yy = cam; yy < bt.y1; yy += 28) { x += rnd(-18, 18); g.lineTo(x, yy); } g.lineTo(bt.x, bt.y1); g.stroke(); g.strokeStyle = `rgba(255,255,255,${bt.l})`; g.lineWidth = 2; g.stroke(); }
    g.restore();
    if (whiteA > .01) { g.fillStyle = `rgba(255,255,255,${whiteA})`; g.fillRect(0, 0, W, VHh); whiteA *= .86; }
    const seen = new Set(), rows = []; [...order, ...live.sort((a, b) => b.y - a.y)].forEach(m => { if (!seen.has(m.p.id)) { seen.add(m.p.id); rows.push(m); } });
    rank.style.opacity = now < start + 400 ? 0 : 1;   // 출발 전엔 순위표 숨겨서 구슬이 다 보이게
    rank.innerHTML = rows.slice(0, 5).map((m, i) => `<span style="--c:${m.c}"><i></i>${i + 1}. ${esc(m.p.name.slice(0, 8))}${m.fin ? " 🏁" : ""}</span>`).join("");
    // 오른쪽 진행 막대: 가게별 선두 구슬 위치
    if (!track._dots) { track._dots = {}; xs.forEach((x, i) => { const d = document.createElement("b"); d.style.background = MCOL[i % MCOL.length]; d.title = x.name; track.appendChild(d); track._dots[x.id] = d; }); }
    const best = {}; ms.forEach(m => { const v = m.fin ? finish : m.y; if (!(m.p.id in best) || v > best[m.p.id]) best[m.p.id] = v; });
    Object.entries(best).forEach(([id, v]) => { const d = track._dots[id]; if (d) d.style.top = `${Math.min(100, v / finish * 100)}%`; });
    track.querySelector(".rt-f").style.height = `${Math.min(100, (rows[0] ? (rows[0].fin ? finish : rows[0].y) : 0) / finish * 100)}%`;
    if (now > start && !order.length && rows[0]) {                                // 선두가 바뀌면 "역전!"
      const lid = rows[0].p.id, prog = rows[0].y / finish;
      if (leaderId && lid !== leaderId && prog > .2 && now - flashT > 1500) { flashT = now; say(prog > .8 ? `막판 역전! ${rows[0].p.name}` : `역전! ${rows[0].p.name}`, rows[0].c); shake = Math.max(shake, 2); }
      leaderId = lid;
      if (prog > .85 && !draw._last) { draw._last = 1; say("결승선 직전!", "#111"); }
    }
    const left = Math.ceil((start - now) / 800); cnt.textContent = now < start ? (left > 0 ? left : "") : now < start + 600 ? "GO!" : ""; cnt.classList.toggle("on", now < start + 600);
  };
  const finishUp = (w) => { done = true; BGM.stop(); BGM.fanfare();
    res.classList.remove("hidden");
    if (opt.people) { res.innerHTML = `<div class="rw-k">${last ? "끝까지 남은 사람이 내기!" : "먼저 들어온 사람이 내기!"}</div><div class="rw-n">${EMO(w)} ${esc(w.name)}${opt.amt ? ` · ${won(opt.amt)}` : ""}</div>
      <div class="mc-a"><button class="btn" data-rwback="1">${opt.back ? "💬 채팅방으로" : "🎱 다시"}</button><button class="btn ghost" data-rwclose="1">닫기</button></div>`;
      res.querySelector("[data-rwback]").addEventListener("click", () => { close(); if (opt.back) opt.back(); else setTimeout(() => openRoulette(null, opt), 80); }); res.querySelector("[data-rwclose]").addEventListener("click", close);
      opt.onDone && opt.onDone(w.name); return; }
    res.innerHTML = `<div class="rw-k">${last ? "끝까지 남은 곳 당첨!" : "오늘은 여기!"}</div><div class="rw-n">${EMO(w)} ${esc(w.name)}</div><div class="rw-s">${esc(w.cat)} · 걸어서 약 ${walkMin(w.dist || 0)}분</div>
      <div class="mc-a"><button class="btn" data-rwev="1">📅 일정에 넣기</button><button class="btn ghost" data-rwmap="1">🧭 길 안내</button></div>
      <div class="mc-a"><button class="btn ghost" data-rwpay="1">💸 계산은 누가?</button><button class="btn ghost" data-rwagain="1">🎱 새 맵으로 다시</button></div>`;
    res.querySelector("[data-rwev]").addEventListener("click", () => { close(); const m = new Date().getHours() < 15 ? "lunch" : "dinner"; setTimeout(() => placeEvent(w.id, m), 80); });
    res.querySelector("[data-rwmap]").addEventListener("click", () => { close(); setTimeout(() => openMap([w], w.id, w.name), 80); });
    res.querySelector("[data-rwpay]").addEventListener("click", () => { close(); setTimeout(() => openPay({ place: w }), 80); });
    res.querySelector("[data-rwagain]").addEventListener("click", () => { close(); setTimeout(() => openRoulette(xs.map(x => x.id)), 80); }); };
  const loop = (now) => { if (!ov.isConnected) return;
    if (now >= start) {                                                     // 결승 직전 접전이면 슬로모션
      const live = ms.filter(m => !m.fin).sort((a, b) => b.y - a.y); if (live[0] && live[0].y > finish * .8) BGM.fast(); ts = last ? (live.length === 2 && live[1].y > finish - 200 && live[0].y - live[1].y < 60 && live[0].p.id !== live[1].p.id ? .35 : 1)   /* 꼴찌 둘이 붙어서 들어오면 슬로모션 */
        : !order.length && live.length > 1 && live[0].y > finish - 160 && live[0].y - live[1].y < 60 && live[0].p.id !== live[1].p.id ? .35 : 1;
      if (!nextEv) nextEv = now + rnd(3500, 5500);
      if (now > nextEv && (!order.length || last) && ts === 1) { nextEv = now + rnd(2600, 4300); /* 꼴등 뽑기는 1등이 들어온 뒤에도 계속 */ const ld = ms.filter(m => !m.fin).reduce((a, b) => a.y > b.y ? a : b, { y: 0 }); if (ld.y < finish * .9) bigEvent(now); }
      // 막힘 방지: 5초 동안 못 내려간 구슬은 툭 쳐 주고, 9초면 아래로 구조
      for (const m of ms) { if (m.fin) continue; if (!m.bt || m.y > m.by + 30) { m.by = m.y; m.bt = now; }
        else if (now - m.bt > 6000) { fx(m.x, m.y, "#38bdf8", 14, 3); m.y += 140; m.x = rnd(30, W - 30); m.vx = 0; m.vy = 2; m.tr.length = 0; m.by = m.y; m.bt = now; fx(m.x, m.y, "#38bdf8", 14, 3); }
        else if (now - m.bt > 3500 && !m.kick) { m.kick = 1; m.vx = rnd(-5, 5); m.vy = rnd(3, 6); m.cd = 30; } if (now - m.bt < 1000) m.kick = 0; }
      if (now - start > 90000 && !done) { ms.filter(m => !m.fin).sort((a2, b2) => b2.y - a2.y).forEach(m => { m.fin = order.length + 1; order.push(m); }); }   // 최후 안전장치
      acc += Math.min(4, (now - (loop._t || now)) / 16.67) * 1.35 * ts; while (acc >= 1) { step(); acc -= 1; } }
    loop._t = now;
    draw(now); const w = !done && winnerP(); if (w) finishUp(w);
    raf = requestAnimationFrame(loop); };
  const close = () => { cancelAnimationFrame(raf); BGM.stop(); ov.remove(); unlockBody(); };
  ov.querySelector(".mx").addEventListener("click", close);
  bgmWire(ov, "marble"); BGM.start("marble", ov);
  raf = requestAnimationFrame(loop);
}

return { startRace, openRoulette };
})()
