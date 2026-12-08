// Listen to the Bible: recorded narration where it exists (BSB, public domain), otherwise the
// device's own voice reading verse by verse with the current verse highlighted.
// Nothing downloads until play is pressed; recordings are ~4-7 MB a chapter.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PiPlayFill, PiPauseFill, PiX, PiArrowCounterClockwise, PiArrowClockwise, PiSkipForwardFill, PiSpinnerGap } from "react-icons/pi";
import { verseText } from "../../lib/bible";
import { study, useStudy } from "../../lib/study";
import { listenSession } from "../../lib/listenSession";

const RATES = [0.75, 1, 1.25, 1.5, 2];
// Narrators are named as the audio service names them (we don't guess full names).
const narratorName = (id) => id.charAt(0).toUpperCase() + id.slice(1);
// Catalog languages use 3-letter codes; device voices use 2-letter ones.
const TWO = { fra: "fr", spa: "es", deu: "de", por: "pt", arb: "ar", arz: "ar", cmn: "zh", rus: "ru", ita: "it", hin: "hi", swh: "sw", swa: "sw", nld: "nl", pol: "pl", tur: "tr", jpn: "ja", kor: "ko", vie: "vi", ind: "id", tha: "th", heb: "he", hbo: "he", ell: "el", grc: "el", ukr: "uk", ron: "ro", hun: "hu", ces: "cs", swe: "sv", nob: "nb", dan: "da", fin: "fi", tgl: "fil", zul: "zu", afr: "af", amh: "am", yor: "yo", ibo: "ig", hau: "ha", ben: "bn", urd: "ur", fas: "fa", pes: "fa", tam: "ta", tel: "te", mal: "ml", kan: "kn", mar: "mr", guj: "gu", pan: "pa", eng: "en" };
const voiceLang = (lang) => (TWO[lang] ?? lang ?? "en").toLowerCase();
const RESUME_WINDOW = 15000; // only auto-resume right after a chapter change, never days later
const languageName = (tr) => {
  if (tr.language) return tr.language;
  try { return new Intl.DisplayNames(["en"], { type: "language" }).of(tr.lang ?? "en"); } catch { return null; }
};
const fmt = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

function pickVoice(lang) {
  if (typeof speechSynthesis === "undefined") return null;
  const want = voiceLang(lang);
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace("_", "-").split("-")[0] === want);
  if (!voices.length) return null;
  const score = (v) => (/natural|neural|enhanced|premium|google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0) + (/nigeria|-ng/i.test(`${v.name} ${v.lang}`) ? 1 : 0);
  return voices.sort((a, b) => score(b) - score(a))[0];
}

function useVoices() {
  const [, bump] = useState(0);
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const on = () => bump((n) => n + 1);
    speechSynthesis.addEventListener?.("voiceschanged", on);
    speechSynthesis.getVoices();
    return () => speechSynthesis.removeEventListener?.("voiceschanged", on);
  }, []);
}

/**
 * @param data        loaded chapter (normaliseChapter), or null while loading
 * @param tr          translation metadata
 * @param label       "John 3"
 * @param onNext      go to the next chapter (null at the end of the Bible)
 * @param onSpeaking  verse number being read aloud (device voice), or null
 * @param onSwitchToRecording  switch the reader to a translation that has recordings
 */
