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
    document.getElementById('mainApp').style.display = 'flex';
    document.getElementById('username').textContent = currentUser.name;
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
        const name = document.getElementById('registerUsername').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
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
            window.location.reload(); // starts clean, so nothing of this user stays on the page
        });
    }
});

function initializeApp() {
    const chat = new Chat(token);
    const calendar = new Calendar(token);

    const chatInput = document.getElementById('chatInput');
    const sendButton = document.getElementById('sendButton');
    const addEventForm = document.getElementById('addEventForm');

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
        const value = id => document.getElementById(id).value;

        try {
            await calendar.addEvent({
                title: value('eventTitle'),
                // The form gives local time. Send it with the time zone, the server may be elsewhere.
                startDate: new Date(value('eventStart')).toISOString(),
                endDate: new Date(value('eventEnd')).toISOString(),
                type: value('eventType'),
                priority: value('eventPriority'),
                description: value('eventDescription'),
                status: 'pending'
            });

            addEventForm.reset();
            sidebar.classList.remove('active');
            alert('Event added successfully!');
        } catch (error) {
            alert('Could not add the event: ' + error.message);
        }
    });

    // Runs one import: locks its button, then tells how it went
    async function runImport(button, input, startImport) {
        const label = button.textContent;
        try {
            button.disabled = true;
            button.textContent = 'Importing...';
            const { count } = await startImport();
            alert(`Successfully imported ${count} events!`);
            input.value = '';
            sidebar.classList.remove('active');
        } catch (error) {
            alert('Failed to import calendar: ' + error.message);
        } finally {
            button.disabled = false;
            button.textContent = label;
        }
    }

    importURLButton.addEventListener('click', () => {
        const url = calendarURL.value.trim();
        if (!url) {
            alert('Please enter a calendar URL');
            return;
        }
        runImport(importURLButton, calendarURL, () => calendar.importFromURL(url));
    });

    importFileButton.addEventListener('click', () => {
        const file = fileInput.files[0];
        if (!file) {
            alert('Please select a file');
            return;
        }
        const format = file.name.endsWith('.json') ? 'json' : 'ical';
        runImport(importFileButton, fileInput, async () => calendar.importFromFile(await file.text(), format));
    });

    // The quick actions read the calendar directly, so they work without the AI
    document.querySelectorAll('.quick-action').forEach(button => {
        button.addEventListener('click', async () => {
            sidebar.classList.remove('active');
            chat.addMessage('user', button.dataset.query);
            try {
                chat.addMessage('assistant', await quickAnswer(button.dataset.action, calendar));
            } catch (error) {
                console.error('Quick action error:', error);
                chat.addMessage('assistant', "Sorry, I couldn't load your calendar. Please try again.");
            }
        });
    });

    chat.addMessage('assistant', `Hello ${currentUser.name}! I'm your calendar assistant. Ask me about your schedule!`);
}

async function quickAnswer(action, calendar) {
    if (action === 'today') {
        const events = await calendar.getEvents('today');
        return `**Today's Schedule**\n\n${formatEventsAsBullets(events) || '- No events today'}`;
    }

    if (action === 'week') {
        const events = await calendar.getEvents('week');
        return `**This Week**\n\n${formatWeekByDay(events) || '- No events this week'}`;
    }

    if (action === 'tomorrow') {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const events = (await calendar.getEvents('week'))
            .filter(e => new Date(e.startDate).toDateString() === tomorrow.toDateString());
        return `**Tomorrow**\n\n${formatEventsAsBullets(events) || '- No events tomorrow'}`;
    }

    const all = await calendar.getEvents();
    if (action === 'tasks') {
        const tasks = all.filter(e => e.type === 'task' && e.status !== 'completed');
        return `**Upcoming Tasks**\n\n${formatList(tasks, 'dueDate', 'due ') || '- No open tasks'}`;
    }
    const projects = all.filter(e => e.type === 'project');
    return `**My Projects**\n\n${formatList(projects, 'startDate') || '- No projects'}`;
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

// Tasks and projects: the first ten by date, with their priority
function formatList(events, dateField, prefix = '') {
  const icons = { high: '🔴', medium: '🟡', low: '🟢' };
  return events
    .slice()
    .sort((a, b) => new Date(a[dateField]).getTime() - new Date(b[dateField]).getTime())
    .slice(0, 10)
    .map(e => {
      const day = new Date(e[dateField]).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      return `- ${icons[e.priority] || ''} ${e.title} (${prefix}${day})`;
    })
    .join('\n');
}
