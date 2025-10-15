
const API_KEY = "AIzaSyBElwbzMxEE5UudGPx5DH1y5ku7Zql0M";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=AIzaSyBVs05XinaUqKg1p3IDswnS3GxmE-rGgi0`;
    
let conversationHistory = [];
let isProcessing = false;
let currentFile = null;
let chatHistory = [];

// Default settings
let settings = {
  name: "Friend",
  theme: "light",
  language: "en",
  sound: true,
  autoSave: true,
  typing: true
};

// Default profile
let profile = {
  fullName: "",
  email: "",
  bio: ""
};

// Element references
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");
const chatMessages = document.getElementById("chatMessages");
const welcomeScreen = document.getElementById("welcomeScreen");
const fileInput = document.getElementById("fileInput");
const filePreview = document.getElementById("filePreview");
const fileName = document.getElementById("fileName");
const removeFile = document.getElementById("removeFile");

/* ------------------ MEMORY SYSTEM ------------------ */
const memoryStorage = {};

function saveToMemory(key, data) {
  memoryStorage[key] = JSON.stringify(data);
}

function loadFromMemory(key) {
  const data = memoryStorage[key];
  return data ? JSON.parse(data) : null;
}

/* ------------------ LOAD SETTINGS & PROFILE ------------------ */
function loadData() {
  const savedSettings = loadFromMemory("settings");
  if (savedSettings) {
    settings = savedSettings;
    updateSettingsUI();
  }

  const savedProfile = loadFromMemory("profile");
  if (savedProfile) {
    profile = savedProfile;
    updateProfileUI();
  }

  const savedHistory = loadFromMemory("chatHistory");
  if (savedHistory) chatHistory = savedHistory;

  document.getElementById("userName").textContent = settings.name;
}

/* ------------------ UPDATE UI ------------------ */
function updateSettingsUI() {
  document.getElementById("settingName").value = settings.name;
  document.getElementById("settingTheme").value = settings.theme;
  document.getElementById("settingLanguage").value = settings.language;
  document.getElementById("settingSound").checked = settings.sound;
  document.getElementById("settingAutoSave").checked = settings.autoSave;
  document.getElementById("settingTyping").checked = settings.typing;
}

function updateProfileUI() {
  document.getElementById("profileName").value = profile.fullName;
  document.getElementById("profileEmail").value = profile.email;
  document.getElementById("profileBio").value = profile.bio;
}

/* ------------------ SAVE SETTINGS & PROFILE ------------------ */
function saveSettings() {
  settings.name = document.getElementById("settingName").value || "Friend";
  settings.theme = document.getElementById("settingTheme").value;
  settings.language = document.getElementById("settingLanguage").value;
  settings.sound = document.getElementById("settingSound").checked;
  settings.autoSave = document.getElementById("settingAutoSave").checked;
  settings.typing = document.getElementById("settingTyping").checked;

  saveToMemory("settings", settings);
  document.getElementById("userName").textContent = settings.name;

  closeModal();
  showNotification("Settings saved successfully!");
}

function saveProfile() {
  profile.fullName = document.getElementById("profileName").value;
  profile.email = document.getElementById("profileEmail").value;
  profile.bio = document.getElementById("profileBio").value;

  saveToMemory("profile", profile);
  closeModal();
  showNotification("Profile updated successfully!");
}

/* ------------------ NOTIFICATIONS ------------------ */
function showNotification(message) {
  const notification = document.createElement("div");
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #e07a5f, #f4a261);
    color: white;
    padding: 1rem 1.5rem;
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.2);
    z-index: 10000;
    animation: slideIn 0.3s ease;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = "slideOut 0.3s ease";
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

/* ------------------ MESSAGE HANDLING ------------------ */
function addMessage(text, isUser = false, fileData = null) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${isUser ? "user" : "assistant"}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.innerHTML = isUser
    ? '<i class="fa-solid fa-user"></i>'
    : '<i class="fa-solid fa-robot"></i>';

  const content = document.createElement("div");
  content.className = "message-content";

  if (!isUser) {
    // Typing animation for bot messages (supports markdown)
    content.innerHTML = "";
    let index = 0;
    const speed = settings.typing ? 2 : 0; // smaller = faster
    const formattedText = formatMarkdown(text);

    const typeWriter = () => {
      if (speed === 0) {
        content.innerHTML = formattedText;
        scrollToBottom();
        Prism?.highlightAllUnder?.(content);
        return;
      }

      if (index < formattedText.length) {
        content.innerHTML = formattedText.slice(0, index + 1);
        index++;
        setTimeout(typeWriter, speed);
        if (index % 10 === 0) scrollToBottom();
      } else {
        scrollToBottom();
        Prism?.highlightAllUnder?.(content);
      }
    };

    setTimeout(typeWriter, 0);
  } else {
    content.textContent = text;
  }

  if (fileData && isUser) {
    const fileDiv = document.createElement("div");
    fileDiv.className = "message-file";
    fileDiv.innerHTML = `<i class="fa-solid fa-file"></i> ${fileData.name}`;
    content.appendChild(fileDiv);
  }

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

/* ------------------ MARKDOWN PARSER ------------------ */
function formatMarkdown(text) {
  text = text.replace(/```(\w+)?\n([\s\S]*?)```/g, (m, lang, code) =>
    `<pre><code class="language-${lang || "plaintext"}">${escapeHTML(code)}</code></pre>`
  );
  text = text.replace(/`([^`]+)`/g, "<code>$1</code>");
  text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");
  text = text.replace(/\n/g, "<br>");
  return text;
}

