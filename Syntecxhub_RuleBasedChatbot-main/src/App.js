import { useState, useRef, useEffect } from "react";

// ─── KNOWLEDGE BASE ───────────────────────────────────────────────────────────
const KNOWLEDGE_BASE = {
  "what is ai": "Artificial Intelligence (AI) is the simulation of human intelligence by machines — enabling them to learn, reason, and solve problems.",
  "what is machine learning": "Machine Learning is a subset of AI where algorithms learn patterns from data to make predictions without being explicitly programmed.",
  "what is deep learning": "Deep Learning uses neural networks with many layers to learn complex representations of data, powering things like image recognition and NLP.",
  "what is nlp": "Natural Language Processing (NLP) is the branch of AI that helps computers understand, interpret, and generate human language.",
  "what is neural network": "A neural network is a computing system loosely inspired by the brain, made up of layers of interconnected nodes that process information.",
  "what is python": "Python is a high-level programming language widely used in AI, data science, and web development due to its simplicity and vast libraries.",
  "what is syntecxhub": "SyntecxHub is a forward-thinking company bridging learning with practical experience through internship programs in AI, web dev, data science, and more!",
  "who made you": "I was built as part of the SyntecxHub AI Internship Program — Week 2, Project 1: Rule-Based Chatbot!",
};

// ─── INTENT RULES ─────────────────────────────────────────────────────────────
const INTENTS = [
  {
    name: "greeting",
    patterns: ["hello", "hi", "hey", "halo", "hai", "good morning", "good afternoon", "good evening", "howdy", "sup", "what's up"],
    responses: [
      "Hey there! 👋 I'm SyntecxBot. How can I help you today?",
      "Hello! Great to see you. What would you like to know?",
      "Hi! I'm here and ready to chat. Ask me anything! 😊",
      "Hey! Welcome. What's on your mind?",
    ],
  },
  {
    name: "farewell",
    patterns: ["bye", "goodbye", "see you", "later", "take care", "quit", "exit", "ciao", "daa", "dadah"],
    responses: [
      "Goodbye! Have a wonderful day! 👋",
      "See you later! Keep learning! 🚀",
      "Bye! It was great chatting with you. 😊",
      "Take care! Come back anytime!",
    ],
  },
  {
    name: "thanks",
    patterns: ["thank you", "thanks", "thx", "thank u", "makasih", "terima kasih", "ty", "appreciated"],
    responses: [
      "You're welcome! 😊 Anything else I can help with?",
      "Happy to help! Let me know if you need more.",
      "Anytime! That's what I'm here for. 🤖",
      "No problem at all! Keep the questions coming!",
    ],
  },
  {
    name: "help",
    patterns: ["help", "what can you do", "commands", "options", "menu", "assist", "support"],
    responses: [
      "I can help you with:\n📚 **AI Knowledge** — ask 'what is AI/ML/NLP'\n💬 **Small Talk** — greet me, tell me your mood\n🧠 **Trivia** — ask me anything!\n\nJust type naturally!",
    ],
  },
  {
    name: "mood_good",
    patterns: ["i'm good", "i am good", "doing well", "great", "fantastic", "awesome", "i'm fine", "baik", "bagus", "senang"],
    responses: [
      "That's wonderful to hear! 😄 Let's make it even better — what can I help with?",
      "Great! Positive vibes all around! ✨ What's on your mind?",
      "Glad you're doing well! Ready to learn something new?",
    ],
  },
  {
    name: "mood_bad",
    patterns: ["i'm sad", "not good", "bad day", "tired", "stressed", "bored", "sedih", "capek", "lelah", "bad"],
    responses: [
      "I'm sorry to hear that 😔 I hope things get better. Want to talk or learn something cool to cheer up?",
      "Hang in there! 💪 Even tough days pass. What can I do to help?",
      "That's okay — tough days happen. I'm here if you need anything!",
    ],
  },
  {
    name: "joke",
    patterns: ["tell me a joke", "joke", "funny", "make me laugh", "humor", "lucu"],
    responses: [
      "Why do programmers prefer dark mode? 😄 Because light attracts bugs!",
      "Why did the AI go to school? To improve its learning rate! 🤖",
      "How many programmers does it take to change a lightbulb? None — it's a hardware problem! 💡",
      "I asked my neural network to tell a joke. It said: 'Error 404: Humor not found.' 😂",
    ],
  },
  {
    name: "name",
    patterns: ["what is your name", "who are you", "your name", "nama kamu", "siapa kamu"],
    responses: [
      "I'm **SyntecxBot** 🤖 — your AI assistant built for the SyntecxHub internship program!",
      "My name is SyntecxBot! Built with rule-based pattern matching and a knowledge base. 💡",
    ],
  },
  {
    name: "age",
    patterns: ["how old are you", "your age", "when were you made", "umur kamu"],
    responses: [
      "I was just born this week as part of Week 2 of the SyntecxHub AI Internship! 🎉 So I'm very fresh!",
    ],
  },
  {
    name: "weather",
    patterns: ["weather", "cuaca", "rain", "sunny", "hot", "cold"],
    responses: [
      "I can't check live weather, but I heard Jakarta is usually warm! ☀️ Try Google for the latest forecast.",
    ],
  },
  {
    name: "unknown",
    patterns: [],
    responses: [
      "Hmm, I'm not sure about that one 🤔 Try asking about AI topics or type 'help' to see what I can do!",
      "That's a tough one! I'm still learning 😅 Try 'what is AI' or 'tell me a joke'!",
      "I didn't quite catch that. Type 'help' to see what I can answer!",
    ],
  },
];

