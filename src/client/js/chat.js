// What an answer may contain. Event titles can come from other people's calendars and the AI,
// so links, pictures and scripts are never shown.
const ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'code', 'h1', 'h2', 'h3', 'hr'];

export class Chat {
  constructor(token) {
    this.token = token;
    this.conversationHistory = [];
    this.messagesContainer = document.getElementById('chatMessages');
    this.isProcessing = false;
  }

  addMessage(role, content) {
    const wrap = document.createElement('div');
    wrap.className = `message ${role}`;
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    if (role === 'assistant' && window.marked && window.DOMPurify) {
      contentDiv.innerHTML = window.DOMPurify.sanitize(window.marked.parse(content), { ALLOWED_TAGS, ALLOWED_ATTR: [] });
    } else {
      contentDiv.textContent = content;
    }
    wrap.appendChild(contentDiv);
    this.messagesContainer.appendChild(wrap);
    
    // Smooth scroll
    requestAnimationFrame(() => {
      this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    });
  }

  showLoading() {
    const loading = document.createElement('div');
    loading.className = 'message assistant';
    loading.id = 'loading';
    loading.innerHTML = `
      <div class="message-content">
        <div class="loading">
          <div class="loading-dot"></div>
          <div class="loading-dot"></div>
          <div class="loading-dot"></div>
        </div>
      </div>`;
    this.messagesContainer.appendChild(loading);
    requestAnimationFrame(() => {
      this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    });
  }

  hideLoading() {
    const el = document.getElementById('loading');
    if (el) el.remove();
  }

  async sendMessage(message) {
    const text = (message || '').trim();
    if (!text || this.isProcessing) return;

    this.isProcessing = true;
    this.addMessage('user', text);
    this.showLoading();

    try {
      // Keep only last 8 messages (4 exchanges) to prevent lag
      const recentHistory = this.conversationHistory.slice(-8);
      
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({
          message: text,
          conversationHistory: recentHistory
        })
      });

      if (res.status === 401) {
        this.hideLoading();
        this.addMessage('assistant', 'Your session expired. Please log in again.');
        localStorage.removeItem('token');
        setTimeout(() => window.location.reload(), 2000);
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        const errMsg = (data && (data.error || data.message)) || `Server error (${res.status})`;
        throw new Error(errMsg);
      }

      this.hideLoading();
      this.addMessage('assistant', data.response || 'No response.');
      
      // Update history but keep it manageable (max 10 messages)
      if (Array.isArray(data.history)) {
        this.conversationHistory = data.history.slice(-10);
      }
      
    } catch (e) {
      this.hideLoading();
      this.addMessage('assistant', `Sorry, I encountered an error: ${e.message || e}. Please try again.`);
    } finally {
      this.isProcessing = false;
    }
  }
}