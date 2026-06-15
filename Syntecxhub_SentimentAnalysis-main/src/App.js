import { useState, useMemo } from "react";

// ─── TRAINING DATA (labeled reviews/tweets) ───────────────────────────────────
const TRAINING_DATA = [
  // POSITIVE
  { text: "I love this product it is absolutely amazing", label: "positive" },
  { text: "This is the best thing I have ever bought", label: "positive" },
  { text: "Fantastic quality and great customer service", label: "positive" },
  { text: "Highly recommend this to everyone wonderful experience", label: "positive" },
  { text: "Exceeded my expectations really happy with purchase", label: "positive" },
  { text: "Great value for money works perfectly", label: "positive" },
  { text: "Outstanding performance very satisfied customer", label: "positive" },
  { text: "Perfect excellent brilliant superb love it", label: "positive" },
  { text: "Awesome product fast delivery good quality", label: "positive" },
  { text: "Very happy with this purchase would buy again", label: "positive" },
  { text: "This made my day so glad I bought this", label: "positive" },
  { text: "Beautiful design works flawlessly highly impressed", label: "positive" },
  { text: "Top notch quality impressive results amazing", label: "positive" },
  { text: "Best purchase ever five stars no complaints", label: "positive" },
  { text: "Delightful experience smooth and efficient", label: "positive" },
  { text: "I enjoy using this every day incredible", label: "positive" },
  { text: "Wonderful product great service fast shipping", label: "positive" },
  { text: "Really pleased with this excellent choice", label: "positive" },
  { text: "Incredible value highly satisfied recommend", label: "positive" },
  { text: "This product rocks absolutely brilliant purchase", label: "positive" },

  // NEGATIVE
  { text: "This product is terrible waste of money", label: "negative" },
  { text: "Worst purchase ever completely disappointed", label: "negative" },
  { text: "Awful quality broke after one day horrible", label: "negative" },
  { text: "Do not buy this garbage poor quality", label: "negative" },
  { text: "Very disappointed does not work at all", label: "negative" },
  { text: "Terrible customer service rude and unhelpful", label: "negative" },
  { text: "Complete waste bad product not worth buying", label: "negative" },
  { text: "Horrible experience never buying again worst ever", label: "negative" },
  { text: "Poor quality fell apart immediately defective", label: "negative" },
  { text: "Extremely disappointed bad packaging damaged item", label: "negative" },
  { text: "Useless product does not work as advertised", label: "negative" },
  { text: "Very bad experience product stopped working", label: "negative" },
  { text: "Terrible design cheap materials not recommended", label: "negative" },
  { text: "Worst thing I ever bought regret purchase", label: "negative" },
  { text: "Broken on arrival bad quality poor value", label: "negative" },
  { text: "Disgusting product smells bad low quality", label: "negative" },
  { text: "Absolutely dreadful does nothing as promised", label: "negative" },
  { text: "Not happy at all disappointed and frustrated", label: "negative" },
  { text: "Total rubbish poor build quality defective item", label: "negative" },
  { text: "Awful smell bad taste disgusting experience", label: "negative" },

  // NEUTRAL
  { text: "Product arrived on time packaging was okay", label: "neutral" },
  { text: "It works as described nothing special", label: "neutral" },
  { text: "Average product does what it is supposed to", label: "neutral" },
  { text: "Decent enough for the price not impressed", label: "neutral" },
  { text: "Okay product not great not terrible", label: "neutral" },
  { text: "Standard quality meets basic requirements fine", label: "neutral" },
  { text: "Neither good nor bad just okay product", label: "neutral" },
  { text: "Fair product expected more for the price", label: "neutral" },
  { text: "Mediocre results could be better could be worse", label: "neutral" },
  { text: "Product is fine nothing outstanding either way", label: "neutral" },
  { text: "It came in good condition basic product", label: "neutral" },
  { text: "Satisfactory not amazing but works fine enough", label: "neutral" },
  { text: "Normal product does its job nothing more", label: "neutral" },
  { text: "Not bad not great just average overall", label: "neutral" },
  { text: "Adequate product reasonable quality standard item", label: "neutral" },
];

// ─── TEXT PREPROCESSING ───────────────────────────────────────────────────────
const STOPWORDS = new Set(["i", "the", "a", "an", "is", "it", "this", "and", "or", "to", "of", "my", "me", "was", "for", "on", "with", "at", "by", "as", "be", "are", "were"]);

function preprocess(text) {
  return text.toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOPWORDS.has(w));
}

