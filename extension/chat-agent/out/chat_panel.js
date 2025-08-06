"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatPanel = void 0;
const vscode = __importStar(require("vscode"));
const axios_1 = __importDefault(require("axios"));
class ChatPanel {
    static currentPanel;
    _panel;
    _extensionUri;
    static createOrShow(extensionUri) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;
        if (ChatPanel.currentPanel) {
            ChatPanel.currentPanel._panel.reveal(column);
        }
        else {
            const panel = vscode.window.createWebviewPanel("agentChat", "Agent Chat", column || vscode.ViewColumn.One, {
                enableScripts: true,
            });
            ChatPanel.currentPanel = new ChatPanel(panel, extensionUri);
        }
    }
    constructor(panel, extensionUri) {
        this._panel = panel;
        this._extensionUri = extensionUri;
        this._panel.webview.html = this._getHtmlForWebview();
        this._panel.webview.onDidReceiveMessage(async (message) => {
            if (message.command === "ask") {
                try {
                    const resp = await axios_1.default.post("http://localhost:8000/chat", {
                        input: message.text,
                    });
                    this._panel.webview.postMessage({
                        command: "reply",
                        text: resp.data.response ||
                            resp.data.input ||
                            JSON.stringify(resp.data),
                    });
                }
                catch (error) {
                    this._panel.webview.postMessage({
                        command: "reply",
                        text: `Error: ${error.message || "Failed to send message"}`,
                    });
                }
            }
        }, null, []);
    }
    _getHtmlForWebview() {
        return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <style>
          body {
            padding: 0;
            margin: 0;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', sans-serif;
            display: flex;
            flex-direction: column;
            height: 100vh;
            background: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
          }
          #messages {
            flex: 1;
            overflow-y: auto;
            padding: 1rem;
            display: flex;
            flex-direction: column;
            gap: 1rem;
          }
          .message {
            display: flex;
            gap: 0.5rem;
            animation: fadeIn 0.3s ease-in;
          }
          .message.user {
            flex-direction: row-reverse;
          }
          .message-content {
            max-width: 80%;
            padding: 0.5rem 1rem;
            border-radius: 8px;
            white-space: pre-wrap;
          }
          .user .message-content {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
          }
          .assistant .message-content {
            background: var(--vscode-editor-selectionBackground);
            color: var(--vscode-editor-selectionForeground, var(--vscode-editor-foreground));
          }
          .input-container {
            padding: 1rem;
            border-top: 1px solid var(--vscode-panel-border);
            display: flex;
            gap: 0.5rem;
          }
          #input {
            flex: 1;
            padding: 0.5rem;
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            resize: none;
            font-family: inherit;
          }
          #send {
            padding: 0.5rem 1rem;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 4px;
            cursor: pointer;
          }
          #send:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }
          .typing {
            display: flex;
            gap: 4px;
            padding: 8px;
            align-items: center;
          }
          .typing-dot {
            width: 4px;
            height: 4px;
            background: var(--vscode-editor-foreground);
            border-radius: 50%;
            animation: typing 1s infinite ease-in-out;
          }
          .typing-dot:nth-child(2) { animation-delay: 0.2s; }
          .typing-dot:nth-child(3) { animation-delay: 0.4s; }
          @keyframes typing {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-4px); }
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        </style>
      </head>
      <body>
        <div id="messages"></div>
        <div class="input-container">
          <textarea 
            id="input" 
            rows="3" 
            placeholder="Type your message here..."
            onkeydown="if(event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); }"
          ></textarea>
          <button id="send">Send</button>
        </div>
        <script>
          const vscode = acquireVsCodeApi();
          const state = vscode.getState() || { messages: [], conversation_id: null };
          const messagesDiv = document.getElementById('messages');
          const sendBtn = document.getElementById('send');
          const input = document.getElementById('input');
          
          // Restore previous messages
          state.messages.forEach(addMessage);
          messagesDiv.scrollTop = messagesDiv.scrollHeight;

          function addMessage(message) {
            const div = document.createElement('div');
            div.className = \`message \${message.role}\`;
            div.innerHTML = \`
              <div class="message-content">\${escapeHtml(message.content)}</div>
            \`;
            messagesDiv.appendChild(div);
            messagesDiv.scrollTop = messagesDiv.scrollHeight;
          }

          function showTypingIndicator() {
            const div = document.createElement('div');
            div.className = 'message assistant typing';
            div.innerHTML = \`
              <div class="message-content">
                <div class="typing">
                  <div class="typing-dot"></div>
                  <div class="typing-dot"></div>
                  <div class="typing-dot"></div>
                </div>
              </div>
            \`;
            messagesDiv.appendChild(div);
            messagesDiv.scrollTop = messagesDiv.scrollHeight;
            return div;
          }

          function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
          }

          function send() {
            const text = input.value.trim();
            if (!text) return;
            
            // Add user message
            const message = { role: 'user', content: text };
            addMessage(message);
            state.messages.push(message);
            vscode.setState(state);
            
            // Clear input and disable button
            input.value = '';
            sendBtn.disabled = true;
            
            // Show typing indicator
            const typingIndicator = showTypingIndicator();
            
            // Send message to extension
            vscode.postMessage({ command: 'ask', text });
          }
          
          sendBtn.onclick = send;
          
          window.addEventListener('message', event => {
            const msg = event.data;
            if (msg.command === 'reply') {
              // Remove typing indicator
              const typingIndicator = messagesDiv.querySelector('.typing');
              if (typingIndicator) {
                typingIndicator.remove();
              }
              // Parse ChatResponse: { response, conversation_id }
              let responseText = msg.text;
              let conversationId = state.conversation_id;
              try {
                const parsed = JSON.parse(msg.text);
                if (parsed && typeof parsed === 'object' && 'response' in parsed && 'conversation_id' in parsed) {
                  responseText = parsed.response;
                  conversationId = parsed.conversation_id;
                }
              } catch (e) { /* fallback to plain text */ }
              // Add assistant message
              const message = { role: 'assistant', content: responseText };
              addMessage(message);
              state.messages.push(message);
              state.conversation_id = conversationId;
              vscode.setState(state);
              // Re-enable input
              sendBtn.disabled = false;
              input.focus();
            }
          });
        </script>
      </body>
      </html>`;
    }
}
exports.ChatPanel = ChatPanel;
//# sourceMappingURL=chat_panel.js.map