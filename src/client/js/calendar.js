export class Calendar {
    constructor(token) {
        this.token = token;
    }

    async request(path, options = {}) {
        const response = await fetch(path, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.token}`
            }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || `Server error (${response.status})`);
        return data;
    }

    addEvent(event) {
        return this.request('/api/calendar/events', { method: 'POST', body: JSON.stringify(event) });
    }

    // range: '' for all events, 'today' or 'week'
    getEvents(range = '') {
        return this.request(`/api/calendar/events/${range}`);
    }

    importFromURL(url) {
        return this.request('/api/import/url', { method: 'POST', body: JSON.stringify({ url }) });
    }

    importFromFile(fileContent, format) {
        return this.request('/api/import/file', { method: 'POST', body: JSON.stringify({ fileContent, format }) });
    }
}
