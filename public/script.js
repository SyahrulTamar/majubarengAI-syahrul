const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

let conversation = [];

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const userText = input.value.trim();
  if (!userText) return;

  input.value = '';

  appendMessage('user', userText);
  conversation.push({ role: 'user', text: userText });

  const thinkingMessage = createTypingIndicator();
  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton) {
    submitButton.disabled = true;
  }

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ conversation })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const serverMessage = data?.message || 'Failed to get response from server.';
      const friendlyMessage = response.status === 429
        ? 'Quota API telah habis. Silakan coba lagi nanti.'
        : serverMessage;
      updateMessage(thinkingMessage, friendlyMessage);
      return;
    }

    const result =
      data && typeof data.result === 'string'
        ? data.result.trim()
        : '';

    if (!result) {
      updateMessage(thinkingMessage, 'Sorry, no response received.');
      return;
    }

    conversation.push({ role: 'model', text: result });
    updateMessage(thinkingMessage, result);
  } catch (error) {
    console.error('Error fetching chatbot response:', error);
    updateMessage(thinkingMessage, 'Failed to get response from server.');
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
    }
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);

  if (sender === 'bot') {
    msg.innerHTML = formatBotText(text);
  } else {
    msg.textContent = text;
  }

  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

function createTypingIndicator() {
  const wrapper = document.createElement('div');
  wrapper.classList.add('message', 'bot', 'typing');
  wrapper.innerHTML = `
    <span class="typing__dot"></span>
    <span class="typing__dot"></span>
    <span class="typing__dot"></span>
  `;
  chatBox.appendChild(wrapper);
  chatBox.scrollTop = chatBox.scrollHeight;
  return wrapper;
}

function updateMessage(element, text) {
  if (element) {
    element.classList.remove('typing');
    element.innerHTML = formatBotText(text);
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

function formatBotText(text) {
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (char) => {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return map[char];
  });
}
