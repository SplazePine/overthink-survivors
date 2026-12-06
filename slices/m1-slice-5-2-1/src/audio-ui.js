// Overthink Survivors slice 4.1: the sound panel (game-side, browser only). A small SOUND chip at the bottom right; click it or press O to open:
// Music slider, Effects slider, a VOICES slider (5.2: the reaction lines; was the disabled narrator Voice slider), and a Mute button. Keys: N mutes (M is the web in this game), O opens the panel,
// Slice 5.0: a TALES row under Mute: "Tales: on/off" and "Reset tales" (clears the seen-flags in the Save system so every first-time tale shows again).
// [ ] move the music, - = move the effects. Settings are saved by the glue (localStorage). The first key press or click also unlocks the audio (browsers need a gesture).
export function createAudioPanel(glue, canvas, getSize, extra = {}) {
  const tales = extra.tales || null;
  const S = { open: false, drag: null, hover: null, rects: null };
  const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  function layout() {
    const { W, H, K } = getSize();
    const chip = { x: W - 24 * K - 132 * K, y: H - 50 * K, w: 132 * K, h: 34 * K };
    const pw = 300 * K, ph = (tales ? 274 : 216) * K, pan = { x: W - 24 * K - pw, y: chip.y - 8 * K - ph, w: pw, h: ph };
    const row = (i) => ({ label: { x: pan.x + 16 * K, y: pan.y + (46 + i * 44) * K }, track: { x: pan.x + 112 * K, y: pan.y + (40 + i * 44) * K, w: pw - 112 * K - 22 * K, h: 14 * K } });
    S.rects = { W, H, K, chip, pan, music: row(0), sfx: row(1), voice: row(2), mute: { x: pan.x + 16 * K, y: pan.y + 172 * K, w: pw - 32 * K, h: 32 * K },
      talesOn: { x: pan.x + 16 * K, y: pan.y + 214 * K, w: (pw - 40 * K) / 2, h: 32 * K }, talesReset: { x: pan.x + 24 * K + (pw - 40 * K) / 2, y: pan.y + 214 * K, w: (pw - 40 * K) / 2, h: 32 * K } };
    return S.rects;
  }
  const inR = (r, x, y, pad = 0) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  function toCanvas(e) { const r = canvas.getBoundingClientRect(), { W, H } = getSize(); return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }; }
  const hit = (x, y) => { const R = layout(); if (inR(R.chip, x, y)) return "chip"; if (!S.open) return null; if (!inR(R.pan, x, y)) return null;
    if (inR(R.music.track, x, y, 12 * R.K)) return "music"; if (inR(R.sfx.track, x, y, 12 * R.K)) return "sfx"; if (inR(R.voice.track, x, y, 12 * R.K)) return "voice"; if (inR(R.mute, x, y)) return "mute"; if (tales && inR(R.talesOn, x, y)) return "talesOn"; if (tales && inR(R.talesReset, x, y)) return "talesReset"; return "panel"; };
  function setFromX(which, x) { const R = S.rects, t = R[which].track, v = Math.max(0, Math.min(1, (x - t.x) / t.w)); if (which === "music") glue.setMusic(v); else if (which === "sfx") glue.setSfx(v); else if (which === "voice" && glue.setVoice) glue.setVoice(v); }
  const swallow = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  function down(e) {
    glue.unlock(e);
    const p = toCanvas(e), h = hit(p.x, p.y); if (!h) { if (S.open && e.type === "pointerdown") S.open = false; return; }
    swallow(e);
    if (e.type !== "pointerdown") return;
    if (h === "chip") S.open = !S.open; else if (h === "mute") glue.toggleMute(); else if (h === "talesOn") { tales.setOff(!tales.isOff()); S.flash = { what: tales.isOff() ? "Tales off" : "Tales on", t: 90 }; } else if (h === "talesReset") { tales.reset(); S.flash = { what: "Tales reset: every tale will show again", t: 120 }; } else if (h === "music" || h === "sfx" || h === "voice") { S.drag = h; setFromX(h, p.x); }
  }
  function move(e) { const p = toCanvas(e); if (S.drag) { swallow(e); setFromX(S.drag, p.x); } S.hover = hit(p.x, p.y); }
  function up(e) { if (S.drag) { swallow(e); S.drag = null; } else { const p = toCanvas(e); if (hit(p.x, p.y)) swallow(e); } }
  function key(e) {
    glue.unlock(e);
    if (e.repeat) return;
    if (e.code === "KeyN") glue.toggleMute();
    else if (e.code === "KeyO") S.open = !S.open;
    else if (S.open && e.code === "BracketLeft") glue.setMusic(glue.settings.music - 0.1);
    else if (S.open && e.code === "BracketRight") glue.setMusic(glue.settings.music + 0.1);
    else if (S.open && e.code === "Minus") glue.setSfx(glue.settings.sfx - 0.1);
    else if (S.open && e.code === "Equal") glue.setSfx(glue.settings.sfx + 0.1);
    else if (S.open && e.code === "Semicolon" && glue.setVoice) glue.setVoice(glue.settings.voice - 0.1);
    else if (S.open && e.code === "Quote" && glue.setVoice) glue.setVoice(glue.settings.voice + 0.1);
  }
  for (const t of ["pointerdown", "mousedown", "click", "touchstart"]) window.addEventListener(t, down, true);
  window.addEventListener("pointermove", move, true); window.addEventListener("mousemove", (e) => { if (S.drag) swallow(e); }, true);
  window.addEventListener("pointerup", up, true); window.addEventListener("mouseup", (e) => { if (hit(toCanvas(e).x, toCanvas(e).y)) swallow(e); }, true);
  window.addEventListener("keydown", key, true);
  function draw(ctx, FONT) {
    const R = layout(), K = R.K, st = glue.settings, muted = st.muted;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const c = R.chip; ctx.fillStyle = "rgba(14,11,10,0.72)"; rrect(ctx, c.x, c.y, c.w, c.h, 10 * K); ctx.fill();
    ctx.strokeStyle = muted ? "rgba(255,120,100,0.7)" : "rgba(255,210,160,0.45)"; ctx.lineWidth = Math.max(1, 1.5 * K); ctx.stroke();
    // speaker icon (drawn, no font glyph)
    const ix = c.x + 12 * K, iy = c.y + c.h / 2; ctx.fillStyle = muted ? "#ff9a85" : "#ffe2c2"; ctx.beginPath(); ctx.moveTo(ix, iy - 4 * K); ctx.lineTo(ix + 6 * K, iy - 4 * K); ctx.lineTo(ix + 12 * K, iy - 9 * K); ctx.lineTo(ix + 12 * K, iy + 9 * K); ctx.lineTo(ix + 6 * K, iy + 4 * K); ctx.lineTo(ix, iy + 4 * K); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1.5, 2 * K); ctx.lineCap = "round";
    if (muted) { ctx.beginPath(); ctx.moveTo(ix + 16 * K, iy - 6 * K); ctx.lineTo(ix + 26 * K, iy + 6 * K); ctx.moveTo(ix + 26 * K, iy - 6 * K); ctx.lineTo(ix + 16 * K, iy + 6 * K); ctx.stroke(); }
    else { for (const r of [6, 11]) { ctx.beginPath(); ctx.arc(ix + 12 * K, iy, r * K, -0.9, 0.9); ctx.stroke(); } }
    ctx.fillStyle = muted ? "#ffb4a3" : "#f1e6da"; ctx.font = "700 " + Math.round(13 * K) + "px " + FONT; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(muted ? "MUTED  N" : "SOUND  O", c.x + 46 * K, c.y + c.h / 2 + 1);
    if (S.open) {
      const p = R.pan; ctx.fillStyle = "rgba(14,11,10,0.9)"; rrect(ctx, p.x, p.y, p.w, p.h, 14 * K); ctx.fill(); ctx.strokeStyle = "rgba(255,210,160,0.4)"; ctx.lineWidth = Math.max(1, 1.5 * K); ctx.stroke();
      ctx.fillStyle = "#ffe2c2"; ctx.font = "800 " + Math.round(14 * K) + "px " + FONT; ctx.fillText("SOUND", p.x + 16 * K, p.y + 20 * K);
      const slider = (row, label, v, enabled, sub) => {
        ctx.fillStyle = enabled ? "#f1e6da" : "#8d8178"; ctx.font = "700 " + Math.round(13 * K) + "px " + FONT; ctx.textAlign = "left"; ctx.fillText(label, row.label.x, row.track.y + row.track.h / 2);
        const t = row.track; ctx.fillStyle = "rgba(255,255,255,0.1)"; rrect(ctx, t.x, t.y, t.w, t.h, t.h / 2); ctx.fill();
        if (enabled) { ctx.fillStyle = muted ? "#8a6a60" : "#ffb36b"; rrect(ctx, t.x, t.y, Math.max(t.h, t.w * v), t.h, t.h / 2); ctx.fill(); ctx.fillStyle = "#fff4e6"; ctx.beginPath(); ctx.arc(t.x + t.w * v, t.y + t.h / 2, t.h * 0.75, 0, 7); ctx.fill(); }
        if (sub) { ctx.fillStyle = "#8d8178"; ctx.font = "600 " + Math.round(11 * K) + "px " + FONT; ctx.fillText(sub, t.x, t.y + t.h + 11 * K); }
      };
      slider(R.music, "Music", st.music, true); slider(R.sfx, "Effects", st.sfx, true); slider(R.voice, "Voices", st.voice === undefined ? 0.8 : st.voice, true);
      const m = R.mute; ctx.fillStyle = muted ? "rgba(255,120,100,0.28)" : "rgba(255,255,255,0.08)"; rrect(ctx, m.x, m.y, m.w, m.h, 9 * K); ctx.fill();
      ctx.fillStyle = "#f1e6da"; ctx.font = "700 " + Math.round(13 * K) + "px " + FONT; ctx.textAlign = "center"; ctx.fillText((muted ? "Unmute" : "Mute") + "   (N)", m.x + m.w / 2, m.y + m.h / 2 + 1);
      if (tales) {   // slice 5.0: the tales row
        const ts = tales.state(), on = !ts.off;
        for (const [r, label, hot] of [[R.talesOn, "Tales: " + (on ? "ON" : "OFF"), on], [R.talesReset, "Reset tales", false]]) {
          ctx.fillStyle = hot ? "rgba(255,200,120,0.22)" : "rgba(255,255,255,0.08)"; rrect(ctx, r.x, r.y, r.w, r.h, 9 * K); ctx.fill();
          if (S.hover === (r === R.talesOn ? "talesOn" : "talesReset")) { ctx.strokeStyle = "rgba(255,210,160,0.6)"; ctx.lineWidth = Math.max(1, K); ctx.stroke(); }
          ctx.fillStyle = "#f1e6da"; ctx.font = "700 " + Math.round(13 * K) + "px " + FONT; ctx.textAlign = "center"; ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
        }
        ctx.fillStyle = "#8d8178"; ctx.font = "600 " + Math.round(11 * K) + "px " + FONT; ctx.textAlign = "left";
        ctx.fillText(S.flash && S.flash.t > 0 ? S.flash.what : ts.count + " of " + ts.total + " tales seen", p.x + 16 * K, p.y + 262 * K);
        if (S.flash) S.flash.t--;
      }
    }
    ctx.restore();
  }
  return { draw, state: S, hit, layout, toggle: () => { S.open = !S.open; } };
}