// ─── MATCHING ENGINE ──────────────────────────────────────────────────────────
function getIntent(input) {
  const lower = input.toLowerCase().trim();

  // Check knowledge base first
  for (const [key, value] of Object.entries(KNOWLEDGE_BASE)) {
    if (lower.includes(key) || key.includes(lower)) {
      return { type: "knowledge", response: value };
    }
  }

  // Match intents
  for (const intent of INTENTS) {
    if (intent.name === "unknown") continue;
    for (const pattern of intent.patterns) {
      if (lower.includes(pattern)) {
        const response = intent.responses[Math.floor(Math.random() * intent.responses.length)];
        return { type: intent.name, response };
      }
    }
  }

  // Fallback
  const fallbacks = INTENTS.find(i => i.name === "unknown").responses;
  return { type: "unknown", response: fallbacks[Math.floor(Math.random() * fallbacks.length)] };
}

const INTENT_COLORS = {
  greeting: "#22c55e", farewell: "#f97316", thanks: "#06b6d4",
  help: "#a855f7", mood_good: "#facc15", mood_bad: "#f87171",
  joke: "#fb923c", name: "#60a5fa", age: "#c084fc",
  knowledge: "#34d399", weather: "#38bdf8", unknown: "#6b7280",
};

const SUGGESTIONS = ["What is AI?", "What is ML?", "Tell me a joke", "Help", "What is NLP?", "Who made you?"];

