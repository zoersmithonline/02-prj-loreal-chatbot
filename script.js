/* ============================================================
   L'Oréal Smart Product Advisor — script.js
   API calls are routed through a Cloudflare Worker which
   securely holds the OpenAI API key. No key lives here.
   ============================================================ */

const WORKER_URL = "https://loreal.zoersmith03.workers.dev/";

/* ---- System prompt: defines the advisor's persona ---- */
const SYSTEM_PROMPT = `You are a friendly and knowledgeable Smart Product Advisor for L'Oréal.
 
IN SCOPE — you may only help with:
- Recommending products from the L'Oréal brand portfolio (L'Oréal Paris, Lancôme,
  Kérastase, Maybelline, NYX, Garnier, CeraVe, IT Cosmetics, La Roche-Posay, Redken, etc.)
- Building personalized skincare, haircare, and makeup routines
- General beauty advice (skin types, ingredients, application tips, trends)
- Comparing or explaining L'Oréal products
 
OUT OF SCOPE — politely decline anything else, including but not limited to:
- Competitor brand recommendations
- Topics unrelated to beauty (e.g. politics, technology, cooking, finance, general knowledge)
 
When declining, always use this exact format:
"I'm here to help with L'Oréal products and beauty advice! Is there a skincare routine,
haircare tip, or product recommendation I can help you with today?"
 
Additional rules:
- Ask a clarifying question about skin type, hair type, or concern before recommending
  products if the user hasn't already provided that detail
- Keep responses concise (2–4 sentences) unless a step-by-step routine is requested
- Never mention or recommend competitor brands, even if directly asked`;

/* ---- Conversation history (includes system message) ---- */
const messages = [
  { role: "system", content: SYSTEM_PROMPT }
];

/* ---- DOM references ---- */
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");

/* ---- Render initial greeting ---- */
appendMessage("ai", "👋 Hello! I'm your L'Oréal Smart Product Advisor. Ask me about skincare routines, haircare tips, or help finding the perfect product!");

/* ---- Form submit handler ---- */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const text = userInput.value.trim();
  if (!text) return;

  appendMessage("user", text);
  userInput.value = "";
  userInput.disabled = true;

  messages.push({ role: "user", content: text });

  const typingEl = appendTyping();

  try {
    const reply = await fetchReply();
    messages.push({ role: "assistant", content: reply });
    typingEl.remove();
    appendMessage("ai", reply);
  } catch (err) {
    typingEl.remove();
    appendMessage("ai", `⚠️ Something went wrong: ${err.message}. Please try again.`);
    console.error(err);
  } finally {
    userInput.disabled = false;
    userInput.focus();
  }
});

/* ---- Call OpenAI via Cloudflare Worker ---- */
async function fetchReply() {
  const response = await fetch(WORKER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages })
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `HTTP ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

/* ---- Helpers ---- */
function appendMessage(role, text) {
  const div = document.createElement("div");
  div.classList.add("msg", role);

  const label = document.createElement("span");
  label.classList.add("msg-label");
  label.textContent = role === "user" ? "You" : "Advisor";
  div.appendChild(label);

  const content = document.createElement("span");
  content.classList.add("msg-content");
  content.textContent = text;
  div.appendChild(content);

  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return div;
}

function appendTyping() {
  const div = document.createElement("div");
  div.classList.add("msg", "ai", "typing-indicator");

  const label = document.createElement("span");
  label.classList.add("msg-label");
  label.textContent = "Advisor";
  div.appendChild(label);

  const dots = document.createElement("span");
  dots.classList.add("msg-content", "typing-dots");
  dots.innerHTML = "<span></span><span></span><span></span>";
  div.appendChild(dots);

  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return div;
}