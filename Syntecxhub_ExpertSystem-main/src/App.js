import { useState, useRef, useEffect } from "react";

// ─── KNOWLEDGE BASE ───────────────────────────────────────────────────────────
const RULES = [
  // Flu chain
  { id: "R1",  if: ["fever", "cough"],                          then: "possible_flu",        explain: "Fever + Cough → Possible Flu" },
  { id: "R2",  if: ["possible_flu", "body_ache"],               then: "flu",                 explain: "Possible Flu + Body Ache → Flu Confirmed" },
  { id: "R3",  if: ["flu", "fatigue"],                          then: "severe_flu",          explain: "Flu + Fatigue → Severe Flu" },

  // Cold chain
  { id: "R4",  if: ["runny_nose", "sneezing"],                  then: "possible_cold",       explain: "Runny Nose + Sneezing → Possible Cold" },
  { id: "R5",  if: ["possible_cold", "sore_throat"],            then: "common_cold",         explain: "Possible Cold + Sore Throat → Common Cold" },

  // COVID chain
  { id: "R6",  if: ["fever", "loss_of_smell"],                  then: "possible_covid",      explain: "Fever + Loss of Smell → Possible COVID-19" },
  { id: "R7",  if: ["possible_covid", "cough"],                 then: "covid_19",            explain: "Possible COVID + Cough → COVID-19 Suspected" },
  { id: "R8",  if: ["covid_19", "shortness_of_breath"],         then: "severe_covid",        explain: "COVID-19 + Shortness of Breath → Severe COVID" },

  // Allergy chain
  { id: "R9",  if: ["sneezing", "watery_eyes"],                 then: "possible_allergy",    explain: "Sneezing + Watery Eyes → Possible Allergy" },
  { id: "R10", if: ["possible_allergy", "itchy_skin"],          then: "allergic_reaction",   explain: "Possible Allergy + Itchy Skin → Allergic Reaction" },

  // Pneumonia chain
  { id: "R11", if: ["fever", "chest_pain"],                     then: "possible_pneumonia",  explain: "Fever + Chest Pain → Possible Pneumonia" },
  { id: "R12", if: ["possible_pneumonia", "shortness_of_breath"], then: "pneumonia",         explain: "Possible Pneumonia + Shortness of Breath → Pneumonia" },

  // Dengue chain
  { id: "R13", if: ["fever", "rash"],                           then: "possible_dengue",     explain: "Fever + Rash → Possible Dengue" },
  { id: "R14", if: ["possible_dengue", "body_ache"],            then: "dengue_fever",        explain: "Possible Dengue + Body Ache → Dengue Fever" },

  // Severity
  { id: "R15", if: ["severe_flu", "shortness_of_breath"],       then: "seek_emergency",      explain: "Severe Flu + Shortness of Breath → Seek Emergency" },
  { id: "R16", if: ["pneumonia"],                               then: "seek_doctor",         explain: "Pneumonia → See a Doctor Immediately" },
  { id: "R17", if: ["dengue_fever"],                            then: "seek_doctor",         explain: "Dengue Fever → See a Doctor Immediately" },
  { id: "R18", if: ["severe_covid"],                            then: "seek_emergency",      explain: "Severe COVID → Seek Emergency Care" },
  { id: "R19", if: ["common_cold"],                             then: "rest_and_hydrate",    explain: "Common Cold → Rest & Stay Hydrated" },
  { id: "R20", if: ["flu"],                                     then: "rest_and_medicine",   explain: "Flu → Rest & Take Medication" },
  { id: "R21", if: ["allergic_reaction"],                       then: "take_antihistamine",  explain: "Allergic Reaction → Take Antihistamine" },
];

const SYMPTOMS = [
  { id: "fever",               label: "🌡️ Fever",                group: "General" },
  { id: "cough",               label: "😮‍💨 Cough",               group: "Respiratory" },
  { id: "shortness_of_breath", label: "😤 Shortness of Breath",  group: "Respiratory" },
  { id: "sore_throat",         label: "🤒 Sore Throat",          group: "Throat" },
  { id: "runny_nose",          label: "🤧 Runny Nose",           group: "Nasal" },
  { id: "sneezing",            label: "🤧 Sneezing",             group: "Nasal" },
  { id: "body_ache",           label: "💪 Body Ache",            group: "General" },
  { id: "fatigue",             label: "😴 Fatigue",              group: "General" },
  { id: "loss_of_smell",       label: "👃 Loss of Smell",        group: "Sensory" },
  { id: "watery_eyes",         label: "👁️ Watery Eyes",          group: "Sensory" },
  { id: "itchy_skin",          label: "🩺 Itchy Skin",           group: "Skin" },
  { id: "rash",                label: "🔴 Rash",                 group: "Skin" },
  { id: "chest_pain",          label: "💔 Chest Pain",           group: "Respiratory" },
];

