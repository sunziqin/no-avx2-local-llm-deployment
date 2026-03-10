const I18N = {
  zh: {
    title: "本地大模型聊天",
    checking: "正在检查模型服务...",
    connected: "模型服务已连接",
    disconnected: "模型服务未启动，请先运行启动脚本",
    connectFail: "连接失败，请检查本地服务",
    inputLabel: "输入内容",
    inputPlaceholder: "请输入问题，按 Ctrl+Enter 发送",
    send: "发送",
    sending: "发送中...",
    clear: "清空对话",
    stop: "停止生成",
    hint: "提示：模型由本机运行，不会上云。",
    roleUser: "你",
    roleAssistant: "模型",
    generating: "正在生成，请稍等...",
    requestFailed: "请求失败：",
    unknownError: "未知错误",
    backendUnavailable: "后端服务不可用，请确认模型已启动。",
    backendHttpError: "后端返回异常，请检查模型日志。",
    messagesRequired: "请求格式错误：缺少消息内容。",
    invalidJson: "请求格式错误：JSON 无效。",
    notFound: "接口不存在。",
    noReply: "模型没有返回内容。",
    networkError: "网络错误：",
    langLabel: "语言",
    paramsTitle: "模型参数",
    tempLabel: "温度 (temperature)",
    topPLabel: "Top-p",
    maxTokensLabel: "最大输出 (max tokens)",
    systemLabel: "系统提示词 (system)",
    paramsHint: "参数会自动保存到浏览器，下次打开仍有效。",
    paramsReset: "恢复默认",
    speedLabel: "速度：",
    speedUnit: "字/秒"
  },
  en: {
    title: "Local LLM Chat",
    checking: "Checking model service...",
    connected: "Model service connected",
    disconnected: "Model service not started. Please run the launcher.",
    connectFail: "Connection failed. Check local service.",
    inputLabel: "Input",
    inputPlaceholder: "Type your message. Press Ctrl+Enter to send.",
    send: "Send",
    sending: "Sending...",
    clear: "Clear",
    stop: "Stop",
    hint: "Hint: The model runs locally and never uploads to the cloud.",
    roleUser: "You",
    roleAssistant: "Model",
    generating: "Generating, please wait...",
    requestFailed: "Request failed: ",
    unknownError: "Unknown error",
    backendUnavailable: "Backend unavailable. Make sure the model is running.",
    backendHttpError: "Backend error. Check model logs.",
    messagesRequired: "Bad request: messages required.",
    invalidJson: "Bad request: invalid JSON.",
    notFound: "Endpoint not found.",
    noReply: "No reply from model.",
    networkError: "Network error: ",
    langLabel: "Language",
    paramsTitle: "Model Parameters",
    tempLabel: "Temperature",
    topPLabel: "Top-p",
    maxTokensLabel: "Max tokens",
    systemLabel: "System prompt",
    paramsHint: "Parameters are saved in your browser for next time.",
    paramsReset: "Reset defaults",
    speedLabel: "Speed: ",
    speedUnit: "chars/s"
  }
};

const chatEl = document.getElementById("chat");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("send");
const stopBtn = document.getElementById("stop");
const clearBtn = document.getElementById("clear");
const dotEl = document.getElementById("status-dot");
const statusEl = document.getElementById("status-text");
const tpl = document.getElementById("item-tpl");
const speedLabelEl = document.getElementById("speed-label");
const speedValueEl = document.getElementById("speed-value");

const messages = [
  { role: "system", content: "You are a helpful assistant." }
];

const STATE = {
  lang: "auto",
  temperature: 0.7,
  top_p: 0.9,
  max_tokens: 768,
  system_prompt: "You are a helpful assistant.",
  isStreaming: false,
  abortController: null
};

const DOM = {
  appTitle: document.getElementById("app-title"),
  statusText: document.getElementById("status-text"),
  inputLabel: document.getElementById("input-label"),
  hint: document.getElementById("hint"),
  langLabel: document.getElementById("lang-label"),
  langSelect: document.getElementById("lang-select"),
  paramsTitle: document.getElementById("params-title"),
  tempLabel: document.getElementById("temp-label"),
  topPLabel: document.getElementById("top-p-label"),
  maxTokensLabel: document.getElementById("max-tokens-label"),
  systemLabel: document.getElementById("system-label"),
  paramsHint: document.getElementById("params-hint"),
  paramsReset: document.getElementById("params-reset"),
  temp: document.getElementById("temperature"),
  tempVal: document.getElementById("temperature-val"),
  topP: document.getElementById("top_p"),
  topPVal: document.getElementById("top_p-val"),
  maxTokens: document.getElementById("max_tokens"),
  maxTokensVal: document.getElementById("max_tokens-val"),
  systemPrompt: document.getElementById("system_prompt")
};

