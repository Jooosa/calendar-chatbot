import { Chat } from './chat.js';
import { Calendar } from './calendar.js';

let token = localStorage.getItem('token');
let currentUser = null;

// Check if user is logged in
if (token) {
    verifyToken();
} else {
    showAuthScreen();
}

async function verifyToken() {
    try {
        const response = await fetch('/api/auth/me', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            showMainApp();
        } else {
            showAuthScreen();
        }
    } catch (error) {
        showAuthScreen();
    }
}

function showAuthScreen() {
    document.getElementById('authScreen').style.display = 'flex';
    document.getElementById('mainApp').style.display = 'none';
}

function showMainApp() {
    document.getElementById('authScreen').style.display = 'none';
    document.getElementById('mainApp').style.display = 'block';
    document.getElementById('username').textContent = currentUser.username;
    initializeApp();
}

// Auth functionality
document.addEventListener('DOMContentLoaded', () => {
    const authTabs = document.querySelectorAll('.auth-tab');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const logoutBtn = document.getElementById('logoutBtn');

    authTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            authTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const tabName = tab.dataset.tab;
            document.querySelectorAll('.auth-form').forEach(form => {
                form.classList.remove('active');
            });
            document.getElementById(`${tabName}Form`).classList.add('active');
        });
    });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                token = data.token;
                localStorage.setItem('token', token);
                currentUser = data.user;
                showMainApp();
            } else {
                document.getElementById('loginError').textContent = data.error;
            }
        } catch (error) {
            document.getElementById('loginError').textContent = 'Login failed';
        }
    });

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('registerUsername').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });

            const data = await response.json();

            if (response.ok) {
                token = data.token;
                localStorage.setItem('token', token);
                currentUser = data.user;
                showMainApp();
            } else {
                document.getElementById('registerError').textContent = data.error;
            }
        } catch (error) {
            document.getElementById('registerError').textContent = 'Registration failed';
        }
    });

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            token = null;
            currentUser = null;
            showAuthScreen();
        });
    }
});