const DIAGNOSIS_INFO = {
  flu:               { color: "#f97316", icon: "🤒", advice: "Rest, drink fluids, take fever reducers." },
  severe_flu:        { color: "#ef4444", icon: "🤕", advice: "Monitor closely. Consider antiviral medication." },
  common_cold:       { color: "#22c55e", icon: "🤧", advice: "Rest, stay warm, drink warm liquids." },
  covid_19:          { color: "#f59e0b", icon: "😷", advice: "Isolate immediately. Monitor oxygen levels." },
  severe_covid:      { color: "#dc2626", icon: "🚨", advice: "Seek emergency care immediately!" },
  allergic_reaction: { color: "#a855f7", icon: "🌿", advice: "Take antihistamine. Avoid allergen triggers." },
  pneumonia:         { color: "#ef4444", icon: "🫁", advice: "See a doctor. Antibiotics may be needed." },
  dengue_fever:      { color: "#f97316", icon: "🦟", advice: "Hospital monitoring required. No aspirin!" },
  possible_flu:      { color: "#fb923c", icon: "🌡️", advice: "Monitor symptoms. Rest and hydrate." },
  possible_cold:     { color: "#4ade80", icon: "🤧", advice: "Likely a cold developing. Stay warm." },
  possible_covid:    { color: "#fbbf24", icon: "⚠️", advice: "Get tested for COVID-19." },
  possible_allergy:  { color: "#c084fc", icon: "🌸", advice: "Identify and avoid potential allergens." },
  possible_pneumonia:{ color: "#f87171", icon: "🫁", advice: "Watch for worsening breathing." },
  possible_dengue:   { color: "#fb923c", icon: "🦟", advice: "Monitor platelet count. Stay hydrated." },
  seek_emergency:    { color: "#dc2626", icon: "🚑", advice: "GO TO EMERGENCY ROOM NOW!" },
  seek_doctor:       { color: "#f97316", icon: "👨‍⚕️", advice: "Schedule a doctor visit today." },
  rest_and_hydrate:  { color: "#22c55e", icon: "💧", advice: "Rest at home and drink plenty of fluids." },
  rest_and_medicine: { color: "#22c55e", icon: "💊", advice: "OTC medication + rest should help." },
  take_antihistamine:{ color: "#a855f7", icon: "💊", advice: "Antihistamines like cetirizine can help." },
};

function forwardChain(initialFacts) {
  const facts = new Set(initialFacts);
  const log = [];
  let changed = true;

  while (changed) {
    changed = false;
    for (const rule of RULES) {
      if (!facts.has(rule.then) && rule.if.every(f => facts.has(f))) {
        facts.add(rule.then);
        log.push({ rule: rule.id, explain: rule.explain, fired: rule.then, conditions: rule.if });
        changed = true;
      }
    }
  }

  return { facts: [...facts], log };
}

