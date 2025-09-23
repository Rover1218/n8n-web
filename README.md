# n8n Chatbot Website - Setup Guide

## Overview
This website provides a beautiful, responsive chatbot interface that connects to your n8n workflow via webhooks. It's designed to work with your local n8n setup exposed through ngrok.

## Quick Start

### 1. Open the Website
Simply open `index.html` in your web browser. The interface will load with a default welcome message.

### 2. Configure n8n Connection
1. Click the **gear icon** in the top-right corner
2. Enter your **ngrok URL** in the webhook field (e.g., `https://abc123.ngrok.io/webhook/chatbot`)
3. Optionally add an API key if your n8n setup requires authentication
4. Click **"Save Settings"**
5. Click **"Test Connection"** to verify the setup

### 3. Start Chatting
Once configured, you can start sending messages to your n8n workflow!

## n8n Workflow Setup

### Basic Chatbot Workflow

Create this workflow in your n8n instance:

1. **Webhook Trigger Node**
   - Method: POST
   - Path: `/webhook/chatbot`
   - Response Mode: "Respond to Webhook"

2. **Function Node** (Optional - for processing)
   ```javascript
   // Access the incoming message
   const userMessage = $json.message;
   const sessionId = $json.sessionId;
   
   // Simple response logic
   let response = "I received your message: " + userMessage;
   
   return [{
     response: response,
     sessionId: sessionId,
     timestamp: new Date().toISOString()
   }];
   ```

3. **Respond to Webhook Node**
   - Response Body: `{{ $json.response }}`

### Advanced AI Chatbot Workflow

For an AI-powered chatbot:

1. **Webhook Trigger Node** (same as above)

2. **OpenAI Chat Model Node**
   - Model: gpt-3.5-turbo or gpt-4
   - Messages:
     ```json
     [
       {
         "role": "system",
         "content": "You are a helpful assistant."
       },
       {
         "role": "user", 
         "content": "={{ $json.message }}"
       }
     ]
     ```

3. **Function Node** (to format response)
   ```javascript
   return [{
     response: $json.message.content,
     sessionId: $('Webhook').item.json.sessionId
   }];
   ```

4. **Respond to Webhook Node**

## Features

### ✅ What's Included
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Real-time Messaging**: Instant message sending and receiving
- **Typing Indicators**: Shows when the bot is "thinking"
- **Connection Status**: Visual indicator of connection state
- **Settings Panel**: Easy configuration of n8n endpoints
- **Quick Actions**: Pre-defined buttons for common actions
- **Session Management**: Maintains conversation context
- **Error Handling**: Graceful handling of connection issues
- **Local Storage**: Saves your settings between sessions

### 🎨 Customization Options
- Change colors by modifying the CSS gradients
- Add your own quick action buttons
- Customize the bot avatar and messages
- Add file upload capabilities
- Implement message history

## Troubleshooting

### Common Issues

1. **"Connection failed" error**
   - Verify your ngrok URL is correct and active
   - Check that your n8n workflow is active
   - Ensure the webhook path matches your workflow

2. **"Please configure n8n URL" message**
   - Click the gear icon and enter your ngrok webhook URL
   - Make sure to include the full path (e.g., `/webhook/chatbot`)

3. **Messages sent but no response**
   - Check your n8n workflow has a "Respond to Webhook" node
   - Verify the response format includes a "response" field
   - Check n8n execution logs for errors

4. **ngrok URL changes frequently**
   - Consider using ngrok's reserved domains feature
   - Or implement a simple backend to handle URL updates

## Security Considerations

- **Never expose sensitive data** in the chatbot interface
- Use **API keys** for authentication when possible
- Consider implementing **rate limiting** in your n8n workflow
- **Validate all inputs** in your n8n workflow before processing

## Extending the Interface

### Adding File Upload
```html
<input type="file" id="fileInput" style="display: none;" onchange="handleFileUpload(event)">
<button onclick="document.getElementById('fileInput').click()">
    <i class="fas fa-paperclip"></i>
</button>
```

### Adding Message History
```javascript
// Save messages to localStorage
function saveMessage(message, sender) {
    let history = JSON.parse(localStorage.getItem('chatHistory') || '[]');
    history.push({ message, sender, timestamp: Date.now() });
    localStorage.setItem('chatHistory', JSON.stringify(history));
}
```

### Custom Themes
Modify the CSS variables at the top of `styles.css`:
```css
:root {
    --primary-gradient: linear-gradient(135deg, #your-color-1, #your-color-2);
    --background-color: #your-bg-color;
    --text-color: #your-text-color;
}
```

## Example n8n Use Cases

1. **Customer Support Bot**: Answer FAQs, create tickets
2. **Task Automation**: Create calendar events, send emails
3. **Data Queries**: Search databases, generate reports
4. **AI Assistant**: Use OpenAI/Claude for intelligent responses
5. **Workflow Triggers**: Start complex automation workflows

## Need Help?

- Check the browser console for detailed error messages
- Review your n8n workflow execution logs
- Verify your ngrok tunnel is active: `ngrok http 5678`
- Test your webhook directly with tools like Postman

---

**Happy chatting with n8n! 🤖**