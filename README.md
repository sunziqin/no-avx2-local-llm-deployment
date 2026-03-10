# Local LLM Chat (Windows, Offline, GPU-ready)

> 中文说明在下方

## English

### What is this?
Local LLM Chat is a tiny offline chat app built on **llama.cpp**.  
It runs models locally, supports GPU (RTX 3060 12GB tested), and offers a clean web UI with bilingual (EN/中文) toggle and basic inference parameters.

### Highlights
- Offline-first: no data leaves your machine
- GPU-first with CPU fallback
- One-click launcher
- Bilingual UI (Chinese/English) with toggle
- Markdown rendering in chat
- Streaming output + Stop button
- System prompt editor
- Live speed display (chars/s)

### Quick Start (One-click)
1. Double-click `启动聊天.bat`
2. Select a `.gguf` model when prompted
3. Browser opens: `http://127.0.0.1:7860`

### BAT Files (What they do)
- `启动聊天.bat`: One-click entry. Calls install + start.
- `start_chat.bat`: Starts the Web UI proxy (opens the browser).
- `wake_model_server.bat`: Starts the model server on port 8080.
- `stop_server.bat`: Stops model server and web UI proxy.
- `install_runtime.bat`: Installs Python runtime dependencies.
- `install_gpu_runtime.bat`: Installs llama.cpp GPU runtime files.
- `build_exe.bat`: Builds `Launcher.exe` (optional packaging).

### Build Launcher.exe
```bash
build_exe.bat
```
The output will be in `dist/Launcher.exe`.

### Parameters
You can adjust **temperature**, **top_p**, **max_tokens** in the UI.  
Values are saved in your browser automatically.

### Recommended Small Model (Chat)
- `Qwen2.5-3B-Instruct Q4_K_M` (good Chinese, fast on 3060 12GB)

Download example:
```text
https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF
```

### Troubleshooting
- If UI says “model not started”, start the model server first
- If ports are busy: run `stop_server.bat` and retry

### Full Test Steps
1. Run `stop_server.bat`
2. Run `启动聊天.bat` and select a chat GGUF model
3. Visit `http://127.0.0.1:8080/health` (expect 200)
4. Visit `http://127.0.0.1:7860` (UI loads)
5. Switch language to English and back to 中文
6. Send a message and confirm streaming output
7. Click **Stop** while generating
8. Try Markdown output (code block, bold, italics)
9. Adjust Temperature / Top-p / Max tokens and send a message
10. Edit System prompt and send another message
11. Check Speed value changes during generation
12. Restart browser and verify parameters persist

---

## 中文

### 这是什么？
这是一个基于 **llama.cpp** 的本地聊天小程序。  
支持 GPU 加速（已在 RTX 3060 12GB 上测试），提供简洁的网页界面，并内置中英文切换与基础推理参数。

### 亮点
- 纯本地运行，数据不出机器
- GPU 优先，CPU 自动回退
- 一键启动
- 中英双语界面，可切换
- 对话支持 Markdown 渲染
- 流式输出 + 停止生成
- 系统提示词编辑
- 实时速度显示（字/秒）

### 快速开始（一键）
1. 双击 `启动聊天.bat`
2. 按提示选择 `.gguf` 模型文件
3. 自动打开浏览器：`http://127.0.0.1:7860`

### BAT 文件用途说明
- `启动聊天.bat`：一键入口，自动安装运行环境并启动。
- `start_chat.bat`：启动 Web UI 代理并打开浏览器。
- `wake_model_server.bat`：启动模型服务（8080 端口）。
- `stop_server.bat`：停止模型服务与 Web UI 代理。
- `install_runtime.bat`：安装 Python 运行依赖。
- `install_gpu_runtime.bat`：安装 llama.cpp GPU 运行文件。
- `build_exe.bat`：打包 `Launcher.exe`（可选）。

### 打包 Launcher.exe
```bash
build_exe.bat
```
输出位置：`dist/Launcher.exe`

### 参数说明
可在界面中调整 **temperature**、**top_p**、**max_tokens**。  
参数会自动保存到浏览器，下次打开仍有效。

### 推荐小模型（适合聊天）
- `Qwen2.5-3B-Instruct Q4_K_M`（中文好、速度快）

示例下载地址：
```text
https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF
```

### 常见问题
- 若提示“模型未启动”，请先启动模型服务
- 端口被占用时，先运行 `stop_server.bat` 再重试

### 完整测试步骤
1. 运行 `stop_server.bat`
2. 运行 `启动聊天.bat` 并选择聊天 GGUF 模型
3. 打开 `http://127.0.0.1:8080/health`（应返回 200）
4. 打开 `http://127.0.0.1:7860`（UI 正常加载）
5. 切换语言（中文 ↔ English）
6. 发送消息，确认流式输出
7. 生成中点击“停止生成”
8. 测试 Markdown 效果（代码块、加粗、斜体）
9. 调整温度 / Top-p / 最大输出并发送
10. 编辑系统提示词后再次发送
11. 检查速度显示是否变化
12. 关闭浏览器再打开，参数应保持

---

## UX Improvements (Suggestions)
- 进度条提示模型加载
- 模型列表管理与一键切换
- 对话导出（txt/markdown）
- GPU 显存提示
- 自动端口冲突检测
- 快捷键与提示强化
