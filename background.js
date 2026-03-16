// Outlook Email Auto-Forwarder - Background Service Worker

const PREFIX = '[Auto-Forward BG]';

// Initialize extension on install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log(`${PREFIX} Extension installed`);
    
    // Set default settings
    chrome.storage.sync.get(['forwardToEmail', 'isEnabled'], (result) => {
      if (!result.forwardToEmail) {
        chrome.storage.sync.set({
          forwardToEmail: '',
          isEnabled: true
        });
      }
    });
    
    // Initialize processed emails storage
    chrome.storage.local.get(['processedEmails'], (result) => {
      if (!result.processedEmails) {
        chrome.storage.local.set({ processedEmails: [] });
      }
    });
    
    // Open popup to configure
    chrome.action.openPopup();
    
  } else if (details.reason === 'update') {
    console.log(`${PREFIX} Extension updated to version ${chrome.runtime.getManifest().version}`);
  }
});

// Handle messages from content script (if needed)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'emailForwarded') {
    console.log(`${PREFIX} Email forwarded successfully`);
    
    // Update badge to show success (optional)
    chrome.action.setBadgeText({ text: '✓', tabId: sender.tab.id });
    chrome.action.setBadgeBackgroundColor({ color: '#4caf50', tabId: sender.tab.id });
    
    // Clear badge after 3 seconds
    setTimeout(() => {
      chrome.action.setBadgeText({ text: '', tabId: sender.tab.id });
    }, 3000);
    
    sendResponse({ success: true });
  } else if (request.action === 'getSettings') {
    // Return current settings
    chrome.storage.sync.get(['forwardToEmail', 'isEnabled'], (result) => {
      sendResponse(result);
    });
    return true; // Keep channel open for async response
  }
});

// Monitor storage changes and log
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync') {
    if (changes.forwardToEmail) {
      console.log(`${PREFIX} Forward email changed to: ${changes.forwardToEmail.newValue}`);
    }
    if (changes.isEnabled) {
      console.log(`${PREFIX} Auto-forward ${changes.isEnabled.newValue ? 'enabled' : 'disabled'}`);
      
      // Update badge based on enabled status
      const badgeText = changes.isEnabled.newValue ? '' : '⏸';
      chrome.action.setBadgeText({ text: badgeText });
      chrome.action.setBadgeBackgroundColor({ color: '#ff9800' });
    }
  }
});

// Set initial badge based on enabled status
chrome.storage.sync.get(['isEnabled'], (result) => {
  if (result.isEnabled === false) {
    chrome.action.setBadgeText({ text: '⏸' });
    chrome.action.setBadgeBackgroundColor({ color: '#ff9800' });
  }
});

console.log(`${PREFIX} Background service worker loaded`);
