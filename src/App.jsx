import React, { useEffect, useMemo, useRef, useState } from "react";

// Mental Math Practice App
// - Choose operation (+ − × ÷ or Mixed)
// - Choose digits for each operand
// - Optional spoken questions via Web Speech API
// - Keyboard friendly: Enter = Check/Next, R = Repeat audio
// - Ensures whole-number division; non-negative subtraction

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

function randomWithDigits(digits) {
  const d = clamp(digits, 1, 9);
  const min = Math.pow(10, d - 1);
  const max = Math.pow(10, d) - 1;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const OPS = [
  { key: "+", label: "Addition" },
  { key: "-", label: "Subtraction" },
  { key: "×", label: "Multiplication" },
  { key: "÷", label: "Division" },
  { key: "?", label: "Mixed" },
];

export default function MentalMathApp() {
  const [op, setOp] = useState("+");
  const [digitsA, setDigitsA] = useState(2);
  const [digitsB, setDigitsB] = useState(2);
  const [speak, setSpeak] = useState(true);
  const [autoAdvanceOnCorrect, setAutoAdvanceOnCorrect] = useState(true);
  const [locale, setLocale] = useState("en-US");
  const [voiceName, setVoiceName] = useState("");

  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [curOp, setCurOp] = useState("+");
  const [answer, setAnswer] = useState("");
  const [resultMsg, setResultMsg] = useState("");
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [streak, setStreak] = useState(0);

  const inputRef = useRef(null);
  const lastUtteranceRef = useRef(null);

  const [voices, setVoices] = useState([]);
  useEffect(() => {
    function loadVoices() {
      const v = window.speechSynthesis?.getVoices?.() || [];
      setVoices(v);
      if (!voiceName && v.length) {
        const pref = v.find((vv) => vv.lang === locale) || v[0];
        setVoiceName(pref?.name || "");
      }
    }
    loadVoices();
    window.speechSynthesis?.addEventListener?.("voiceschanged", loadVoices);
    return () => window.speechSynthesis?.removeEventListener?.("voiceschanged", loadVoices);
  }, [locale, voiceName]);

  const currentVoice = useMemo(() => voices.find((v) => v.name === voiceName) || null, [voices, voiceName]);

  function buildDivisionProblem(dA, dB) {
    const divisor = randomWithDigits(dB);
    const quotient = randomWithDigits(Math.max(1, Math.min(dA, 3)));
    const dividend = divisor * quotient;
    return { a: dividend, b: divisor, op: "÷", expected: dividend / divisor };
  }

  function buildSubtractionProblem(dA, dB) {
    let x = randomWithDigits(dA);
    let y = randomWithDigits(dB);
    if (y > x) [x, y] = [y, x];
    return { a: x, b: y, op: "-", expected: x - y };
  }

  function buildAdditionProblem(dA, dB) {
    const x = randomWithDigits(dA);
    const y = randomWithDigits(dB);
    return { a: x, b: y, op: "+", expected: x + y };
  }

  function buildMultiplicationProblem(dA, dB) {
    const x = randomWithDigits(dA);
    const y = randomWithDigits(dB);
    return { a: x, b: y, op: "×", expected: x * y };
  }

  function buildProblem(opKey, dA, dB) {
    const chosen = opKey === "?" ? pick(["+", "-", "×", "÷"]) : opKey;
    switch (chosen) {
      case "+":
        return buildAdditionProblem(dA, dB);
      case "-":
        return buildSubtractionProblem(dA, dB);
      case "×":
        return buildMultiplicationProblem(dA, dB);
      case "÷":
        return buildDivisionProblem(dA, dB);
      default:
        return buildAdditionProblem(dA, dB);
    }
  }

  function speakQuestion(x, o, y) {
    try {
      window.speechSynthesis?.cancel();
      const parts = {
        "+": [x, "plus", y],
        "-": [x, "minus", y],
        "×": [x, "times", y],
        "÷": [x, "divided by", y],
      }[o];
      const text = parts.join(" ");
      const u = new SpeechSynthesisUtterance(text);
      if (currentVoice) u.voice = currentVoice;
      u.lang = currentVoice?.lang || locale;
      lastUtteranceRef.current = u;
      window.speechSynthesis?.speak(u);
    } catch (e) {}
  }

  function newQuestion() {
    const p = buildProblem(op, digitsA, digitsB);
    setA(p.a); setB(p.b); setCurOp(p.op);
    setAnswer(""); setResultMsg("");
    if (speak) setTimeout(() => speakQuestion(p.a, p.op, p.b), 50);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  useEffect(() => { newQuestion(); }, []);

  function expectedAnswer() {
    switch (curOp) {
      case "+": return a + b;
      case "-": return a - b;
      case "×": return a * b;
      case "÷": return a / b;
      default: return a + b;
    }
  }

  function check() {
    const exp = expectedAnswer();
    const isCorrect = String(answer).trim() !== "" && Number(answer) === exp;
    setAttempts((n) => n + 1);
    if (isCorrect) {
      setCorrect((n) => n + 1);
      setStreak((s) => s + 1);
      setResultMsg("✅ Correct!");
      if (autoAdvanceOnCorrect) setTimeout(() => newQuestion(), 500);
    } else {
      setStreak(0);
      setResultMsg(`❌ Try again. (Tip: ${a} ${curOp} ${b} = ${exp})`);
    }
  }

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Enter") { e.preventDefault(); check(); }
      else if (e.key.toLowerCase() === "r") { e.preventDefault(); speakQuestion(a, curOp, b); }
      else if (e.key.toLowerCase() === "n") { e.preventDefault(); newQuestion(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const accuracy = attempts ? Math.round((100 * correct) / attempts) : 100;
  const digitOptions = Array.from({ length: 6 }, (_, i) => i + 1);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col items-center p-6">
      <div className="w-full max-w-3xl">
        <header className="flex items-center justify-between gap-4 pb-4 border-b">
          <h1 className="text-2xl font-bold">🧮 Mental Math Practice</h1>
          <div className="text-sm text-gray-600">Accuracy: <span className="font-semibold">{accuracy}%</span> · Streak: <span className="font-semibold">{streak}</span></div>
        </header>

        <section className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl shadow p-4">
            <h2 className="font-semibold mb-3">Settings</h2>
            <div className="grid grid-cols-2 gap-3 items-end">
              <label className="flex flex-col text-sm">
                <span className="mb-1">Operation</span>
                <select value={op} onChange={(e) => setOp(e.target.value)} className="border rounded-xl px-3 py-2">
                  {OPS.map((o) => (
                    <option key={o.key} value={o.key}>{o.label}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col text-sm">
                <span className="mb-1">Digits (Left)</span>
                <select value={digitsA} onChange={(e) => setDigitsA(Number(e.target.value))} className="border rounded-xl px-3 py-2">
                  {digitOptions.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label className="flex flex-col text-sm">
                <span className="mb-1">Digits (Right)</span>
                <select value={digitsB} onChange={(e) => setDigitsB(Number(e.target.value))} className="border rounded-xl px-3 py-2">
                  {digitOptions.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="w-4 h-4" checked={speak} onChange={(e) => setSpeak(e.target.checked)} />
                  Voice questions
                </label>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="w-4 h-4" checked={autoAdvanceOnCorrect} onChange={(e) => setAutoAdvanceOnCorrect(e.target.checked)} />
                Auto-next when correct
              </label>
              <div className="flex items-center gap-2">
                <select value={locale} onChange={(e) => setLocale(e.target.value)} className="border rounded-xl px-3 py-2 w-full">
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="tr-TR">Türkçe</option>
                  <option value="fr-FR">Français</option>
                </select>
                <select value={voiceName} onChange={(e) => setVoiceName(e.target.value)} className="border rounded-xl px-3 py-2 w-full">
                  <option value="">Default Voice</option>
                  {voices.map((v) => (
                    <option key={v.name + v.lang} value={v.name}>{v.name} ({v.lang})</option>
                  ))}
                </select>
              </div>
              <button onClick={() => speakQuestion(a, curOp, b)} className="md:col-span-2 inline-flex items-center justify-center rounded-xl px-3 py-2 border hover:bg-gray-50">
                🔊 Speak this question (R)
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow p-4">
            <h2 className="font-semibold mb-3">Session</h2>
            <div className="flex gap-2">
              <button onClick={newQuestion} className="rounded-xl px-3 py-2 border hover:bg-gray-50">New Question (N)</button>
              <button onClick={() => { setCorrect(0); setAttempts(0); setStreak(0); setResultMsg(""); }} className="rounded-xl px-3 py-2 border hover:bg-gray-50">Reset Stats</button>
            </div>
            <p className="text-xs text-gray-500 mt-2">Tip: Use Enter to check; R to repeat audio; N for next.</p>
          </div>
        </section>

        <main className="mt-6">
          <div className="bg-white rounded-2xl shadow p-6 flex flex-col items-center">
            <div className="text-5xl font-semibold tracking-wide tabular-nums">
              <span>{a}</span>
              <span className="mx-4">{curOp}</span>
              <span>{b}</span>
            </div>

            <div className="mt-6 flex items-center gap-3 w-full max-w-md">
              <input
                ref={inputRef}
                value={answer}
                onChange={(e) => setAnswer(e.target.value.replace(/[^\-\d]/g, ""))}
                type="text"
                inputMode="numeric"
                placeholder="Your answer"
                className="flex-1 border rounded-2xl px-4 py-3 text-lg tabular-nums"
              />
              <button onClick={check} className="rounded-2xl px-4 py-3 border text-lg hover:bg-gray-50">Check</button>
            </div>
            {resultMsg && (
              <div className={`mt-3 text-sm ${resultMsg.startsWith("✅") ? "text-emerald-700" : "text-rose-700"}`}>{resultMsg}</div>
            )}
          </div>
        </main>

        <footer className="mt-6 text-center text-xs text-gray-500">
          Built with ❤️ · Keyboard friendly · Works offline once loaded · Uses Web Speech API for voice
        </footer>
      </div>
    </div>
  );
}