function initializeApp() {
    const chat = new Chat(token);
    const calendar = new Calendar(token);

    const chatInput = document.getElementById('chatInput');
    const sendButton = document.getElementById('sendButton');
    const addEventForm = document.getElementById('addEventForm');
    const quickActionButtons = document.querySelectorAll('.quick-action');
    
    const importURLButton = document.getElementById('importURLButton');
    const importFileButton = document.getElementById('importFileButton');
    const calendarURL = document.getElementById('calendarURL');
    const fileInput = document.getElementById('fileInput');

    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('sidebar');
    const closeSidebar = document.getElementById('closeSidebar');

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            sidebar.classList.add('active');
        });
    }

    if (closeSidebar) {
        closeSidebar.addEventListener('click', () => {
            sidebar.classList.remove('active');
        });
    }

    sendButton.addEventListener('click', () => {
        const message = chatInput.value.trim();
        if (message) {
            chat.sendMessage(message);
            chatInput.value = '';
        }
    });

    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendButton.click();
        }
    });

    addEventForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('eventTitle').value;
        const startDate = document.getElementById('eventStart').value;
        const endDate = document.getElementById('eventEnd').value;
        const type = document.getElementById('eventType').value;
        const priority = document.getElementById('eventPriority').value;
        const description = document.getElementById('eventDescription').value;

        await calendar.addEvent({
            title,
            startDate,
            endDate,
            type,
            priority,
            description,
            status: 'pending'
        });

        addEventForm.reset();
        sidebar.classList.remove('active');
        alert('Event added successfully!');
    });

    importURLButton.addEventListener('click', async () => {
        const url = calendarURL.value.trim();
        if (!url) {
            alert('Please enter a calendar URL');
            return;
        }

        try {
            importURLButton.disabled = true;
            importURLButton.textContent = 'Importing...';

            const response = await fetch('/api/import/url', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ url })
            });

            const data = await response.json();

            if (response.ok) {
                alert(`Successfully imported ${data.eventCount} events!`);
                calendarURL.value = '';
                sidebar.classList.remove('active');
            } else {
                alert('Error: ' + data.error);
            }
        } catch (error) {
            alert('Failed to import calendar: ' + error.message);
        } finally {
            importURLButton.disabled = false;
            importURLButton.textContent = 'Import from URL';
        }
    });

    importFileButton.addEventListener('click', async () => {
        const file = fileInput.files[0];
        if (!file) {
            alert('Please select a file');
            return;
        }

        try {
            importFileButton.disabled = true;
            importFileButton.textContent = 'Importing...';

            const fileContent = await file.text();
            const format = file.name.endsWith('.json') ? 'json' : 'ical';

            const response = await fetch('/api/import/file', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ fileContent, format })
            });

            const data = await response.json();

            if (response.ok) {
                alert(`Successfully imported ${data.eventCount} events!`);
                fileInput.value = '';
                sidebar.classList.remove('active');
            } else {
                alert('Error: ' + data.error);
            }
        } catch (error) {
            alert('Failed to import calendar: ' + error.message);
        } finally {
            importFileButton.disabled = false;
            importFileButton.textContent = 'Import File';
        }
    });

    // Quick action button handlers - REPLACE the existing quick action code
    document.querySelectorAll('.quick-action').forEach(button => {
      button.addEventListener('click', async () => {
        const buttonText = button.textContent.trim();
        const query = button.getAttribute('data-query');
        
        // Show user's question
        displayMessage(query, true);
        
        try {
          let events = [];
          let title = '';
          
          // Call the correct API endpoint based on button
          if (buttonText.includes('Today')) {
            const response = await fetch('/api/calendar/events/today', {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const events = await response.json();
            const body = events.length ? formatEventsAsBullets(events) : '- No events today';
            displayMessage(`**Today's Schedule**\n\n${body}`, false);
            return;
          } else if (buttonText.includes('Week')) {
            const response = await fetch('/api/calendar/events/week', {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const events = await response.json();
            const body = events.length ? formatWeekByDay(events) : '- No events this week';
            displayMessage(`**This Week**\n\n${body}`, false);
            return;
          } else if (buttonText.includes('Tasks')) {
            const response = await fetch('/api/calendar/events', {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const allEvents = await response.json();
            events = allEvents.filter(e => e.type === 'task' || e.dueDate);
            title = '✅ Upcoming Tasks';
          } else if (buttonText.includes('Projects')) {
            const response = await fetch('/api/calendar/events', {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const allEvents = await response.json();
            events = allEvents.filter(e => e.type === 'project');
            title = '🎯 My Projects';
          } else if (buttonText.includes('Tomorrow')) {
            const response = await fetch('/api/calendar/events/week', { // reuse week then filter client-side
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const allWeek = await response.json();
            const start = new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate()+1);
            const end = new Date(start); end.setDate(end.getDate()+1);
            events = allWeek.filter(e => {
              const d = new Date(e.startDate);
              return d >= start && d < end;
            });
            title = '📅 Tomorrow';
          }
          
          // Format the response with proper spacing
          let message = `**${title}**\n\n`;
          
          if (events.length === 0) {
            message += buttonText.includes('Today') ? 
              '🎉 No events scheduled for today!\n\nEnjoy your free time!' : 
              'No events found.';
          } else {
            if (buttonText.includes('Today')) {
              // Today: show with times, clean format
              message += `You have **${events.length}** event${events.length > 1 ? 's' : ''} today:\n\n`;
              
              events.forEach((event, index) => {
                const time = new Date(event.startDate).toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit',
                  hour12: true
                });
                
                // Extract just the course code and main title
                const titleParts = event.title.split(',');
                const courseCode = titleParts[0]?.trim() || '';
                const courseName = titleParts[1]?.trim() || '';
                
                message += `**${index + 1}. ${time}**\n`;
                message += `${courseCode}${courseName ? '\n' + courseName : ''}\n`;
                
                if (event.description) {
                  // Truncate long descriptions
                  const desc = event.description.length > 100 ? 
                    event.description.substring(0, 100) + '...' : 
                    event.description;
                  message += `_${desc}_\n`;
                }
                message += '\n';
              });
              
            } else if (buttonText.includes('Week')) {
              // This week: group by day with cleaner format
              const byDay = {};
              events.forEach(event => {
                const date = new Date(event.startDate);
                const dayKey = date.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  month: 'short', 
                  day: 'numeric' 
                });
                if (!byDay[dayKey]) byDay[dayKey] = [];
                byDay[dayKey].push(event);
              });
              
              message += `You have **${events.length}** event${events.length > 1 ? 's' : ''} this week:\n\n`;
              
              Object.entries(byDay).forEach(([day, dayEvents]) => {
                message += `**${day}** (${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''})\n\n`;
                
                dayEvents.forEach(event => {
                  const time = new Date(event.startDate).toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit',
                    hour12: true
                  });
                  
                  // Extract just the course code and main title
                  const titleParts = event.title.split(',');
                  const courseCode = titleParts[0]?.trim() || '';
                  const courseName = titleParts[1]?.trim() || '';
                  
                  message += `• **${time}** - ${courseCode}\n`;
                  if (courseName) {
                    message += `  ${courseName}\n`;
                  }
                  message += '\n';
                });
                
                message += '---\n\n';
              });
              
            } else {
              // Tasks/Projects: simple list with better spacing
              message += `Found **${events.length}** item${events.length > 1 ? 's' : ''}:\n\n`;
              
              events.slice(0, 10).forEach((event, index) => {
                const titleParts = event.title.split(',');
                const mainTitle = titleParts[0]?.trim() || event.title;
                
                message += `**${index + 1}.** ${mainTitle}\n`;
                
                if (event.dueDate) {
                  const dueDate = new Date(event.dueDate).toLocaleDateString('en-US', { 
                    weekday: 'short',
                    month: 'short', 
                    day: 'numeric' 
                  });
                  message += `📅 Due: ${dueDate}\n`;
                }
                
                if (event.priority) {
                  const emoji = event.priority === 'high' ? '🔴' : 
                               event.priority === 'low' ? '🟢' : '🟡';
                  message += `${emoji} Priority: ${event.priority}\n`;
                }
                
                message += '\n';
              });
            }
          }
          
          displayMessage(message, false);
          
        } catch (error) {
          console.error('Quick action error:', error);
          displayMessage('❌ Sorry, I couldn\'t load your calendar. Please try again.', false);
        }
      });
    });

    chat.addMessage('assistant', `Hello ${currentUser.username}! I'm your calendar assistant. Ask me about your schedule!`);
}

// Quick action buttons
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.quick-action').forEach(button => {
    button.addEventListener('click', () => {
      const query = button.getAttribute('data-query');
      const input = document.getElementById('chatInput');
      
      if (query && input) {
        input.value = query;
        document.getElementById('sendButton').click();
      }
    });
  });
});