export default function ExpertSystem() {
  const [selected, setSelected] = useState(new Set());
  const [result, setResult] = useState(null);
  const [animLog, setAnimLog] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [animLog]);

  const toggleSymptom = (id) => {
    if (isRunning) return;
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
    setResult(null);
    setAnimLog([]);
  };

  const diagnose = () => {
    if (selected.size === 0) return;
    setIsRunning(true);
    setAnimLog([]);
    setResult(null);

    const { facts, log } = forwardChain([...selected]);

    // Animate log entries
    log.forEach((entry, i) => {
      setTimeout(() => {
        setAnimLog(prev => [...prev, entry]);
        if (i === log.length - 1) {
          setTimeout(() => {
            const diagnoses = facts.filter(f => !([...selected].includes(f)));
            setResult({ facts, diagnoses, log });
            setIsRunning(false);
          }, 400);
        }
      }, i * 500 + 200);
    });

    if (log.length === 0) {
      setResult({ facts: [...facts], diagnoses: [], log: [] });
      setIsRunning(false);
    }
  };

  const reset = () => {
    setSelected(new Set());
    setResult(null);
    setAnimLog([]);
    setIsRunning(false);
  };

  const groups = [...new Set(SYMPTOMS.map(s => s.group))];
  const finalDiagnoses = result?.diagnoses.filter(d => DIAGNOSIS_INFO[d]) || [];

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0f0c29, #1a1a2e, #16213e)",
      fontFamily: "'Courier New', monospace",
      color: "#e0e0ff",
      padding: "24px",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "28px" }}>
        <div style={{ fontSize: "11px", color: "#404080", letterSpacing: "4px", marginBottom: "6px" }}>
          SYNTECXHUB · AI INTERNSHIP · WEEK 1 · PROJECT 2
        </div>
        <h1 style={{
          fontFamily: "'Orbitron', sans-serif", fontSize: "26px", margin: 0,
          background: "linear-gradient(90deg, #00d4ff, #a855f7, #ff6b9d)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          letterSpacing: "2px"
        }}>RULE-BASED EXPERT SYSTEM</h1>
        <p style={{ color: "#5050a0", fontSize: "12px", margin: "6px 0 0" }}>
          Medical Diagnosis via Forward Chaining Inference
        </p>
      </div>

      <div style={{ display: "flex", gap: "20px", maxWidth: "1100px", margin: "0 auto", flexWrap: "wrap" }}>

        {/* LEFT — Symptom Input */}
        <div style={{ flex: "1", minWidth: "280px" }}>
          <div style={{
            background: "#0a0a1f", border: "1px solid #1e1e4a",
            borderRadius: "12px", padding: "18px"
          }}>
            <div style={{ fontSize: "11px", color: "#4040a0", letterSpacing: "3px", marginBottom: "14px" }}>
              ◆ SELECT SYMPTOMS
            </div>

            {groups.map(group => (
              <div key={group} style={{ marginBottom: "14px" }}>
                <div style={{ fontSize: "10px", color: "#303070", marginBottom: "8px", letterSpacing: "2px" }}>
                  — {group.toUpperCase()} —
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {SYMPTOMS.filter(s => s.group === group).map(s => (
                    <button key={s.id}
                      onClick={() => toggleSymptom(s.id)}
                      style={{
                        padding: "6px 12px", borderRadius: "20px", cursor: "pointer",
                        fontSize: "11px", fontFamily: "'Share Tech Mono', monospace",
                        background: selected.has(s.id) ? "#1a0a4a" : "#0d0d25",
                        border: selected.has(s.id) ? "1px solid #a855f7" : "1px solid #1e1e4a",
                        color: selected.has(s.id) ? "#c084fc" : "#5050a0",
                        transition: "all 0.2s",
                        boxShadow: selected.has(s.id) ? "0 0 8px #a855f744" : "none"
                      }}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div style={{ marginTop: "16px", display: "flex", gap: "10px" }}>
              <button onClick={diagnose} disabled={isRunning || selected.size === 0}
                style={{
                  flex: 1, padding: "12px",
                  background: selected.size > 0 && !isRunning ? "linear-gradient(135deg, #1a0a4a, #2a0a6a)" : "#0d0d25",
                  border: "1px solid " + (selected.size > 0 ? "#a855f7" : "#1e1e4a"),
                  borderRadius: "8px", color: selected.size > 0 ? "#c084fc" : "#303070",
                  fontFamily: "'Orbitron', sans-serif", fontSize: "12px",
                  cursor: selected.size > 0 && !isRunning ? "pointer" : "not-allowed",
                  letterSpacing: "1px"
                }}>
                {isRunning ? "INFERRING..." : "▶ DIAGNOSE"}
              </button>
              <button onClick={reset}
                style={{
                  padding: "12px 16px",
                  background: "#0d0d25", border: "1px solid #1e1e4a",
                  borderRadius: "8px", color: "#404080",
                  fontFamily: "'Share Tech Mono', monospace", fontSize: "12px",
                  cursor: "pointer"
                }}>
                RESET
              </button>
            </div>

            {selected.size > 0 && (
              <div style={{ marginTop: "10px", fontSize: "11px", color: "#4040a0" }}>
                {selected.size} symptom(s) selected: {[...selected].join(", ")}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT — Inference Log + Results */}
        <div style={{ flex: "1.2", minWidth: "300px", display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* Inference Log */}
          <div style={{
            background: "#050510", border: "1px solid #1e1e4a",
            borderRadius: "12px", padding: "18px"
          }}>
            <div style={{ fontSize: "11px", color: "#4040a0", letterSpacing: "3px", marginBottom: "12px" }}>
              ◆ INFERENCE ENGINE LOG
            </div>
            <div ref={logRef} style={{
              height: "200px", overflowY: "auto",
              fontFamily: "'Share Tech Mono', monospace", fontSize: "11px",
              lineHeight: "1.8"
            }}>
              {animLog.length === 0 && !isRunning && (
                <div style={{ color: "#202050" }}>{">"} Awaiting input... Select symptoms and click DIAGNOSE.</div>
              )}
              {animLog.map((entry, i) => (
                <div key={i} style={{
                  marginBottom: "8px", padding: "8px",
                  background: "#0a0a20", borderRadius: "6px",
                  borderLeft: "2px solid #a855f7",
                  animation: "fadeIn 0.3s ease"
                }}>
                  <span style={{ color: "#604090" }}>[{entry.rule}] </span>
                  <span style={{ color: "#8060c0" }}>IF </span>
                  <span style={{ color: "#60a0ff" }}>{entry.conditions.join(" ∧ ")}</span>
                  <span style={{ color: "#8060c0" }}> → THEN </span>
                  <span style={{ color: "#c084fc", fontWeight: "bold" }}>{entry.fired}</span>
                  <div style={{ color: "#404080", fontSize: "10px", marginTop: "2px" }}>
                    ↳ {entry.explain}
                  </div>
                </div>
              ))}
              {isRunning && (
                <div style={{ color: "#604090" }}>{">"} <span style={{ animation: "blink 1s infinite" }}>processing...</span></div>
              )}
              {result && animLog.length === 0 && (
                <div style={{ color: "#404080" }}>{">"} No rules fired. Insufficient data for inference.</div>
              )}
            </div>
          </div>

          {/* Results */}
          {result && (
            <div style={{
              background: "#050510", border: "1px solid #1e1e4a",
              borderRadius: "12px", padding: "18px"
            }}>
              <div style={{ fontSize: "11px", color: "#4040a0", letterSpacing: "3px", marginBottom: "14px" }}>
                ◆ DIAGNOSIS RESULTS
              </div>

              {finalDiagnoses.length === 0 ? (
                <div style={{
                  padding: "16px", background: "#0a0a20", borderRadius: "8px",
                  color: "#4040a0", fontSize: "12px", textAlign: "center"
                }}>
                  ⚠️ No conclusive diagnosis. Try adding more symptoms.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {finalDiagnoses.map(d => {
                    const info = DIAGNOSIS_INFO[d];
                    return (
                      <div key={d} style={{
                        padding: "12px 14px",
                        background: info.color + "15",
                        border: `1px solid ${info.color}44`,
                        borderRadius: "8px",
                        borderLeft: `3px solid ${info.color}`
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span style={{ fontSize: "20px" }}>{info.icon}</span>
                          <div>
                            <div style={{
                              color: info.color, fontFamily: "'Orbitron', sans-serif",
                              fontSize: "13px", letterSpacing: "1px"
                            }}>
                              {d.replace(/_/g, " ").toUpperCase()}
                            </div>
                            <div style={{ color: "#8080b0", fontSize: "11px", marginTop: "3px" }}>
                              {info.advice}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div style={{ marginTop: "14px", fontSize: "10px", color: "#303060", lineHeight: "1.6" }}>
                ⚠️ This is an educational AI system only. Always consult a real doctor for medical advice.
              </div>
            </div>
          )}

          {/* Rules Summary */}
          <div style={{
            background: "#050510", border: "1px solid #1e1e4a",
            borderRadius: "12px", padding: "18px"
          }}>
            <div style={{ fontSize: "11px", color: "#4040a0", letterSpacing: "3px", marginBottom: "10px" }}>
              ◆ KNOWLEDGE BASE ({RULES.length} RULES)
            </div>
            <div style={{ maxHeight: "150px", overflowY: "auto" }}>
              {RULES.map(r => (
                <div key={r.id} style={{
                  fontSize: "10px", color: "#303060", padding: "3px 0",
                  borderBottom: "1px solid #0d0d25", fontFamily: "'Share Tech Mono', monospace"
                }}>
                  <span style={{ color: "#502080" }}>{r.id}: </span>
                  {r.explain}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0a0a1f; }
        ::-webkit-scrollbar-thumb { background: #2a2a5a; border-radius: 2px; }
      `}</style>
    </div>
  );
}
