// Writes examples/example-calendar.ics: a made-up week that starts today, ready to import on the page.
const fs = require('fs');
const path = require('path');

// [days from today, start time, length in minutes, title]
const events = [
  [0, '09:15', 90, 'Web Programming, lecture'],
  [0, '12:00', 45, 'Lunch with the study group'],
  [0, '17:30', 60, 'Gym'],
  [1, '10:00', 120, 'Databases, exercises'],
  [1, '14:00', 30, 'Task: return the library books'],
  [2, '09:15', 90, 'Software Testing, lecture'],
  [2, '16:00', 60, 'Deadline for the maths homework'],
  [3, '13:00', 60, 'Project demo, weather app'],
  [4, '08:30', 45, 'Dentist'],
  [5, '11:00', 90, 'Jogging by the lake'],
  [6, '18:00', 60, 'Task: plan next week'],
];

const pad = number => String(number).padStart(2, '0');
const stamp = d =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
const escape = text => text.replace(/([,;\\])/g, '\\$1');

const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//calendar-chatbot//example//EN'];
events.forEach(([days, time, minutes, title], index) => {
  const [hour, minute] = time.split(':').map(Number);
  const start = new Date();
  start.setDate(start.getDate() + days);
  start.setHours(hour, minute, 0, 0);
  const end = new Date(start.getTime() + minutes * 60000);
  lines.push(
    'BEGIN:VEVENT',
    `UID:example-${index}@calendar-chatbot`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(title)}`,
    'END:VEVENT'
  );
});
lines.push('END:VCALENDAR');

const file = path.join(__dirname, 'example-calendar.ics');
fs.writeFileSync(file, lines.join('\r\n') + '\r\n');
console.log(`Wrote ${events.length} events to ${file}`);
