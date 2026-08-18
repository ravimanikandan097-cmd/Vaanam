const state = {
  chats: JSON.parse(localStorage.getItem("vaanam_chats") || "[]"),
  currentChat: null,
  busy: false
};

const messagesEl = document.getElementById("messages");
const input = document.getElementById("message");

function saveChats() {
  localStorage.setItem("vaanam_chats", JSON.stringify(state.chats));
}

function newChat() {
  state.currentChat = {
    id: Date.now(),
    title: "New chat",
    messages: []
  };

  state.chats.unshift(state.currentChat);
  saveChats();
  render();
}

function getCurrentChat() {
  if (!state.currentChat) newChat();
  return state.currentChat;
}

function addMessage(role, text) {
  const chat = getCurrentChat();

  chat.messages.push({
    role,
    text,
    time: Date.now()
  });

  if (role === "user" && chat.title === "New chat") {
    chat.title =
      text.length > 30
        ? text.slice(0, 30) + "..."
        : text;
  }

  saveChats();
}

function renderHistory() {
  const history =
    document.getElementById("history");

  if (!history) return;

  history.innerHTML = "";

  state.chats.forEach(chat => {

    const item =
      document.createElement("div");

    item.className =
      "chat-item" +
      (state.currentChat &&
       state.currentChat.id === chat.id
        ? " active"
        : "");

    item.textContent = chat.title;

    item.onclick = () => {
      state.currentChat = chat;
      render();
    };

    history.appendChild(item);
  });
}

function renderMessages() {

  if (!messagesEl) return;

  messagesEl.innerHTML = "";

  const chat = state.currentChat;

  if (!chat || chat.messages.length === 0) {

    messagesEl.innerHTML = `
      <div class="welcome" id="welcome">

        <div class="ai-logo">✦</div>

        <h1>How can I help you today?</h1>

        <p>Your personal AI assistant</p>

        <div class="prompt-grid">

          <div class="prompt-card"
            onclick="usePrompt('Explain something to me')">
            <div class="prompt-title">
              💡 Ask anything
            </div>
            <div class="prompt-text">
              Get a clear explanation
            </div>
          </div>

          <div class="prompt-card"
            onclick="usePrompt('Help me write something')">
            <div class="prompt-title">
              ✍️ Write
            </div>
            <div class="prompt-text">
              Create or improve text
            </div>
          </div>

          <div class="prompt-card"
            onclick="usePrompt('Help me write code')">
            <div class="prompt-title">
              💻 Code
            </div>
            <div class="prompt-text">
              Build and debug code
            </div>
          </div>

          <div class="prompt-card"
            onclick="usePrompt('Teach me something interesting')">
            <div class="prompt-title">
              📚 Learn
            </div>
            <div class="prompt-text">
              Learn something new
            </div>
          </div>

        </div>

      </div>
    `;

    return;
  }

  chat.messages.forEach(message => {
    createMessageElement(
      message.role,
      message.text
    );
  });
}

function createMessageElement(role, text) {

  const row =
    document.createElement("div");

  row.className =
    "message " + role;

  const avatar =
    document.createElement("div");

  avatar.className =
    "avatar " + role;

  avatar.textContent =
    role === "user" ? "You" : "✦";

  const content =
    document.createElement("div");

  content.className =
    "message-content";

  const name =
    document.createElement("div");

  name.className =
    "message-name";

  name.textContent =
    role === "user"
      ? "You"
      : "Vaanam AI";

  const textEl =
    document.createElement("div");

  textEl.className =
    "message-text";

  textEl.textContent = text;

  content.appendChild(name);
  content.appendChild(textEl);

  row.appendChild(avatar);
  row.appendChild(content);

  messagesEl.appendChild(row);
}

function render() {
  renderHistory();
  renderMessages();
}

function usePrompt(text) {
  if (!input) return;

  input.value = text;
  input.focus();
}

async function sendMessage(event) {

  if (event) {
    event.preventDefault();
  }

  if (state.busy) return;

  const text =
    input.value.trim();

  if (!text) return;

  state.busy = true;

  const chat = getCurrentChat();

  addMessage("user", text);

  renderMessages();

  input.value = "";

  showTyping();

  try {

    const response =
      await fetch("/api/chat", {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          message: text,
          history: chat.messages.slice(-12)
        })
      });

    const data =
      await response.json();

    removeTyping();

    if (!response.ok) {
      throw new Error(
        data.error ||
        "AI request failed"
      );
    }

    addMessage(
      "ai",
      data.reply ||
      "No response received."
    );

    renderMessages();

  } catch (error) {

    removeTyping();

    addMessage(
      "ai",
      "⚠️ " + error.message
    );

    renderMessages();

  } finally {

    state.busy = false;

    if (input) {
      input.focus();
    }
  }
}

function showTyping() {

  removeTyping();

  const row =
    document.createElement("div");

  row.id = "typing";
  row.className = "message ai";

  row.innerHTML = `
    <div class="avatar ai">✦</div>

    <div class="message-content">

      <div class="message-name">
        Vaanam AI
      </div>

      <div class="typing">
        <span></span>
        <span></span>
        <span></span>
      </div>

    </div>
  `;

  messagesEl.appendChild(row);

  scrollBottom();
}

function removeTyping() {

  const typing =
    document.getElementById("typing");

  if (typing) {
    typing.remove();
  }
}

function scrollBottom() {

  const chat =
    document.getElementById("chat");

  if (chat) {
    chat.scrollTop =
      chat.scrollHeight;
  }
}

function toggleDarkMode() {

  document.body.classList.toggle("dark");

  localStorage.setItem(
    "vaanam_dark",
    document.body.classList.contains("dark")
  );
}

function loadTheme() {

  const dark =
    localStorage.getItem("vaanam_dark");

  if (dark === "true") {
    document.body.classList.add("dark");
  }
}

function searchHistory(value) {

  const items =
    document.querySelectorAll(".chat-item");

  items.forEach(item => {

    item.style.display =
      item.textContent
        .toLowerCase()
        .includes(value.toLowerCase())
        ? "block"
        : "none";
  });
}

document.addEventListener(
  "DOMContentLoaded",
  () => {

    loadTheme();

    if (!state.chats.length) {
      newChat();
    } else {
      state.currentChat =
        state.chats[0];

      render();
    }

    const form =
      document.querySelector(".input-box");

    if (form) {
      form.addEventListener(
        "submit",
        sendMessage
      );
    }

    if (input) {

      input.addEventListener(
        "keydown",
        event => {

          if (
            event.key === "Enter" &&
            !event.shiftKey
          ) {

            event.preventDefault();

            sendMessage();
          }
        }
      );

      input.addEventListener(
        "input",
        () => {

          input.style.height =
            "auto";

          input.style.height =
            Math.min(
              input.scrollHeight,
              160
            ) + "px";
        }
      );
    }

    const themeButton =
      document.getElementById("themeButton");

    if (themeButton) {
      themeButton.onclick =
        toggleDarkMode;
    }

    const search =
      document.getElementById("chatSearch");

    if (search) {
      search.addEventListener(
        "input",
        () => {
          searchHistory(search.value);
        }
      );
    }

    const newChatButton =
      document.getElementById("newChat");

    if (newChatButton) {
      newChatButton.onclick =
        newChat;
    }

    render();
  }
);
