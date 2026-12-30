# Calendar Import Guide

## Google Calendar

1. Open Google Calendar (calendar.google.com)
2. Click the **Settings** gear icon → **Settings**
3. Select the calendar you want to export from the left sidebar
4. Scroll to **Integrate calendar**
5. Copy the **Secret address in iCal format** URL
6. Paste this URL into the "From URL" field

**Example URL format:**
```
https://calendar.google.com/calendar/ical/[your-email]/private-[hash]/basic.ics
```

## Outlook/Microsoft 365

1. Go to Outlook Calendar (outlook.office.com/calendar)
2. Click **Settings** → **View all Outlook settings**
3. Go to **Calendar** → **Shared calendars**
4. Under **Publish a calendar**, select your calendar
5. Click **Publish**
6. Copy the **ICS** link
7. Paste into the "From URL" field

## Apple iCloud Calendar

1. Go to iCloud.com and open Calendar
2. Click the share icon next to the calendar name
3. Enable **Public Calendar**
4. Copy the **webcal://** URL and change it to **https://**
5. Paste into the "From URL" field

## Export and Upload File

### From Google Calendar:
1. Settings → Import & Export
2. Click **Export** (downloads a ZIP file)
3. Extract the .ics file
4. Upload using the file upload button

### From Outlook:
1. File → Save Calendar
2. Save as .ics file
3. Upload using the file upload button

### From Apple Calendar:
1. File → Export → Export
2. Save as .ics file
3. Upload using the file upload button