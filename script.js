// Configuration and state management
let chatConfig = {
    n8nUrl: localStorage.getItem('n8nUrl'),
    apiKey: localStorage.getItem('apiKey') || '',
    isConnected: false
};

// DOM elements
const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const typingIndicator = document.getElementById('typingIndicator');
const settingsPanel = document.getElementById('settingsPanel');
const statusElement = document.getElementById('status');
const notification = document.getElementById('notification');

// Initialize the application
document.addEventListener('DOMContentLoaded', function () {
    loadSettings();
    updateConnectionStatus();
    messageInput.focus();
});

// Settings management
function toggleSettings() {
    settingsPanel.classList.toggle('active');
    if (settingsPanel.classList.contains('active')) {
        document.getElementById('n8nUrl').value = chatConfig.n8nUrl;
        document.getElementById('apiKey').value = chatConfig.apiKey;
    }
}

function saveSettings() {
    const n8nUrl = document.getElementById('n8nUrl').value.trim();
    const apiKey = document.getElementById('apiKey').value.trim();

    if (!n8nUrl) {
        showNotification('Please enter a valid n8n webhook URL', 'error');
        return;
    }

    chatConfig.n8nUrl = n8nUrl;
    chatConfig.apiKey = apiKey;

    // Save to localStorage
    localStorage.setItem('n8nUrl', n8nUrl);
    localStorage.setItem('apiKey', apiKey);

    showNotification('Settings saved successfully!', 'success');
    toggleSettings();
    updateConnectionStatus();
}

function loadSettings() {
    chatConfig.n8nUrl = localStorage.getItem('n8nUrl') || '';
    chatConfig.apiKey = localStorage.getItem('apiKey') || '';
}

async function testConnection() {
    if (!chatConfig.n8nUrl) {
        showNotification('Please enter n8n URL first', 'error');
        return;
    }

    try {
        showNotification('Testing connection...', 'info');

        const response = await fetch(chatConfig.n8nUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(chatConfig.apiKey && { 'Authorization': `Bearer ${chatConfig.apiKey}` })
            },
            body: JSON.stringify({
                chatInput: 'Connection test',  // Changed from 'message' to 'chatInput'
                type: 'test'
            })
        });

        if (response.ok) {
            chatConfig.isConnected = true;
            showNotification('Connection successful!', 'success');
        } else {
            throw new Error(`HTTP ${response.status}`);
        }
    } catch (error) {
        chatConfig.isConnected = false;
        showNotification('Connection failed: ' + error.message, 'error');
    }

    updateConnectionStatus();
}

// Message handling
function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message) return;

    if (!chatConfig.n8nUrl) {
        showNotification('Please configure n8n URL in settings', 'error');
        toggleSettings();
        return;
    }

    // Clear input and disable send button
    messageInput.value = '';
    sendBtn.disabled = true;

    // Add user message to chat
    addMessage(message, 'user');

    // Show typing indicator
    showTypingIndicator();

    try {
        // Send message to n8n webhook
        const response = await fetch(chatConfig.n8nUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(chatConfig.apiKey && { 'Authorization': `Bearer ${chatConfig.apiKey}` })
            },
            body: JSON.stringify({
                chatInput: message,  // Changed from 'message' to 'chatInput'
                timestamp: new Date().toISOString(),
                sessionId: getSessionId()
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json().catch(async () => {
            // If JSON parsing fails, try to get text response
            const text = await response.text();
            return { response: text };
        });

        // Hide typing indicator
        hideTypingIndicator();

        // Add bot response to chat - enhanced extraction
        let botMessage;

        // If data is a simple string
        if (typeof data === 'string') {
            botMessage = data;
        }
        // If data has a response field
        else if (data && data.response && typeof data.response === 'string') {
            botMessage = data.response;
        }
        // If data has output field (from AI models)
        else if (data && data.output && typeof data.output === 'string') {
            botMessage = data.output;
        }
        // If data has text field
        else if (data && data.text && typeof data.text === 'string') {
            botMessage = data.text;
        }
        // If data has content field
        else if (data && data.content && typeof data.content === 'string') {
            botMessage = data.content;
        }
        // If data has message field
        else if (data && data.message && typeof data.message === 'string') {
            botMessage = data.message;
        }
        // Try to extract from nested object structures
        else if (data && typeof data === 'object') {
            // Look for common AI response patterns
            if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
                botMessage = data.choices[0].message.content;
            }
            else if (data.result && typeof data.result === 'string') {
                botMessage = data.result;
            }
            else if (data.data && typeof data.data === 'string') {
                botMessage = data.data;
            }
            else {
                // Last resort: convert object to string but try to make it readable
                botMessage = JSON.stringify(data, null, 2);
            }
        }
        else {
            botMessage = 'I received your message, but I don\'t have a response configured.';
        }

        addMessage(botMessage, 'bot');

        chatConfig.isConnected = true;

    } catch (error) {
        console.error('Error sending message:', error);
        hideTypingIndicator();

        // Add error message
        addMessage('Sorry, I\'m having trouble connecting to the server. Please check your configuration and try again.', 'bot');

        chatConfig.isConnected = false;
        showNotification('Failed to send message: ' + error.message, 'error');
    }

    // Re-enable send button and update status
    sendBtn.disabled = false;
    updateConnectionStatus();
    messageInput.focus();
}

