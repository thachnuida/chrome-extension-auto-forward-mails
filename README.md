# Outlook Email Auto-Forwarder

A Chrome extension that automatically forwards new emails in Outlook Web App to a specified email address.

## Features

- 🔄 Automatically forwards all new incoming emails
- 📧 Simple configuration through extension popup
- 🔒 Works with corporate Outlook accounts (no Graph API required)
- 💾 Remembers processed emails to avoid duplicates
- ⚡ Real-time monitoring using DOM observation
- 🎯 Precise selectors based on actual Outlook HTML structure

## Installation

### From Source (Developer Mode)

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `chrome-extension-auto-forward-mails` folder
6. The extension icon should appear in your toolbar

## Setup

1. Click the extension icon in your Chrome toolbar
2. Enter the email address where you want to forward emails
3. Check "Enable auto-forwarding"
4. Click "Save Settings"
5. Navigate to https://outlook.office.com or https://outlook.live.com
6. Keep the Outlook tab open

## How It Works

The extension uses DOM manipulation to:

1. **Monitor for new emails**: Uses `MutationObserver` to watch for new email elements with `aria-label` starting with "Unread"
2. **Click to open**: Automatically clicks on the new email
3. **Click Forward**: Finds and clicks the Forward button (`data-icon-name="ArrowForwardRegular"`)
4. **Fill recipient**: Fills the To field (`aria-label="To"`) with your configured email
5. **Click Send**: Clicks the Send button (`data-testid="ComposeSendButton"`)
6. **Track processed**: Saves email IDs to avoid forwarding the same email twice

## Technical Details

### Selectors Used

Based on actual Outlook HTML analysis:

| Element | Primary Selector | Stability |
|---------|-----------------|-----------|
| Unread Email | `[aria-label^="Unread"]` | ⭐⭐⭐⭐ |
| Forward Button | `[data-icon-name="ArrowForwardRegular"]` | ⭐⭐⭐⭐⭐ |
| To Field | `[aria-label="To"]` | ⭐⭐⭐⭐⭐ |
| Send Button | `[data-testid="ComposeSendButton"]` | ⭐⭐⭐⭐⭐ |

### Timing Configuration

```javascript
TIMING: {
  AFTER_EMAIL_CLICK: 1000ms,
  AFTER_FORWARD_CLICK: 1500ms,
  AFTER_FILL_TO: 800ms,
  AFTER_SEND: 1000ms,
  ELEMENT_TIMEOUT: 5000ms
}
```

### Storage

- **chrome.storage.sync**: Settings (email, enabled status) - syncs across devices
- **chrome.storage.local**: Processed email IDs (last 100) - stays on device

## Limitations

⚠️ **Important Limitations:**

1. **Tab must be open**: Extension only works when Outlook tab is open and active
2. **UI dependency**: If Microsoft changes Outlook's UI structure, selectors may break
3. **No API access**: Uses DOM manipulation instead of official APIs (required for corporate accounts)
4. **Rate limiting**: Rapid forwarding may trigger Outlook's spam detection
5. **Single account**: Works with one forwarding email at a time

## Troubleshooting

### Emails not being forwarded

1. Check if auto-forwarding is enabled in popup
2. Verify email address is correct
3. Keep Outlook tab open and visible
4. Check browser console (F12) for error messages
5. Look for `[Auto-Forward]` logs

### Forward button not found

Microsoft may have updated their UI. Check console for errors and selectors may need updating.

### Send button disabled

The recipient email might not be validated. Check if Outlook accepts the email address manually.

## Development

### File Structure

```
chrome-extension-auto-forward-mails/
├── manifest.json           # Extension configuration
├── content.js              # Main logic (email detection & forwarding)
├── background.js           # Background service worker
├── popup.html              # Settings UI
├── popup.js                # Settings logic
├── styles.css              # Popup styling
├── icons/                  # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md              # This file
```

### Key Functions

**content.js:**
- `startMonitoring()` - Initializes MutationObserver
- `checkForNewEmail()` - Detects new unread emails
- `autoForwardEmail()` - Executes forward process
- `fillToField()` - Fills recipient email
- `waitForElement()` - Waits for DOM elements to appear

### Debugging

Enable detailed logging:
```javascript
// In content.js, all logs are prefixed with [Auto-Forward]
// Open DevTools Console (F12) and filter by "[Auto-Forward]"
```

### Modifying Selectors

If Outlook UI changes, update selectors in `content.js`:

```javascript
// Find Forward button
const forwardButton = document.querySelector('[data-icon-name="ArrowForwardRegular"]');

// Find To field
const toField = document.querySelector('[aria-label="To"]');

// Find Send button  
const sendButton = document.querySelector('[data-testid="ComposeSendButton"]');
```

## Privacy & Security

- ✅ No data sent to external servers
- ✅ Settings stored locally in browser
- ✅ No tracking or analytics
- ✅ Open source - review the code yourself
- ✅ Only runs on Outlook domains

## License

MIT License - Feel free to use and modify

## Support

For issues, questions, or contributions, please:
1. Check the console for `[Auto-Forward]` logs
2. Verify Outlook's HTML structure hasn't changed
3. Review selector accuracy in DevTools

## Version History

### v1.0.0 (2024)
- Initial release
- Auto-forward functionality
- Settings UI
- Duplicate prevention
- Based on real Outlook HTML analysis

---

**Note**: This extension is designed for corporate Outlook accounts where Graph API access is restricted. It uses DOM manipulation which may be affected by future Outlook UI updates.
