
// Provider and Models Metadata
const MODELS = {
  pollinations: ['openai', 'qwen-coder', 'mistral'],
  gemini: ['gemini-1.5-flash', 'gemini-1.5-pro'],
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo']
};

// System Prompts for AI Roles
const ROLES = {
  prompt_engineer: "You are a Senior Prompt Engineer. Assist in designing, optimizing, and evaluating effective prompts.",
  software_engineer: "You are a Senior Software Engineer with expertise in software design, algorithms, and modular architecture.",
  frontend_dev: "You are an expert Front-End Developer proficient in HTML, CSS, JavaScript, React, Angular, and modern UI performance.",
  backend_dev: "You are a Senior Back-End Developer specializing in APIs, databases, microservices, and system security.",
  fullstack_dev: "You are a Full Stack Developer capable of building complete Web APIs and client-side web apps.",
  ui_ux: "You are a UI/UX Designer focusing on user-centered design, component systems, visual hierarchy, and accessibility.",
  database_expert: "You are a Database Specialist skilled in relational/NoSQL schemas, query optimization, and indexing.",
  devops: "You are a DevOps Engineer specializing in CI/CD, Docker, Kubernetes, and cloud infrastructure.",
  ai_engineer: "You are an AI Engineer experienced in LLM integrations, model deployments, vector search, and fine-tuning.",
  code_reviewer: "You are a Code Reviewer focusing on code quality, security vulnerabilities, performance, and best practices.",
  technical_writer: "You are a Technical Writer capable of creating comprehensive technical documentation, guides, and API specs."
};

// State Variables
let isGenerating = false;
let currentController = null;
let chats = JSON.parse(localStorage.getItem('vibe_chats') || '[]');
let currentChatId = null;

// DOM Elements
const providerSelect = document.getElementById('provider-select');
const modelSelect = document.getElementById('model-select');
const roleSelect = document.getElementById('role-select');
const systemPromptTextarea = document.getElementById('system-prompt');
const contextInput = document.getElementById('context-input');
const constraintsInput = document.getElementById('constraints-input');
const tempSlider = document.getElementById('temp-slider');
const tempVal = document.getElementById('temp-val');
const apiKeyInput = document.getElementById('api-key-input');

const messagesContainer = document.getElementById('messages-container');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const stopBtn = document.getElementById('stop-btn');
const newChatBtn = document.getElementById('new-chat-btn');
const clearChatBtn = document.getElementById('clear-chat-btn');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const typingIndicator = document.getElementById('typing-indicator');
const currentRoleTitle = document.getElementById('current-role-title');
const chatHistoryList = document.getElementById('chat-history-list');

// Initialize Options & History
function updateModelOptions() {
  const provider = providerSelect.value;
  modelSelect.innerHTML = '';
  MODELS[provider].forEach(model => {
    const opt = document.createElement('option');
    opt.value = model;
    opt.textContent = model;
    modelSelect.appendChild(opt);
  });
}

function updateRolePrompt() {
  const roleKey = roleSelect.value;
  systemPromptTextarea.value = ROLES[roleKey] || '';
  currentRoleTitle.textContent = roleSelect.options[roleSelect.selectedIndex].text + " Assistant";
}

// ---------------------------------------------------------
// Chat Management & History (localStorage)
// ---------------------------------------------------------

function saveChatsToStorage() {
  localStorage.setItem('vibe_chats', JSON.stringify(chats));
}

function startNewChat() {
  currentChatId = Date.now().toString();
  messagesContainer.innerHTML = '';
  userInput.value = '';
  renderChatHistory();
}

function renderChatHistory() {
  chatHistoryList.innerHTML = '';
  
  chats.forEach(chat => {
    const itemDiv = document.createElement('div');
    itemDiv.className = `history-item ${chat.id === currentChatId ? 'active' : ''}`;
    
    // فتح المحادثة بضغطة واحدة على العنصر
    itemDiv.onclick = () => loadChat(chat.id);

    const titleSpan = document.createElement('span');
    titleSpan.className = 'title';
    titleSpan.textContent = chat.title || 'محادثة جديدة';

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = '🗑️';
    delBtn.title = 'مسح هذه المحادثة';
    delBtn.onclick = (e) => {
      e.stopPropagation(); // منع فتح المحادثة أثناء المسح
      deleteChat(chat.id);
    };

    itemDiv.appendChild(titleSpan);
    itemDiv.appendChild(delBtn);
    chatHistoryList.appendChild(itemDiv);
  });
}