function getLang() {
  if (STATE.lang === "auto") {
    return navigator.language && navigator.language.toLowerCase().startsWith("zh")
      ? "zh"
      : "en";
  }
  return STATE.lang;
}

function t() {
  return I18N[getLang()];
}

function applyLang() {
  const L = t();
  document.title = L.title;
  DOM.appTitle.textContent = L.title;
  DOM.inputLabel.textContent = L.inputLabel;
  inputEl.placeholder = L.inputPlaceholder;
  sendBtn.textContent = L.send;
  clearBtn.textContent = L.clear;
  stopBtn.textContent = L.stop;
  DOM.hint.textContent = L.hint;
  DOM.langLabel.textContent = L.langLabel;
  DOM.paramsTitle.textContent = L.paramsTitle;
  DOM.tempLabel.textContent = L.tempLabel;
  DOM.topPLabel.textContent = L.topPLabel;
  DOM.maxTokensLabel.textContent = L.maxTokensLabel;
  DOM.systemLabel.textContent = L.systemLabel;
  DOM.paramsHint.textContent = L.paramsHint;
  DOM.paramsReset.textContent = L.paramsReset;
  DOM.statusText.textContent = L.checking;
  speedLabelEl.textContent = L.speedLabel;
}

function setStatus(ok, text) {
  dotEl.classList.remove("ok", "bad");
  dotEl.classList.add(ok ? "ok" : "bad");
  statusEl.textContent = text;
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/```([\s\S]*?)```/g, (m, code) => {
    return `<pre><code>${code.replace(/^\n+|\n+$/g, "")}</code></pre>`;
  });
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/\n\n+/g, "</p><p>");
  out = `<p>${out}</p>`;
  return out;
}

function addMessage(role, content, asMarkdown = false) {
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.classList.add(role);
  node.querySelector(".role").textContent = role === "user" ? t().roleUser : t().roleAssistant;
  const contentEl = node.querySelector(".content");
  if (asMarkdown) {
    contentEl.innerHTML = renderMarkdown(content);
  } else {
    contentEl.textContent = content;
  }
  chatEl.appendChild(node);
  chatEl.scrollTop = chatEl.scrollHeight;
  return contentEl;
}

async function safeJson(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

async function checkHealth() {
  try {
    const res = await fetch("/api/health");
    const data = await safeJson(res);
    if (data.ok) {
      setStatus(true, t().connected);
    } else {
      setStatus(false, t().disconnected);
    }
  } catch {
    setStatus(false, t().connectFail);
  }
}

function mapError(data) {
  if (!data || typeof data !== "object") return t().unknownError;
  if (data.detail) return data.detail;
  if (data.error === "backend_unavailable") return t().backendUnavailable;
  if (data.error === "backend_http_error") return t().backendHttpError;
  if (data.error === "messages_required") return t().messagesRequired;
  if (data.error === "invalid_json") return t().invalidJson;
  if (data.error === "not_found") return t().notFound;
  return t().unknownError;
}

function updateSpeed(chars, startMs) {
  const elapsed = (performance.now() - startMs) / 1000;
  if (elapsed <= 0) return;
  const cps = Math.round(chars / elapsed);
  speedValueEl.textContent = `${cps} ${t().speedUnit}`;
}

function setStreaming(on) {
  STATE.isStreaming = on;
  stopBtn.disabled = !on;
  sendBtn.disabled = on;
}

async function sendMessage() {
  const text = inputEl.value.trim();
  if (!text || STATE.isStreaming) return;

  inputEl.value = "";
  addMessage("user", text);

  const system = STATE.system_prompt || "You are a helpful assistant.";
  const payloadMessages = [
    { role: "system", content: system },
    ...messages.filter(m => m.role !== "system"),
    { role: "user", content: text }
  ];

  const pendingEl = addMessage("assistant", t().generating, true);

  setStreaming(true);
  speedValueEl.textContent = "-";

  const controller = new AbortController();
  STATE.abortController = controller;

  let full = "";
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        messages: payloadMessages,
        temperature: STATE.temperature,
        max_tokens: STATE.max_tokens,
        top_p: STATE.top_p,
        stream: true
      })
    });

    if (!res.ok || !res.body) {
      const data = await safeJson(res);
      pendingEl.textContent = t().requestFailed + mapError(data);
      setStreaming(false);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    const startMs = performance.now();

    let sawDone = false;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";
      for (const part of parts) {
        const line = part.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") {
          sawDone = true;
          break;
        }
        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content || "";
          if (delta) {
            full += delta;
            pendingEl.innerHTML = renderMarkdown(full);
            updateSpeed(full.length, startMs);
          }
        } catch {}
      }
      if (sawDone) break;
    }
    if (sawDone) {
      try { await reader.cancel(); } catch {}
    }

    messages.push({ role: "user", content: text });
    messages.push({ role: "assistant", content: full });

  } catch (e) {
    if (e?.name === "AbortError") {
      if (full) {
        pendingEl.innerHTML = renderMarkdown(full);
      } else {
        pendingEl.textContent = t().noReply;
      }
    } else {
      pendingEl.textContent = t().networkError + (e?.message || t().unknownError);
    }
  } finally {
    setStreaming(false);
    STATE.abortController = null;
  }
}