// Auth + fetch helpers (single source of truth)
function getAuthToken() {
  return localStorage.getItem('token') || sessionStorage.getItem('token') || '';
}

async function fetchWithAuth(url, options = {}) {
  const headers = { ...(options.headers || {}), Authorization: `Bearer ${getAuthToken()}` };
  return fetch(url, { ...options, headers });
}

// Formatting helpers
function formatEventsAsBullets(events) {
  return events
    .slice()
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
    .map(e => {
      const code = (e.title.split(',')[0] || e.title).trim();
      const time = new Date(e.startDate)
        .toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
        .replace(':', '.');
      return `- ${code} * ${time}`;
    })
    .join('\n');
}

function formatWeekByDay(events) {
  const groups = {};
  events.forEach(e => {
    const d = new Date(e.startDate);
    const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const label = d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    if (!groups[key]) groups[key] = { label, items: [] };
    groups[key].items.push(e);
  });
  return Object.entries(groups)
    .map(([ts, g]) => ({ ts: Number(ts), label: g.label, text: formatEventsAsBullets(g.items) }))
    .sort((a, b) => a.ts - b.ts)
    .map(g => `${g.label}\n\n${g.text}`)
    .join('\n\n');
}

// Quick action helpers (do NOT declare `token` anywhere)
async function showTodayQuickAction() {
  const res = await fetchWithAuth('/api/calendar/events/today');
  const events = await res.json();
  const body = events.length ? formatEventsAsBullets(events) : '- No events today';
  displayMessage(`**Today's Schedule**\n\n${body}`, false);
}

async function showTomorrowQuickAction() {
  const res = await fetchWithAuth('/api/calendar/events/week'); // reuse week, then filter
  let events = await res.json();
  const start = new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate() + 1);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  events = events.filter(e => {
    const d = new Date(e.startDate);
    return d >= start && d < end;
  });
  const body = events.length ? formatEventsAsBullets(events) : '- No events tomorrow';
  displayMessage(`**Tomorrow**\n\n${body}`, false);
}

async function showWeekQuickAction() {
  const res = await fetch('/api/calendar/events/week', {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token') || sessionStorage.getItem('token') || ''}`
    }
  });
  const events = await res.json();
  const body = events.length ? formatWeekByDay(events) : '- No events this week';
  displayMessage(`**This Week**\n\n${body}`, false);
}

// Safe HTML escape for fallback
function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// Replace displayMessage to parse Markdown or preserve newlines
function displayMessage(message, isUser = false) {
  const messagesContainer = document.getElementById('chatMessages');

  const div = document.createElement('div');
  div.className = `message ${isUser ? 'user-message' : 'bot-message'}`;

  if (isUser) {
    div.textContent = message;
  } else {
    const text = (message || '').replace(/\r\n/g, '\n').trim();
    if (window.marked && typeof window.marked.parse === 'function') {
      // Ensure lists start at line-begin to render correctly
      const normalized = text.replace(/\n-\s/g, '\n- ');
      div.innerHTML = window.marked.parse(normalized);
    } else {
      // Fallback: preserve newlines
      div.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');
    }
  }

  messagesContainer.appendChild(div);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Fetch and display a range
async function showRange(range, token) {
  let url = '';
  let title = '';
  if (range === 'today') { url = '/api/calendar/events/today'; title = "**Today's Schedule**"; }
  else if (range === 'tomorrow') { url = '/api/calendar/events/week'; title = '**Tomorrow**'; }
  else { url = '/api/calendar/events/week'; title = '**This Week**'; }

  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  let events = await res.json();

  if (range === 'tomorrow') {
    const start = new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate()+1);
    const end = new Date(start); end.setDate(end.getDate()+1);
    events = events.filter(e => {
      const d = new Date(e.startDate);
      return d >= start && d < end;
    });
  }

  const body = events.length
    ? (range === 'week' ? formatWeekByDay(events) : formatEventsAsBullets(events))
    : (range === 'week' ? '- No events this week' : range === 'tomorrow' ? '- No events tomorrow' : '- No events today');

  displayMessage(`${title}\n\n${body}`, false);
}

// Group-by-day formatter used for week view