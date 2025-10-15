
const API_KEY = "AIzaSyBElwbzMxEE5UudGPx5DH1y5ku7Zql0M";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=AIzaSyBVs05XinaUqKg1p3IDswnS3GxmE-rGgi0`;

let conversationHistory = [];
let chatHistory = [];
let settings = { shortMode: true }; // short answers by default
let currentFile = null;

// --------------- UI References ---------------
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");
const chatMessages = document.getElementById("chatMessages");
const fileInput = document.getElementById("fileInput");
const fileName = document.getElementById("fileName");
const removeFile = document.getElementById("removeFile");

// --------------- Message Rendering ---------------
function addMessage(text, isUser = false, fileData = null) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${isUser ? "user" : "assistant"}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.innerHTML = isUser ? '<i class="fa-solid fa-user"></i>' : '<i class="fa-solid fa-robot"></i>';

  const content = document.createElement("div");
  content.className = "message-content";

  if (!isUser) {
    // Bot typing animation
    const formattedText = formatMarkdown(text);
    content.innerHTML = "";
    let index = 0;
    const speed = 2; // typing speed (lower = faster)

    const typeWriter = () => {
      if (index < formattedText.length) {
        content.innerHTML = formattedText.slice(0, index + 1);
        index++;
        setTimeout(typeWriter, speed);
        if (index % 10 === 0) scrollToBottom();
      } else {
        Prism?.highlightAllUnder?.(content);
        scrollToBottom();
      }
    };

    setTimeout(typeWriter, 0);
  } else {
    content.textContent = text;
  }

  // If user uploaded a file
  if (fileData && isUser) {
    const fileDiv = document.createElement("div");
    fileDiv.className = "message-file";
    fileDiv.innerHTML = `<i class="fa-solid fa-file"></i> ${fileData.name}`;
    content.appendChild(fileDiv);
  }

  // Order of avatar/content
  if (isUser) {
    messageDiv.appendChild(content);
    messageDiv.appendChild(avatar);
  } else {
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
  }

  chatMessages.appendChild(messageDiv);
  scrollToBottom();
  return content;
}

function formatMarkdown(text) {
  // Preserve newlines early
  text = text.replace(/\r\n/g, "\n");

  // Code blocks ```js ... ```
  text = text.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
    // Escape HTML inside code to avoid collapsing or rendering issues
    const escaped = code
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<pre><code class="language-${lang || "plaintext"}">${escaped}</code></pre>`;
  });

  // Inline code `code`
  text = text.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Normal text newlines → <br> (but NOT inside <pre>)
  const parts = text.split(/(<pre[\s\S]*?<\/pre>)/g);
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i].startsWith("<pre")) {
      parts[i] = parts[i].replace(/\n/g, "<br>");
    }
  }
  return parts.join("");
}


function escapeHTML(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function scrollToBottom() {
  const chatContainer = document.querySelector(".chat-container");
  setTimeout(() => {
    chatContainer.scrollTo({
      top: chatContainer.scrollHeight,
      behavior: "smooth",
    });
  }, 100);
}

function addLoadingMessage() {
  const messageDiv = document.createElement("div");
  messageDiv.className = "message assistant";
  messageDiv.id = "loadingMessage";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.innerHTML = '<i class="fa-solid fa-robot"></i>';

  const content = document.createElement("div");
  content.className = "message-content loading";
  content.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';

  messageDiv.appendChild(avatar);
  messageDiv.appendChild(content);
  chatMessages.appendChild(messageDiv);
  scrollToBottom();

  return messageDiv;
}

function removeLoadingMessage() {
  const loading = document.getElementById("loadingMessage");
  if (loading) loading.remove();
}

// --------------- Core Function: Ask Gemini ---------------
async function askGemini() {
  const question = questionInput.value.trim();
  if (!question) return;

  addMessage(question, true, currentFile);
  questionInput.value = "";

  if (currentFile) {
    fileInput.value = "";
    fileName.textContent = "";
    removeFile.style.display = "none";
    currentFile = null;
  }

  const loading = addLoadingMessage();

  try {
    // Append short/long mode instruction
    const modeInstruction = settings.shortMode
      ? "Give a short, concise answer unless I specifically ask for details."
      : "Give a detailed, comprehensive answer.";

    const prompt = `${modeInstruction}\n\nUser: ${question}`;

    // ⚠️ Replace 'YOUR_API_KEY_HERE' with your actual Gemini API key when testing locally.
    const response = await fetch(API_URL.replace("YOUR_API_KEY_HERE", "YOUR_REAL_KEY"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 400,
        },
      }),
    });

    const data = await response.json();
    removeLoadingMessage();

    if (data.candidates && data.candidates[0].content.parts[0].text) {
      const botReply = data.candidates[0].content.parts[0].text.trim();
      addMessage(botReply, false);
    } else {
      addMessage("⚠️ No response received from Gemini API.", false);
    }
  } catch (error) {
    removeLoadingMessage();
    addMessage("⚠️ Error fetching response. Check your API key or connection.", false);
  }
}

// --------------- Event Listeners ---------------
sendBtn.addEventListener("click", askGemini);

questionInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    askGemini();
  }
});

fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    currentFile = file;
    fileName.textContent = file.name;
    removeFile.style.display = "inline";
  }
});

removeFile.addEventListener("click", () => {
  currentFile = null;
  fileInput.value = "";
  fileName.textContent = "";
  removeFile.style.display = "none";
});

// Toggle short/detailed mode example (optional UI switch)
document.getElementById("toggleModeBtn")?.addEventListener("click", () => {
  settings.shortMode = !settings.shortMode;
  const mode = settings.shortMode ? "Short" : "Detailed";
  alert(`Answer mode switched to: ${mode}`);
});

// --------------- Initialization ---------------
questionInput.focus();