function stopGeneration() {
  if (STATE.abortController) {
    STATE.abortController.abort();
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem("llm_ui_state");
    if (raw) {
      const s = JSON.parse(raw);
      if (s.lang) STATE.lang = s.lang;
      if (typeof s.temperature === "number") STATE.temperature = s.temperature;
      if (typeof s.top_p === "number") STATE.top_p = s.top_p;
      if (typeof s.max_tokens === "number") STATE.max_tokens = s.max_tokens;
      if (typeof s.system_prompt === "string") STATE.system_prompt = s.system_prompt;
    }
  } catch {}
}

function saveState() {
  localStorage.setItem("llm_ui_state", JSON.stringify(STATE));
}

function bindParams() {
  DOM.temp.value = STATE.temperature;
  DOM.tempVal.value = STATE.temperature.toFixed(2);
  DOM.topP.value = STATE.top_p;
  DOM.topPVal.value = STATE.top_p.toFixed(2);
  DOM.maxTokens.value = STATE.max_tokens;
  DOM.maxTokensVal.value = STATE.max_tokens;
  DOM.systemPrompt.value = STATE.system_prompt;

  const sync = (key, range, input, min, max, step) => {
    range.addEventListener("input", () => {
      STATE[key] = Number(range.value);
      input.value = range.value;
      saveState();
    });
    input.addEventListener("change", () => {
      let v = Number(input.value);
      if (Number.isNaN(v)) v = STATE[key];
      if (v < min) v = min;
      if (v > max) v = max;
      v = Math.round(v / step) * step;
      STATE[key] = v;
      range.value = v;
      input.value = v;
      saveState();
    });
  };

  sync("temperature", DOM.temp, DOM.tempVal, 0, 2, 0.05);
  sync("top_p", DOM.topP, DOM.topPVal, 0, 1, 0.01);
  sync("max_tokens", DOM.maxTokens, DOM.maxTokensVal, 16, 4096, 16);

  DOM.systemPrompt.addEventListener("input", () => {
    STATE.system_prompt = DOM.systemPrompt.value;
    saveState();
  });

  DOM.paramsReset.addEventListener("click", () => {
    STATE.temperature = 0.7;
    STATE.top_p = 0.9;
    STATE.max_tokens = 768;
    STATE.system_prompt = "You are a helpful assistant.";
    bindParams();
    saveState();
  });
}

sendBtn.addEventListener("click", sendMessage);
stopBtn.addEventListener("click", stopGeneration);
clearBtn.addEventListener("click", () => {
  chatEl.innerHTML = "";
  messages.length = 1;
});
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.ctrlKey) sendMessage();
});

DOM.langSelect.addEventListener("change", () => {
  STATE.lang = DOM.langSelect.value;
  saveState();
  applyLang();
  checkHealth();
});

loadState();
DOM.langSelect.value = STATE.lang;
applyLang();
bindParams();
checkHealth();
setInterval(checkHealth, 6000);

