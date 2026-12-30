export class Calendar {
    constructor(token) {
        this.token = token;
    }

    async addEvent(event) {
        try {
            const response = await fetch('/api/calendar', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`
                },
                body: JSON.stringify(event)
            });
            return await response.json();
        } catch (error) {
            console.error('Error adding event:', error);
            throw error;
        }
    }

    async getAllEvents() {
        try {
            const response = await fetch('/api/calendar', {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });
            return await response.json();
        } catch (error) {
            console.error('Error getting events:', error);
            throw error;
        }
    }
}