function escapeHTML(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/* ------------------ LOADING ANIMATION ------------------ */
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

/* ------------------ SCROLL HELPER ------------------ */
function scrollToBottom() {
  const chatContainer = document.querySelector(".chat-container");
  setTimeout(() => {
    chatContainer.scrollTo({ top: chatContainer.scrollHeight, behavior: "smooth" });
  }, 100);
}

/* ------------------ MAIN CHAT FUNCTION ------------------ */
async function askGemini() {
  const question = questionInput.value.trim();
  if (!question || isProcessing) return;

  isProcessing = true;
  sendBtn.disabled = true;
  welcomeScreen.classList.add("hidden");

  const fileData = currentFile ? { name: currentFile.name, type: currentFile.type } : null;
  addMessage(question, true, fileData);
  conversationHistory.push({ role: "user", text: question, file: fileData });

  questionInput.value = "";
  clearFile();

  if (settings.typing) addLoadingMessage();

  try {
    let prompt = question;
    if (currentFile) {
      prompt += `\n\n[Note: User attached a file: ${currentFile.name}. File processing coming soon.]`;
    }

    // Call Gemini API securely
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048
        }
      })
    });

    if (!response.ok) throw new Error(`API request failed: ${response.status}`);

    const data = await response.json();
    removeLoadingMessage();

    if (data.candidates?.length > 0) {
      const answer = data.candidates[0].content.parts[0].text;
      addMessage(formatMarkdown(answer));
      conversationHistory.push({ role: "assistant", text: answer });

      if (settings.autoSave && conversationHistory.length > 0) saveChatToHistory();
    } else {
      addMessage("I couldn’t generate a response. Please try again.");
    }
  } catch (error) {
    console.error("Error:", error);
    removeLoadingMessage();

    const errorContent = addMessage(
      "⚠️ Connection error. Please check your internet and try again."
    );
    errorContent.style.background = "#fee";
    errorContent.style.color = "#c33";
    errorContent.style.borderLeft = "4px solid #c33";
  } finally {
    isProcessing = false;
    sendBtn.disabled = false;
    questionInput.focus();
  }
}

/* ------------------ CHAT HISTORY FUNCTIONS ------------------ */
// (unchanged — same as your working version)
function saveChatToHistory() { /* ... */ }
function loadChatHistory(index) { /* ... */ }
function deleteChatHistory(index, event) { /* ... */ }
function updateHistoryUI() { /* ... */ }
function startNewChat() { /* ... */ }

/* ------------------ FILE HANDLING ------------------ */
function clearFile() {
  currentFile = null;
  filePreview.style.display = "none";
  fileInput.value = "";
}

fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    currentFile = file;
    fileName.textContent = file.name;
    filePreview.style.display = "flex";
    showNotification(`File attached: ${file.name}`);
  }
});

removeFile.addEventListener("click", (e) => {
  e.preventDefault();
  clearFile();
  showNotification("File removed");
});

/* ------------------ MODALS ------------------ */
function showModal(modalId) {
  if (modalId === "historyModal") updateHistoryUI();
  document.getElementById(modalId).classList.add("show");
}
function closeModal() {
  document.querySelectorAll(".modal").forEach((m) => m.classList.remove("show"));
}

/* ------------------ EVENT LISTENERS ------------------ */
sendBtn.addEventListener("click", askGemini);
questionInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    askGemini();
  }
});
document.querySelectorAll(".tag").forEach((tag) =>
  tag.addEventListener("click", () => {
    const prompt = tag.getAttribute("data-prompt");
    questionInput.value = prompt;
    questionInput.focus();
  })
);
document.getElementById("newChatBtn").addEventListener("click", startNewChat);
document.getElementById("settingsBtn").addEventListener("click", () => showModal("settingsModal"));
document.getElementById("historyBtn").addEventListener("click", () => showModal("historyModal"));
document.getElementById("profileBtn").addEventListener("click", () => showModal("profileModal"));
document.getElementById("upgradeLink").addEventListener("click", (e) => {
  e.preventDefault();
  alert(
    "Upgrade to Pro for:\n\n✨ Unlimited messages\n🚀 Faster responses\n📁 Larger file uploads\n🎨 Custom themes\n💎 Priority support\n\nComing soon!"
  );
});
document.querySelectorAll(".modal").forEach((modal) =>
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  })
);

/* ------------------ INITIALIZE ------------------ */
loadData();
questionInput.focus();