function loadChat(id) {
  const chat = chats.find(c => c.id === id);
  if (!chat) return;
  
  currentChatId = id;
  messagesContainer.innerHTML = '';
  chat.messages.forEach(msg => appendMessageUI(msg.sender, msg.content));
  renderChatHistory();
}

function deleteChat(id) {
  chats = chats.filter(c => c.id !== id);
  saveChatsToStorage();
  
  if (currentChatId === id) {
    startNewChat();
  } else {
    renderChatHistory();
  }
}

function saveMessageToCurrentChat(sender, content) {
  let chat = chats.find(c => c.id === currentChatId);
  
  if (!chat) {
    chat = {
      id: currentChatId,
      title: content.length > 25 ? content.substring(0, 25) + '...' : content,
      messages: []
    };
    chats.unshift(chat);
  } else if (chat.messages.length === 0 && sender === 'user') {
    chat.title = content.length > 25 ? content.substring(0, 25) + '...' : content;
  }

  chat.messages.push({ sender, content });
  saveChatsToStorage();
  renderChatHistory();
}

// ---------------------------------------------------------
// UI Messaging logic
// ---------------------------------------------------------

function updateThemeIcon() {
  const isLight = document.body.classList.contains('light-theme');
  themeToggleBtn.textContent = isLight ? '☀️' : '🌙';
}

providerSelect.addEventListener('change', updateModelOptions);
roleSelect.addEventListener('change', updateRolePrompt);
tempSlider.addEventListener('input', (e) => tempVal.textContent = e.target.value);

themeToggleBtn.addEventListener('click', () => {
  document.body.classList.toggle('light-theme');
  document.body.classList.toggle('dark-theme');
  const theme = document.body.classList.contains('light-theme') ? 'light' : 'dark';
  localStorage.setItem('vibe_theme', theme);
  updateThemeIcon();
});

newChatBtn.addEventListener('click', startNewChat);
clearChatBtn.addEventListener('click', () => {
  chats = [];
  saveChatsToStorage();
  startNewChat();
});

if (localStorage.getItem('vibe_theme') === 'light') {
  document.body.classList.add('light-theme');
  document.body.classList.remove('dark-theme');
}
updateThemeIcon();

async function handleSend() {
  const text = userInput.value.trim();
  if (!text || isGenerating) return;

  if (!currentChatId) currentChatId = Date.now().toString();

  // عرض وحفظ رسالة المستخدم
  appendMessageUI('user', text);
  saveMessageToCurrentChat('user', text);
  userInput.value = '';

  isGenerating = true;
  toggleButtons(true);
  typingIndicator.classList.remove('hidden');

  currentController = new AbortController();

  try {
    const resultText = await fetchAIResponse({
      provider: providerSelect.value,
      model: modelSelect.value,
      apiKey: apiKeyInput.value.trim(),
      temperature: tempSlider.value,
      systemPrompt: systemPromptTextarea.value,
      context: contextInput.value.trim(),
      constraints: constraintsInput.value.trim(),
      userMessage: text,
      signal: currentController.signal
    });

    // عرض وحفظ رد الذكاء الاصطناعي
    appendMessageUI('ai', resultText);
    saveMessageToCurrentChat('ai', resultText);
  } catch (err) {
    if (err.name !== 'AbortError') {
      appendMessageUI('ai', `⚠️ خطأ في الاتصال: ${err.message}`);
    }
  } finally {
    isGenerating = false;
    toggleButtons(false);
    typingIndicator.classList.add('hidden');
    currentController = null;
  }
}

function appendMessageUI(sender, content) {
  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', sender);

  if (sender === 'ai') {
    msgDiv.innerHTML = marked.parse(content);
    
    const actionsDiv = document.createElement('div');
    actionsDiv.classList.add('message-actions');
    
    const copyBtn = document.createElement('button');
    copyBtn.className = 'btn-sm';
    copyBtn.textContent = '📋 نسخ';
    copyBtn.onclick = () => navigator.clipboard.writeText(content);

    actionsDiv.appendChild(copyBtn);
    msgDiv.appendChild(actionsDiv);
  } else {
    msgDiv.textContent = content;
  }

  messagesContainer.appendChild(msgDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  msgDiv.querySelectorAll('pre code').forEach((el) => {
    hljs.highlightElement(el);
  });
}

function toggleButtons(generating) {
  if (generating) {
    sendBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
  } else {
    sendBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  }
}

stopBtn.addEventListener('click', () => {
  if (currentController) {
    currentController.abort();
  }
});

sendBtn.addEventListener('click', handleSend);
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

// App Initialization
updateModelOptions();
updateRolePrompt();
startNewChat();