function sendQuickMessage(action) {
    switch (action) {
        case 'Help':
            addMessage('Help', 'user');
            addMessage('I can help you with various tasks. You can:\n\n• Ask me questions\n• Request information\n• Get assistance with tasks\n• Configure my settings using the gear icon\n\nWhat would you like to know?', 'bot');
            break;
        case 'Status':
            addMessage('Status', 'user');
            const status = chatConfig.isConnected ? 'Connected and ready to help!' : 'Not connected. Please check your settings.';
            addMessage(`Current status: ${status}`, 'bot');
            break;
        case 'Clear':
            clearChat();
            break;
    }
}

function clearChat() {
    chatMessages.innerHTML = `
        <div class="message bot-message">
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <p>Chat cleared! How can I help you today?</p>
                <span class="message-time">Just now</span>
            </div>
        </div>
    `;
}

// UI helper functions
function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;

    const avatar = sender === 'bot' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    messageDiv.innerHTML = `
        <div class="message-avatar">
            ${avatar}
        </div>
        <div class="message-content">
            <p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>
            <span class="message-time">${time}</span>
        </div>
    `;

    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

function showTypingIndicator() {
    typingIndicator.style.display = 'block';
    scrollToBottom();
}

function hideTypingIndicator() {
    typingIndicator.style.display = 'none';
}

function scrollToBottom() {
    setTimeout(() => {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 100);
}

function updateConnectionStatus() {
    if (chatConfig.isConnected) {
        statusElement.textContent = 'Online';
        statusElement.className = 'status online';
    } else {
        statusElement.textContent = 'Offline';
        statusElement.className = 'status offline';
    }
}

function showNotification(message, type = 'info') {
    notification.textContent = message;
    notification.className = `notification ${type} show`;

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getSessionId() {
    let sessionId = localStorage.getItem('chatSessionId');
    if (!sessionId) {
        sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('chatSessionId', sessionId);
    }
    return sessionId;
}

// Close settings panel when clicking outside
document.addEventListener('click', function (event) {
    if (settingsPanel.classList.contains('active') &&
        !settingsPanel.contains(event.target) &&
        !event.target.closest('.settings-btn')) {
        toggleSettings();
    }
});

// Auto-resize textarea and other enhancements
messageInput.addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 120) + 'px';
});

// Add some example workflows you can implement in n8n
window.n8nExamples = {
    basicChatbot: {
        description: "Basic chatbot that responds to user messages",
        webhook: "POST /webhook/chatbot",
        expectedPayload: {
            message: "string",
            timestamp: "ISO date string",
            sessionId: "string"
        },
        expectedResponse: {
            response: "string"
        }
    },

    aiChatbot: {
        description: "AI-powered chatbot using OpenAI or similar",
        workflow: [
            "Webhook Trigger",
            "OpenAI Chat Model",
            "Response Node"
        ]
    },

    taskAutomation: {
        description: "Task automation based on user requests",
        examples: [
            "Send emails",
            "Create calendar events",
            "Search databases",
            "Generate reports"
        ]
    }
};

console.log('n8n Chatbot Interface loaded successfully!');
console.log('Example workflows available in window.n8nExamples');
console.log('Configure your n8n webhook URL in the settings panel (gear icon).');