export default function Chatbot() {
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hey! 👋 I'm **SyntecxBot**, your AI assistant. Ask me about AI, machine learning, or just have a chat! Type 'help' to get started.", intent: "greeting", time: new Date() }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput("");

    const userMsg = { from: "user", text: msg, time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      const { type, response } = getIntent(msg);
      setIsTyping(false);
      setMessages(prev => [...prev, { from: "bot", text: response, intent: type, time: new Date() }]);
    }, 600 + Math.random() * 400);
  };

  const formatText = (text) => {
    return text.split("**").map((part, i) =>
      i % 2 === 1 ? <strong key={i} style={{ color: "#c084fc" }}>{part}</strong> : part
    );
  };

  const formatTime = (date) =>
    date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  return (
    <div style={{
      minHeight: "100vh", background: "#07070f",
      fontFamily: "'Inter', sans-serif", display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: "16px"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Syne:wght@700;800&display=swap" rel="stylesheet" />

      <div style={{
        width: "100%", maxWidth: "700px",
        background: "#0d0d1a", borderRadius: "20px",
        border: "1px solid #1a1a3a", overflow: "hidden",
        boxShadow: "0 25px 60px #000a",
        display: "flex", flexDirection: "column", height: "88vh"
      }}>
        {/* Header */}
        <div style={{
          background: "linear-gradient(135deg, #0f0c29, #1a1050)",
          padding: "16px 20px", borderBottom: "1px solid #1a1a3a",
          display: "flex", alignItems: "center", gap: "12px"
        }}>
          <div style={{
            width: "42px", height: "42px", borderRadius: "50%",
            background: "linear-gradient(135deg, #7c3aed, #06b6d4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "20px", boxShadow: "0 0 16px #7c3aed66"
          }}>🤖</div>
          <div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: "16px", fontWeight: 800, color: "#e0e0ff" }}>
              SyntecxBot
            </div>
            <div style={{ fontSize: "11px", color: "#22c55e", display: "flex", alignItems: "center", gap: "4px" }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
              Online · Rule-Based AI
            </div>
          </div>
          <div style={{ marginLeft: "auto", fontSize: "10px", color: "#303060", textAlign: "right" }}>
            SyntecxHub Internship<br/>Week 2 · Project 1
          </div>
        </div>

        {/* Messages */}
        <div style={{
          flex: 1, overflowY: "auto", padding: "16px",
          display: "flex", flexDirection: "column", gap: "12px"
        }}>
          {messages.map((msg, i) => (
            <div key={i} style={{
              display: "flex", flexDirection: msg.from === "user" ? "row-reverse" : "row",
              alignItems: "flex-end", gap: "8px"
            }}>
              {msg.from === "bot" && (
                <div style={{
                  width: "28px", height: "28px", borderRadius: "50%",
                  background: "linear-gradient(135deg, #7c3aed, #06b6d4)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "13px", flexShrink: 0
                }}>🤖</div>
              )}
              <div style={{ maxWidth: "75%" }}>
                <div style={{
                  padding: "10px 14px", borderRadius: msg.from === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                  background: msg.from === "user"
                    ? "linear-gradient(135deg, #7c3aed, #4f46e5)"
                    : "#13132a",
                  border: msg.from === "bot" ? "1px solid #1a1a4a" : "none",
                  color: "#e0e0ff", fontSize: "13px", lineHeight: "1.6",
                  whiteSpace: "pre-line"
                }}>
                  {formatText(msg.text)}
                </div>
                <div style={{
                  fontSize: "10px", color: "#303060", marginTop: "3px",
                  textAlign: msg.from === "user" ? "right" : "left",
                  display: "flex", alignItems: "center", gap: "6px",
                  justifyContent: msg.from === "user" ? "flex-end" : "flex-start"
                }}>
                  {msg.intent && msg.from === "bot" && (
                    <span style={{
                      padding: "1px 6px", borderRadius: "8px",
                      background: (INTENT_COLORS[msg.intent] || "#6b7280") + "22",
                      color: INTENT_COLORS[msg.intent] || "#6b7280",
                      border: `1px solid ${(INTENT_COLORS[msg.intent] || "#6b7280")}44`,
                      fontSize: "9px"
                    }}>
                      #{msg.intent}
                    </span>
                  )}
                  {formatTime(msg.time)}
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div style={{ display: "flex", alignItems: "flex-end", gap: "8px" }}>
              <div style={{
                width: "28px", height: "28px", borderRadius: "50%",
                background: "linear-gradient(135deg, #7c3aed, #06b6d4)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px"
              }}>🤖</div>
              <div style={{
                padding: "12px 16px", background: "#13132a", borderRadius: "18px 18px 18px 4px",
                border: "1px solid #1a1a4a", display: "flex", gap: "4px", alignItems: "center"
              }}>
                {[0,1,2].map(i => (
                  <div key={i} style={{
                    width: "7px", height: "7px", borderRadius: "50%",
                    background: "#7c3aed",
                    animation: `bounce 1s ${i * 0.2}s infinite`
                  }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions */}
        <div style={{
          padding: "8px 16px", display: "flex", gap: "6px", flexWrap: "wrap",
          borderTop: "1px solid #0d0d25"
        }}>
          {SUGGESTIONS.map(s => (
            <button key={s} onClick={() => sendMessage(s)}
              style={{
                padding: "4px 10px", borderRadius: "12px",
                background: "#0d0d25", border: "1px solid #1a1a3a",
                color: "#6060a0", fontSize: "11px", cursor: "pointer",
                transition: "all 0.2s"
              }}
              onMouseOver={e => { e.target.style.borderColor = "#7c3aed"; e.target.style.color = "#c084fc"; }}
              onMouseOut={e => { e.target.style.borderColor = "#1a1a3a"; e.target.style.color = "#6060a0"; }}
            >{s}</button>
          ))}
        </div>

        {/* Input */}
        <div style={{
          padding: "12px 16px", borderTop: "1px solid #1a1a3a",
          display: "flex", gap: "10px", background: "#0a0a18"
        }}>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            placeholder="Type a message..."
            style={{
              flex: 1, padding: "10px 16px", borderRadius: "24px",
              background: "#13132a", border: "1px solid #1a1a4a",
              color: "#e0e0ff", fontSize: "13px", outline: "none",
              fontFamily: "'Inter', sans-serif"
            }}
          />
          <button onClick={() => sendMessage()}
            style={{
              width: "42px", height: "42px", borderRadius: "50%",
              background: "linear-gradient(135deg, #7c3aed, #06b6d4)",
              border: "none", cursor: "pointer", fontSize: "16px",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 0 12px #7c3aed66"
            }}>➤</button>
        </div>
      </div>

      <style>{`
        @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:#0a0a18}
        ::-webkit-scrollbar-thumb{background:#1a1a4a;border-radius:2px}
      `}</style>
    </div>
  );
}