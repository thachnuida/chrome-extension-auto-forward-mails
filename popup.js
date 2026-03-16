// Outlook Auto-Forwarder - Popup Script

document.addEventListener('DOMContentLoaded', () => {
  const forwardToEmailInput = document.getElementById('forwardToEmail');
  const isEnabledCheckbox = document.getElementById('isEnabled');
  const saveButton = document.getElementById('saveButton');
  const statusDiv = document.getElementById('status');
  const processedCountSpan = document.getElementById('processedCount');
  
  // Load current settings
  loadSettings();
  
  // Load stats
  loadStats();
  
  // Save button click handler
  saveButton.addEventListener('click', saveSettings);
  
  // Enter key in email input
  forwardToEmailInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      saveSettings();
    }
  });
  
  function loadSettings() {
    chrome.storage.sync.get(['forwardToEmail', 'isEnabled'], (result) => {
      forwardToEmailInput.value = result.forwardToEmail || '';
      isEnabledCheckbox.checked = result.isEnabled !== false; // Default true
    });
  }
  
  function loadStats() {
    chrome.storage.local.get(['processedEmails'], (result) => {
      const count = result.processedEmails ? result.processedEmails.length : 0;
      processedCountSpan.textContent = count;
    });
  }
  
  function saveSettings() {
    const email = forwardToEmailInput.value.trim();
    const enabled = isEnabledCheckbox.checked;
    
    // Validate email
    if (!email) {
      showStatus('Please enter an email address', 'error');
      forwardToEmailInput.focus();
      return;
    }
    
    if (!isValidEmail(email)) {
      showStatus('Please enter a valid email address', 'error');
      forwardToEmailInput.focus();
      return;
    }
    
    // Save to Chrome storage
    chrome.storage.sync.set({
      forwardToEmail: email,
      isEnabled: enabled
    }, () => {
      if (chrome.runtime.lastError) {
        showStatus('Error saving settings: ' + chrome.runtime.lastError.message, 'error');
      } else {
        showStatus('Settings saved successfully!', 'success');
        
        // Show appropriate message based on enabled status
        if (enabled) {
          setTimeout(() => {
            showStatus(`Auto-forwarding enabled. New emails will be forwarded to ${email}`, 'info');
          }, 2000);
        } else {
          setTimeout(() => {
            showStatus('Auto-forwarding is disabled', 'info');
          }, 2000);
        }
      }
    });
  }
  
  function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
  
  function showStatus(message, type = 'info') {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.classList.remove('hidden');
    
    // Hide after 4 seconds for success/error messages
    if (type === 'success' || type === 'error') {
      setTimeout(() => {
        statusDiv.classList.add('hidden');
      }, 4000);
    }
  }
  
  // Clear processed emails button (optional feature)
  const clearButton = document.createElement('button');
  clearButton.textContent = 'Clear History';
  clearButton.className = 'btn btn-secondary';
  clearButton.style.marginTop = '10px';
  clearButton.addEventListener('click', () => {
    if (confirm('Clear all processed email history?')) {
      chrome.storage.local.set({ processedEmails: [] }, () => {
        processedCountSpan.textContent = '0';
        showStatus('History cleared', 'success');
      });
    }
  });
  
  document.getElementById('stats').appendChild(clearButton);
});