export default function ListenBar({ data, tr, label, onNext, onClose, onSpeaking, onSwitchToRecording }) {
  useVoices();
  const { settings } = useStudy();
  const rate = settings.listenRate ?? 1;
  const autoNext = settings.listenContinue ?? true;
  const recordings = data?.audio ?? [];
  const narrator = recordings.find((r) => r.id === settings.narrator) ?? recordings.find((r) => r.id === "souer") ?? recordings[0];
  const [source, setSourceState] = useState(() => listenSession.source); // "recording" | "voice"
  const setSource = (s) => { listenSession.source = s; setSourceState(s); };
  const mode = source === "voice" || !narrator ? "voice" : "recording";
  const voice = mode === "voice" ? pickVoice(tr.lang) : null;
  const speechOK = typeof speechSynthesis !== "undefined";

  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState({ now: 0, dur: 0 });
  const [verseIdx, setVerseIdx] = useState(0);
  const audio = useRef(null);
  const resumeOnLoad = useRef(false); // keep playing across chapter changes
  const chapterKey = data ? `${data.translation}|${data.book}|${data.chapter}` : null;
  const verses = useMemo(() => (data ? data.blocks.filter((b) => b.type === "verse") : []), [data]);
  const playingRef = useRef(false);
  const bar = useRef(null);

  // Publish the bar's height so things pinned to the bottom (verse actions) can sit above it.
  useEffect(() => {
    const el = bar.current, root = document.documentElement;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => root.style.setProperty("--listen-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => { ro.disconnect(); root.style.removeProperty("--listen-h"); };
  }, []);

  /* ------------------------------ device voice ------------------------------ */
  const speakFrom = useCallback((i) => {
    if (!speechOK || !voice || !verses.length) return;
    speechSynthesis.cancel();
    if (i >= verses.length) {
      setPlaying(false); onSpeaking(null);
      if (autoNext && onNext) { resumeOnLoad.current = true; onNext(); }
      return;
    }
    const u = new SpeechSynthesisUtterance(verseText(verses[i]));
    u.voice = voice; u.lang = voice.lang; u.rate = rate;
    u.onend = () => { if (playingRef.current) speakFrom(i + 1); };
    u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") { setPlaying(false); onSpeaking(null); } };
    setVerseIdx(i); onSpeaking(verses[i].n);
    speechSynthesis.speak(u);
  }, [speechOK, voice, verses, rate, autoNext, onNext, onSpeaking]);
  useEffect(() => { playingRef.current = playing; }, [playing]);

  /* ------------------------------ controls ------------------------------ */
  const play = useCallback(async () => {
    if (mode === "recording") {
      const el = audio.current;
      if (!el) return;
      setLoading(el.readyState < 3);
      try { await el.play(); setPlaying(true); } catch { setPlaying(false); setLoading(false); }
    } else {
      if (!voice) return;
      setPlaying(true); playingRef.current = true;
      speakFrom(verseIdx < verses.length ? verseIdx : 0);
    }
  }, [mode, voice, speakFrom, verseIdx, verses.length]);

  const pause = useCallback(() => {
    if (mode === "recording") audio.current?.pause();
    else { playingRef.current = false; speechSynthesis.cancel(); onSpeaking(null); }
    setPlaying(false);
  }, [mode, onSpeaking]);

  const stopAll = useCallback(() => {
    audio.current?.pause();
    if (speechOK) speechSynthesis.cancel();
    playingRef.current = false; setPlaying(false); onSpeaking(null);
  }, [speechOK, onSpeaking]);

  // New chapter (by "continue" or the reader's own navigation): start from the top, and keep
  // playing if audio was playing.
  const lastKey = useRef(chapterKey);
  useEffect(() => {
    if (chapterKey === lastKey.current) return;
    const wasPlaying = playingRef.current || resumeOnLoad.current;
    lastKey.current = chapterKey;
    if (!chapterKey) return;
    if (speechOK) speechSynthesis.cancel();
    setVerseIdx(0); setTime({ now: 0, dur: 0 }); onSpeaking(null);
    resumeOnLoad.current = false;
    if (wasPlaying) {
      // let the new <audio src> attach first
      setTimeout(() => { playingRef.current = true; play(); }, 50);
    } else setPlaying(false);
  }, [chapterKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Changing narrator, speed or source mid-play
  useEffect(() => { if (audio.current) audio.current.playbackRate = rate; }, [rate, narrator?.url]);
  // Unmounting mid-play (the reader moved to another chapter): remember to pick up again.
  useEffect(() => () => {
    if (playingRef.current || resumeOnLoad.current) listenSession.resumeUntil = Date.now() + RESUME_WINDOW;
    stopAll();
  }, [stopAll]);
  // Freshly mounted after a chapter change while playing: start as soon as the chapter loads.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !data) return;
    resumed.current = true;
    if (listenSession.resumeUntil > Date.now()) { listenSession.resumeUntil = 0; setTimeout(() => play(), 50); }
  }, [data, play]);
  const switchSource = (s) => { stopAll(); setSource(s); };

  /* ------------------------------ lock screen ------------------------------ */
  useEffect(() => {
    if (!("mediaSession" in navigator) || !data) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: label,
      artist: mode === "recording" ? `Read by ${narratorName(narrator.id)}` : tr.name,
      album: `${tr.english ?? tr.name} · New Birth Baptist Church`,
      artwork: [{ src: "/assets/church/brand/nbbc-logo-96.webp", sizes: "96x96", type: "image/webp" }],
    });
    const set = (a, h) => { try { navigator.mediaSession.setActionHandler(a, h); } catch { /* unsupported action */ } };
    set("play", play); set("pause", pause);
    set("nexttrack", onNext ? () => { resumeOnLoad.current = true; onNext(); } : null);
    if (mode === "recording") {
      set("seekbackward", () => { audio.current.currentTime -= 15; });
      set("seekforward", () => { audio.current.currentTime += 15; });
    }
    return () => ["play", "pause", "nexttrack", "seekbackward", "seekforward"].forEach((a) => set(a, null));
  }, [data, label, mode, narrator, tr, play, pause, onNext]);

  /* ------------------------------ render ------------------------------ */
  const progress = mode === "recording" ? (time.dur ? time.now / time.dur : 0) : verses.length ? verseIdx / verses.length : 0;
  const noVoice = mode === "voice" && (!speechOK || !voice);
  const btn = "grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-40";
  // ±15 s sit beside play on wider screens and beside the seek bar on phones, leaving the
  // top row room for the narrator and time.
  const skip = (by, where) => (
    <button type="button" disabled={!time.dur} className={`${btn} ${where}`} aria-label={by < 0 ? "Back 15 seconds" : "Forward 15 seconds"}
      onClick={() => { const a = audio.current; a.currentTime = Math.min(time.dur, Math.max(0, a.currentTime + by)); }}>
      {by < 0 ? <PiArrowCounterClockwise aria-hidden className="h-5 w-5" /> : <PiArrowClockwise aria-hidden className="h-5 w-5" />}
    </button>
  );

  return (
    <div ref={bar} role="region" aria-label="Audio Bible player" className="listen-bar fixed inset-x-0 bottom-0 z-40 border-t hairline bg-[var(--reader-bg)] shadow-[0_-12px_32px_-16px_rgb(0_0_0/0.4)]">
      {narrator && (
        <audio ref={audio} src={narrator.url} preload="none"
          onLoadedMetadata={(e) => { e.currentTarget.playbackRate = rate; setTime({ now: e.currentTarget.currentTime, dur: e.currentTarget.duration }); }}
          onTimeUpdate={(e) => setTime({ now: e.currentTarget.currentTime, dur: e.currentTarget.duration })}
          onWaiting={() => setLoading(true)} onPlaying={() => { setLoading(false); setPlaying(true); }} onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); if (autoNext && onNext) { resumeOnLoad.current = true; onNext(); } }}
          onError={() => { setLoading(false); setPlaying(false); }} />
      )}
      {/* thin progress line */}
      <div className="h-0.5 bg-ink/10" aria-hidden><div className="h-full bg-plum transition-[width] duration-300" style={{ width: `${Math.round(progress * 1000) / 10}%` }} /></div>

      <div className="container-site flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
        <div className="flex items-center gap-1">
          {mode === "recording" && skip(-15, "max-sm:hidden")}
          <button type="button" onClick={playing ? pause : play} disabled={!data || noVoice}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-plum text-plum-ink disabled:opacity-40" aria-label={playing ? `Pause ${label}` : `Listen to ${label}`}>
            {loading && playing ? <PiSpinnerGap aria-hidden className="h-6 w-6 animate-spin" /> : playing ? <PiPauseFill aria-hidden className="h-6 w-6" /> : <PiPlayFill aria-hidden className="h-6 w-6 translate-x-px" />}
          </button>
          {mode === "recording" && skip(15, "max-sm:hidden")}
          {onNext && <button type="button" onClick={() => { resumeOnLoad.current = playingRef.current; onNext(); }} className={btn} aria-label="Next chapter"><PiSkipForwardFill aria-hidden className="h-5 w-5" /></button>}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{label}</p>
          <p className="text-sm leading-snug text-ink-2" aria-live="polite">
            {noVoice ? `This device has no ${languageName(tr) ?? "matching"} voice.`
              : mode === "recording" ? <>Read by {narratorName(narrator.id)}{time.dur ? ` · ${fmt(time.now)} / ${fmt(time.dur)}` : " · about 5 MB"}</>
              : <>Device voice{playing ? ` · verse ${verses[verseIdx]?.n ?? ""} of ${verses.length}` : ""}</>}
          </p>
        </div>

        <button type="button" onClick={() => { stopAll(); onClose(); }} className={btn} aria-label="Close player"><PiX aria-hidden className="h-5 w-5" /></button>

        <div className="flex w-full flex-wrap items-center gap-2 text-sm sm:w-auto">
          {mode === "recording" && (
            <div className="flex w-full items-center gap-1 sm:contents">
            {skip(-15, "sm:hidden")}
            <input type="range" min={0} max={time.dur || 0} step={1} value={time.now} disabled={!time.dur} aria-label="Position"
              aria-valuetext={`${fmt(time.now)} of ${fmt(time.dur)}`} onChange={(e) => { audio.current.currentTime = Number(e.target.value); }}
              className="h-2 min-w-[8rem] flex-1 accent-[rgb(var(--plum))] sm:w-56 sm:flex-none" />
            {skip(15, "sm:hidden")}
            </div>
          )}
          <label className="sr-only" htmlFor="listen-src">Voice</label>
          <select id="listen-src" value={mode === "recording" ? `rec:${narrator.id}` : "voice"} className="min-h-[36px] rounded-full border border-ink/15 bg-transparent px-3 font-semibold"
            onChange={(e) => {
              const v = e.target.value;
              if (v === "voice") switchSource("voice");
              else { study.setSetting("narrator", v.slice(4)); switchSource("recording"); }
            }}>
            {/* short option text keeps the closed select narrow; the groups explain the choice */}
            {recordings.length > 0 && (
              <optgroup label="Recordings">
                {recordings.map((r) => <option key={r.id} value={`rec:${r.id}`}>{narratorName(r.id)}</option>)}
              </optgroup>
            )}
            <optgroup label="Read by your device">
              <option value="voice">Device voice</option>
            </optgroup>
          </select>
          <label className="sr-only" htmlFor="listen-rate">Speed</label>
          <select id="listen-rate" value={rate} onChange={(e) => study.setSetting("listenRate", Number(e.target.value))} className="min-h-[36px] rounded-full border border-ink/15 bg-transparent px-3 font-semibold">
            {RATES.map((r) => <option key={r} value={r}>{r}×</option>)}
          </select>
          <label className="flex min-h-[36px] items-center gap-2 whitespace-nowrap">
            <input type="checkbox" checked={autoNext} onChange={(e) => study.setSetting("listenContinue", e.target.checked)} className="h-4 w-4 accent-[rgb(var(--plum))]" />
            Keep going
          </label>
          {noVoice && onSwitchToRecording && (
            <button type="button" onClick={onSwitchToRecording} className="font-semibold text-plum underline underline-offset-4">Listen in English (BSB) instead</button>
          )}
        </div>
      </div>
    </div>
  );
}
