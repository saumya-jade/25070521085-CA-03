import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import ProductCard from "../components/ProductCard";

const QUESTIONS = [
  {
    key: "who",
    title: "Who is the gift for?",
    options: [
      { label: "Best friend", value: "best friend" },
      { label: "Partner", value: "anniversary" },
      { label: "Family", value: "birthday" },
      { label: "Myself", value: "self" },
    ],
  },
  {
    key: "occasion",
    title: "What is the occasion?",
    options: [
      { label: "Birthday", value: "birthday" },
      { label: "Anniversary", value: "anniversary" },
      { label: "Graduation", value: "graduation" },
      { label: "Just because", value: "any" },
    ],
  },
  {
    key: "budget",
    title: "What is your budget?",
    options: [
      { label: "Under ₹300", value: "0-300" },
      { label: "₹300 - ₹600", value: "300-600" },
      { label: "₹600 - ₹1000", value: "600-1000" },
      { label: "Above ₹1000", value: "1000-100000" },
    ],
  },
  {
    key: "colour",
    title: "Pick a colour mood",
    options: [
      { label: "Pink", value: "pink" },
      { label: "Lavender", value: "lavender" },
      { label: "Gold", value: "gold" },
      { label: "Surprise me", value: "any" },
    ],
  },
  {
    key: "style",
    title: "What kind of gift?",
    options: [
      { label: "Personalized", value: "personalized" },
      { label: "Handmade", value: "handmade" },
      { label: "Mystery jar", value: "mystery" },
      { label: "Anything", value: "any" },
    ],
  },
];

const has = (text, word) => String(text || "").toLowerCase().includes(word);

function score(p, a) {
  let s = 0;
  const [min, max] = a.budget.split("-").map(Number);
  if (p.price >= min && p.price <= max) s += 4;
  else if (p.price <= max * 1.2 && p.price >= min * 0.8) s += 1;

  const occ = (p.occasions || []).join(" ").toLowerCase();
  const tags = (p.tags || []).join(" ").toLowerCase();
  if (a.occasion !== "any" && (has(occ, a.occasion) || has(tags, a.occasion))) s += 3;
  if (a.who !== "self" && (has(occ, a.who) || has(tags, a.who))) s += 2;

  if (a.colour !== "any" && has(p.colour, a.colour)) s += 2;

  if (a.style === "personalized" && p.isPersonalizable) s += 3;
  if (a.style === "mystery" && p.isMysteryJar) s += 3;
  if (a.style === "handmade" && (has(tags, "handmade") || has(p.name, "handmade"))) s += 3;
  if (a.style !== "mystery" && p.isMysteryJar) s -= 1;

  s += (p.rating || 0) / 5;
  return s;
}

export default function GiftFinder() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pick = async (key, value) => {
    const next = { ...answers, [key]: value };
    setAnswers(next);
    if (step < QUESTIONS.length - 1) {
      setStep(step + 1);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const d = await api.getProducts("limit=100&availability=in-stock");
      const ranked = d.products
        .map((p) => ({ p, s: score(p, next) }))
        .sort((x, y) => y.s - x.s)
        .slice(0, 8)
        .map((x) => x.p);
      setResults(ranked);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const restart = () => {
    setStep(0);
    setAnswers({});
    setResults(null);
    setError("");
  };

  const q = QUESTIONS[step];

  return (
    <div className="container cart-page">
      <h1>Gift Finder 🎁</h1>

      {error && <p className="cart-error">{error}</p>}
      {loading && <div className="state-box">Finding the perfect gifts...</div>}

      {!loading && !results && (
        <div className="quiz-card">
          <div className="quiz-progress">
            <div style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} />
          </div>
          <p className="quiz-step">Question {step + 1} of {QUESTIONS.length}</p>
          <h2>{q.title}</h2>
          <div className="quiz-options">
            {q.options.map((o) => (
              <button key={o.value} type="button" className="quiz-option" onClick={() => pick(q.key, o.value)}>
                {o.label}
              </button>
            ))}
          </div>
          {step > 0 && (
            <button type="button" className="btn-small" onClick={() => setStep(step - 1)}>← Back</button>
          )}
        </div>
      )}

      {!loading && results && (
        <>
          <p className="sum-note">Top picks based on your answers (ranked by a simple points system).</p>
          {results.length === 0 ? (
            <div className="state-box">
              <p>No matches found. Try different answers.</p>
            </div>
          ) : (
            <div className="shop-grid">
              {results.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
          <div className="pd-actions" style={{ marginTop: 20 }}>
            <button type="button" className="btn-small" onClick={restart}>Retake quiz</button>
            <Link to="/shop" className="btn-small">Browse all gifts</Link>
          </div>
        </>
      )}
    </div>
  );
}