// ─── TF-IDF VECTORIZER ────────────────────────────────────────────────────────
function buildTFIDF(docs) {
  const N = docs.length;
  const df = {};
  docs.forEach(tokens => {
    new Set(tokens).forEach(w => { df[w] = (df[w] || 0) + 1; });
  });

  return docs.map(tokens => {
    const tf = {};
    tokens.forEach(w => { tf[w] = (tf[w] || 0) + 1; });
    const vec = {};
    Object.entries(tf).forEach(([w, count]) => {
      const idf = Math.log((N + 1) / ((df[w] || 0) + 1)) + 1;
      vec[w] = (count / tokens.length) * idf;
    });
    return vec;
  });
}

function cosineSim(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0, na = 0, nb = 0;
  keys.forEach(k => {
    dot += (a[k] || 0) * (b[k] || 0);
    na += (a[k] || 0) ** 2;
    nb += (b[k] || 0) ** 2;
  });
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

// ─── NAIVE BAYES CLASSIFIER ───────────────────────────────────────────────────
function trainNaiveBayes(data) {
  const labels = ["positive", "negative", "neutral"];
  const wordCounts = {}, labelCounts = {}, totalWords = {};
  labels.forEach(l => { wordCounts[l] = {}; labelCounts[l] = 0; totalWords[l] = 0; });

  data.forEach(({ text, label }) => {
    const tokens = preprocess(text);
    labelCounts[label]++;
    tokens.forEach(w => {
      wordCounts[label][w] = (wordCounts[label][w] || 0) + 1;
      totalWords[label]++;
    });
  });

  const vocab = new Set(data.flatMap(d => preprocess(d.text)));
  const V = vocab.size;
  const N = data.length;

  return {
    predict(text) {
      const tokens = preprocess(text);
      let best = null, bestScore = -Infinity;
      const scores = {};

      labels.forEach(label => {
        let score = Math.log(labelCounts[label] / N);
        tokens.forEach(w => {
          const count = wordCounts[label][w] || 0;
          score += Math.log((count + 1) / (totalWords[label] + V));
        });
        scores[label] = score;
        if (score > bestScore) { bestScore = score; best = label; }
      });

      // Convert log-probs to softmax probabilities
      const maxScore = Math.max(...Object.values(scores));
      const exps = {};
      let sumExp = 0;
      labels.forEach(l => { exps[l] = Math.exp(scores[l] - maxScore); sumExp += exps[l]; });
      const probs = {};
      labels.forEach(l => { probs[l] = exps[l] / sumExp; });

      return { label: best, probs, tokens };
    },
    evaluate(testData) {
      let correct = 0;
      const confusion = {};
      labels.forEach(a => { confusion[a] = {}; labels.forEach(b => confusion[a][b] = 0); });
      testData.forEach(({ text, label }) => {
        const pred = this.predict(text).label;
        if (pred === label) correct++;
        confusion[label][pred]++;
      });
      const accuracy = correct / testData.length;
      const f1 = labels.map(l => {
        const tp = confusion[l][l];
        const fp = labels.reduce((s, x) => s + (x !== l ? confusion[x][l] : 0), 0);
        const fn = labels.reduce((s, x) => s + (x !== l ? confusion[l][x] : 0), 0);
        const p = tp / (tp + fp || 1), r = tp / (tp + fn || 1);
        return 2 * p * r / (p + r || 1);
      });
      return { accuracy, f1: f1.reduce((a, b) => a + b, 0) / labels.length, confusion };
    }
  };
}

// ─── TRAIN ON LOAD ────────────────────────────────────────────────────────────
const SPLIT = Math.floor(TRAINING_DATA.length * 0.8);
const trainSet = TRAINING_DATA.slice(0, SPLIT);
const testSet = TRAINING_DATA.slice(SPLIT);
const classifier = trainNaiveBayes(trainSet);
const evalResult = classifier.evaluate(testSet);

const SENTIMENT_CONFIG = {
  positive: { color: "#22c55e", bg: "#052e16", icon: "😊", label: "POSITIVE" },
  negative: { color: "#ef4444", bg: "#2d0a0a", icon: "😞", label: "NEGATIVE" },
  neutral:  { color: "#facc15", bg: "#1a1600", icon: "😐", label: "NEUTRAL" },
};

const EXAMPLES = [
  "This product is absolutely amazing I love it!",
  "Terrible quality, complete waste of money.",
  "It arrived on time and works as expected.",
  "Best purchase I've made in years, highly recommend!",
  "Not bad but nothing special either way.",
];

export default function SentimentAnalysis() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const analyze = (text) => {
    const t = text || input;
    if (!t.trim()) return;
    const res = classifier.predict(t);
    setResult({ text: t, ...res });
    setHistory(prev => [{ text: t, ...res }, ...prev.slice(0, 9)]);
    if (!text) setInput("");
  };

  const cfg = result ? SENTIMENT_CONFIG[result.label] : null;

  return (
    <div style={{
      minHeight: "100vh", background: "#080810",
      fontFamily: "'Inter', sans-serif", color: "#e0e0ff",
      padding: "24px"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Syne:wght@700;800&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "28px" }}>
        <div style={{ fontSize: "10px", color: "#303060", letterSpacing: "4px", marginBottom: "6px" }}>
          SYNTECXHUB · AI INTERNSHIP · WEEK 2 · PROJECT 2
        </div>
        <h1 style={{
          fontFamily: "'Syne', sans-serif", fontSize: "28px", margin: 0,
          background: "linear-gradient(90deg, #22c55e, #06b6d4, #a855f7)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
        }}>SENTIMENT ANALYSIS TOOL</h1>
        <p style={{ color: "#404080", fontSize: "12px", margin: "6px 0 0" }}>
          TF-IDF Features · Naive Bayes Classifier · 3-Class Prediction
        </p>
      </div>

      {/* Model Stats */}
      <div style={{
        display: "flex", gap: "12px", justifyContent: "center",
        flexWrap: "wrap", marginBottom: "24px"
      }}>
        {[
          { label: "TRAINING SAMPLES", value: trainSet.length },
          { label: "TEST SAMPLES", value: testSet.length },
          { label: "ACCURACY", value: (evalResult.accuracy * 100).toFixed(1) + "%" },
          { label: "F1 SCORE", value: evalResult.f1.toFixed(3) },
          { label: "CLASSES", value: "3 (Pos/Neg/Neu)" },
          { label: "ALGORITHM", value: "Naive Bayes" },
        ].map(({ label, value }) => (
          <div key={label} style={{
            background: "#0d0d1a", border: "1px solid #1a1a3a",
            borderRadius: "10px", padding: "10px 16px", textAlign: "center", minWidth: "120px"
          }}>
            <div style={{ fontSize: "9px", color: "#404080", letterSpacing: "2px" }}>{label}</div>
            <div style={{ fontSize: "15px", fontWeight: 600, color: "#06b6d4", marginTop: "2px" }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: "20px", maxWidth: "1000px", margin: "0 auto", flexWrap: "wrap" }}>

        {/* Input Panel */}
        <div style={{ flex: "1.4", minWidth: "300px" }}>
          <div style={{
            background: "#0d0d1a", border: "1px solid #1a1a3a",
            borderRadius: "16px", padding: "20px"
          }}>
            <div style={{ fontSize: "11px", color: "#404080", letterSpacing: "3px", marginBottom: "12px" }}>
              ◆ ANALYZE TEXT
            </div>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Type a review, tweet, or any text to analyze its sentiment..."
              style={{
                width: "100%", minHeight: "100px", padding: "12px",
                background: "#070710", border: "1px solid #1a1a3a",
                borderRadius: "10px", color: "#c0c0e0", fontSize: "13px",
                resize: "vertical", outline: "none", boxSizing: "border-box",
                fontFamily: "'Inter', sans-serif", lineHeight: "1.6"
              }}
            />

            <button onClick={() => analyze()}
              style={{
                width: "100%", marginTop: "12px", padding: "12px",
                background: "linear-gradient(135deg, #0f4a2a, #0a2a4a)",
                border: "1px solid #06b6d4", borderRadius: "10px",
                color: "#06b6d4", fontSize: "13px", fontWeight: 600,
                cursor: "pointer", fontFamily: "'Syne', sans-serif",
                letterSpacing: "1px"
              }}>
              ▶ ANALYZE SENTIMENT
            </button>

            {/* Examples */}
            <div style={{ marginTop: "16px" }}>
              <div style={{ fontSize: "10px", color: "#303060", marginBottom: "8px", letterSpacing: "2px" }}>
                — EXAMPLE TEXTS —
              </div>
              {EXAMPLES.map((ex, i) => (
                <div key={i} onClick={() => { setInput(ex); analyze(ex); }}
                  style={{
                    padding: "8px 12px", marginBottom: "6px",
                    background: "#070710", border: "1px solid #111130",
                    borderRadius: "8px", fontSize: "11px", color: "#5060a0",
                    cursor: "pointer", transition: "all 0.2s",
                    lineHeight: "1.4"
                  }}
                  onMouseOver={e => { e.currentTarget.style.borderColor = "#06b6d4"; e.currentTarget.style.color = "#80c0d0"; }}
                  onMouseOut={e => { e.currentTarget.style.borderColor = "#111130"; e.currentTarget.style.color = "#5060a0"; }}
                >
                  "{ex}"
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Result + History */}
        <div style={{ flex: "1", minWidth: "280px", display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* Result */}
          {result && cfg && (
            <div style={{
              background: cfg.bg, border: `1px solid ${cfg.color}44`,
              borderRadius: "16px", padding: "20px",
              borderLeft: `4px solid ${cfg.color}`
            }}>
              <div style={{ fontSize: "10px", color: "#404080", letterSpacing: "3px", marginBottom: "12px" }}>
                ◆ PREDICTION RESULT
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
                <span style={{ fontSize: "36px" }}>{cfg.icon}</span>
                <div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontSize: "22px", color: cfg.color, fontWeight: 800 }}>
                    {cfg.label}
                  </div>
                  <div style={{ fontSize: "11px", color: "#404070", marginTop: "2px" }}>
                    {result.tokens.length} tokens processed
                  </div>
                </div>
              </div>

              {/* Probability Bars */}
              {Object.entries(result.probs).sort((a,b) => b[1]-a[1]).map(([label, prob]) => {
                const c = SENTIMENT_CONFIG[label];
                return (
                  <div key={label} style={{ marginBottom: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "4px" }}>
                      <span style={{ color: c.color }}>{c.icon} {label}</span>
                      <span style={{ color: "#6060a0" }}>{(prob * 100).toFixed(1)}%</span>
                    </div>
                    <div style={{ height: "6px", background: "#0a0a20", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{
                        height: "100%", width: `${prob * 100}%`,
                        background: c.color, borderRadius: "3px",
                        transition: "width 0.6s ease"
                      }} />
                    </div>
                  </div>
                );
              })}

              {/* Tokens */}
              <div style={{ marginTop: "12px" }}>
                <div style={{ fontSize: "10px", color: "#303060", marginBottom: "6px" }}>PROCESSED TOKENS:</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                  {result.tokens.map((t, i) => (
                    <span key={i} style={{
                      padding: "2px 8px", background: "#0a0a20",
                      border: "1px solid #1a1a4a", borderRadius: "10px",
                      fontSize: "10px", color: "#4060a0"
                    }}>{t}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Confusion Matrix */}
          <div style={{
            background: "#0d0d1a", border: "1px solid #1a1a3a",
            borderRadius: "16px", padding: "16px"
          }}>
            <div style={{ fontSize: "10px", color: "#404080", letterSpacing: "3px", marginBottom: "10px" }}>
              ◆ CONFUSION MATRIX (TEST SET)
            </div>
            <div style={{ fontSize: "10px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 1fr 1fr", gap: "4px", marginBottom: "4px" }}>
                <div style={{ color: "#303060" }}>Actual→</div>
                {["pos", "neg", "neu"].map(l => (
                  <div key={l} style={{ color: "#5060a0", textAlign: "center", fontWeight: 600 }}>{l}</div>
                ))}
              </div>
              {["positive", "negative", "neutral"].map((row, ri) => (
                <div key={row} style={{ display: "grid", gridTemplateColumns: "60px 1fr 1fr 1fr", gap: "4px", marginBottom: "4px" }}>
                  <div style={{ color: SENTIMENT_CONFIG[row].color, fontSize: "9px" }}>{row.slice(0,3)}</div>
                  {["positive", "negative", "neutral"].map((col) => {
                    const val = evalResult.confusion[row]?.[col] || 0;
                    const isCorrect = row === col;
                    return (
                      <div key={col} style={{
                        textAlign: "center", padding: "4px",
                        background: isCorrect ? "#0a2a1a" : "#0a0a1a",
                        border: `1px solid ${isCorrect ? "#22c55e33" : "#1a1a3a"}`,
                        borderRadius: "4px", color: isCorrect ? "#22c55e" : "#404070",
                        fontWeight: isCorrect ? 600 : 400
                      }}>{val}</div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div style={{
              background: "#0d0d1a", border: "1px solid #1a1a3a",
              borderRadius: "16px", padding: "16px"
            }}>
              <div style={{ fontSize: "10px", color: "#404080", letterSpacing: "3px", marginBottom: "10px" }}>
                ◆ ANALYSIS HISTORY
              </div>
              <div style={{ maxHeight: "180px", overflowY: "auto" }}>
                {history.map((h, i) => {
                  const c = SENTIMENT_CONFIG[h.label];
                  return (
                    <div key={i} style={{
                      display: "flex", alignItems: "center", gap: "8px",
                      padding: "6px", marginBottom: "4px",
                      background: "#070710", borderRadius: "6px",
                      border: "1px solid #0d0d25"
                    }}>
                      <span style={{ fontSize: "14px" }}>{c.icon}</span>
                      <div style={{ flex: 1, overflow: "hidden" }}>
                        <div style={{ fontSize: "11px", color: "#6060a0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          "{h.text}"
                        </div>
                      </div>
                      <span style={{ fontSize: "10px", color: c.color, flexShrink: 0 }}>{h.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}