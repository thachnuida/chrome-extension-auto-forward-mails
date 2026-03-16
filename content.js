// Outlook Email Auto-Forwarder - Content Script
// Monitors for new emails and automatically forwards them

console.log('='.repeat(60));
console.log('🚀 OUTLOOK AUTO-FORWARDER - CONTENT SCRIPT LOADING...');
console.log('='.repeat(60));

const PREFIX = '[Auto-Forward]';
const processedEmails = new Set();

// Configuration
const CONFIG = {
  TIMING: {
    AFTER_EMAIL_CLICK: 3000,
    AFTER_FORWARD_CLICK: 1500,
    AFTER_FILL_TO: 800,
    AFTER_SEND: 1000,
    ELEMENT_TIMEOUT: 5000,
    RETRY_DELAY: 2000,
  },
  MAX_RETRIES: 3,
  MAX_PROCESSED_EMAILS: 100,
};

// Settings
let settings = {
  forwardToEmail: '',
  isEnabled: true,
};

// Initialize
console.log(`${PREFIX} Calling init() function...`);
init();

function init() {
  console.log(`${PREFIX} ✅ Extension loaded successfully!`);
  console.log(`${PREFIX} URL: ${window.location.href}`);
  console.log(`${PREFIX} Domain: ${window.location.hostname}`);
  
  // Load settings
  console.log(`${PREFIX} Loading settings from storage...`);
  loadSettings().then(() => {
    console.log(`${PREFIX} Settings loaded:`, settings);
    if (settings.isEnabled && settings.forwardToEmail) {
      console.log(`${PREFIX} ✅ Auto-forward ENABLED for: ${settings.forwardToEmail}`);
      startMonitoring();
    } else {
      console.log(`${PREFIX} ⚠️ Auto-forward DISABLED or email not configured`);
      console.log(`${PREFIX} Please open extension popup to configure`);
    }
  }).catch(error => {
    console.error(`${PREFIX} ❌ Error loading settings:`, error);
  });
  
  // Load processed emails from storage
  loadProcessedEmails();
  
  // Listen for settings changes
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') {
      if (changes.forwardToEmail) {
        settings.forwardToEmail = changes.forwardToEmail.newValue;
        console.log(`${PREFIX} Forward email updated: ${settings.forwardToEmail}`);
      }
      if (changes.isEnabled) {
        settings.isEnabled = changes.isEnabled.newValue;
        console.log(`${PREFIX} Enabled status changed: ${settings.isEnabled}`);
        
        if (settings.isEnabled && settings.forwardToEmail) {
          startMonitoring();
        }
      }
    }
  });
}

async function loadSettings() {
  return new Promise((resolve, reject) => {
    try {
      chrome.storage.sync.get(['forwardToEmail', 'isEnabled'], (result) => {
        if (chrome.runtime.lastError) {
          console.error(`${PREFIX} Chrome storage error:`, chrome.runtime.lastError);
          reject(chrome.runtime.lastError);
          return;
        }
        settings.forwardToEmail = result.forwardToEmail || '';
        settings.isEnabled = result.isEnabled !== false; // Default true
        console.log(`${PREFIX} Settings from storage:`, result);
        resolve();
      });
    } catch (error) {
      console.error(`${PREFIX} Exception in loadSettings:`, error);
      reject(error);
    }
  });
}

async function loadProcessedEmails() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['processedEmails'], (result) => {
      if (result.processedEmails && Array.isArray(result.processedEmails)) {
        result.processedEmails.forEach(id => processedEmails.add(id));
        console.log(`${PREFIX} Loaded ${processedEmails.size} processed emails from storage`);
      }
      resolve();
    });
  });
}

function saveProcessedEmails() {
  const emailsArray = Array.from(processedEmails).slice(-CONFIG.MAX_PROCESSED_EMAILS);
  chrome.storage.local.set({ processedEmails: emailsArray });
}

function startMonitoring() {
  console.log(`${PREFIX} 🔍 Starting email monitoring...`);
  console.log(`${PREFIX} Looking for inbox container...`);
  
  // Monitor for new emails using MutationObserver
  const observer = new MutationObserver((mutations) => {
    console.log(`${PREFIX} 📝 DOM mutation detected (${mutations.length} mutations)`);
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === 1) {
          checkForNewEmail(node);
        }
      });
    });
  });
  
  // Find and observe the inbox container
  const observeInbox = () => {
    // Outlook inbox is typically in a div with role="list" or similar
    const inboxContainer = document.querySelector('[role="main"]') || document.body;
    
    if (inboxContainer) {
      console.log(`${PREFIX} ✅ Inbox container found:`, inboxContainer.tagName, inboxContainer.className);
      console.log(`${PREFIX} 👁️ Starting MutationObserver...`);
      observer.observe(inboxContainer, {
        childList: true,
        subtree: true,
      });
      console.log(`${PREFIX} ✅ MutationObserver is now active!`);
      
      // Also check existing unread emails on page load
      checkExistingUnreadEmails();
    } else {
      console.log(`${PREFIX} ⚠️ Inbox container not found, retrying in 2 seconds...`);
      setTimeout(observeInbox, 2000);
    }
  };
  
  observeInbox();
}

function checkExistingUnreadEmails() {
  console.log(`${PREFIX} 🔎 Checking for existing unread emails...`);
  const unreadEmails = document.querySelectorAll('[aria-label^="Unread"]');
  console.log(`${PREFIX} 📧 Found ${unreadEmails.length} existing unread emails`);
  
  if (unreadEmails.length === 0) {
    console.log(`${PREFIX} ℹ️ No unread emails found. Waiting for new emails...`);
  }
  
  unreadEmails.forEach((emailElement, index) => {
    const emailId = getEmailId(emailElement);
    const ariaLabel = emailElement.getAttribute('aria-label');
    console.log(`${PREFIX} Email ${index + 1}: ${ariaLabel?.substring(0, 100)}...`);
    
    if (!processedEmails.has(emailId)) {
      console.log(`${PREFIX} 🆕 Processing existing unread email: ${emailId}`);
      handleNewEmail(emailElement);
    } else {
      console.log(`${PREFIX} ⏭️ Email already processed, skipping: ${emailId}`);
    }
  });
}

function checkForNewEmail(node) {
  // Check if this node is an unread email
  const ariaLabel = node.getAttribute?.('aria-label');
  if (ariaLabel && ariaLabel.startsWith('Unread')) {
    const emailId = getEmailId(node);
    
    if (!processedEmails.has(emailId)) {
      console.log(`${PREFIX} New unread email detected: ${emailId}`);
      handleNewEmail(node);
    }
  }
  
  // Also check children
  if (node.querySelectorAll) {
    const unreadEmails = node.querySelectorAll('[aria-label^="Unread"]');
    unreadEmails.forEach((emailElement) => {
      const emailId = getEmailId(emailElement);
      if (!processedEmails.has(emailId)) {
        console.log(`${PREFIX} New unread email detected in children: ${emailId}`);
        handleNewEmail(emailElement);
      }
    });
  }
}

function getEmailId(emailElement) {
  // Try to get unique identifier for email
  return (
    emailElement.getAttribute('data-convid') ||
    emailElement.getAttribute('id') ||
    emailElement.getAttribute('aria-label')?.substring(0, 100) ||
    `email-${Date.now()}`
  );
}

async function handleNewEmail(emailElement) {
  if (!settings.isEnabled || !settings.forwardToEmail) {
    console.log(`${PREFIX} Auto-forward disabled or email not configured`);
    return;
  }
  
  const emailId = getEmailId(emailElement);
  
  // Double-check not already processed
  if (processedEmails.has(emailId)) {
    return;
  }
  
  // Mark as processing to avoid duplicates
  processedEmails.add(emailId);
  saveProcessedEmails();
  
  // Wait a bit to ensure email is fully loaded
  await sleep(500);
  
  // Start auto-forward process
  const success = await autoForwardEmail(emailElement, settings.forwardToEmail);
  
  if (!success) {
    console.log(`${PREFIX} Failed to forward email, will retry later`);
    // Remove from processed so it can be retried
    processedEmails.delete(emailId);
    saveProcessedEmails();
  }
}

async function autoForwardEmail(emailElement, forwardToEmail) {
  try {
    console.log(`${PREFIX} Starting auto-forward process...`);
    
    // Step 1: Click email to open
    console.log(`${PREFIX} Step 1: Opening email...`);
    emailElement.click();
    await sleep(CONFIG.TIMING.AFTER_EMAIL_CLICK);
    
    // Step 2: Wait for reading pane
    console.log(`${PREFIX} Step 2: Waiting for reading pane...`);
    await waitForElement('[role="region"]', CONFIG.TIMING.ELEMENT_TIMEOUT);
    
    // Step 3: Click Forward button
    console.log(`${PREFIX} Step 3: Clicking Forward button...`);
    const forwardButton = await findForwardButton();
    
    if (!forwardButton) {
      console.error(`${PREFIX} ❌ Forward button not found!`);
      
      // Debug: Show all buttons with Forward-related attributes
      const allButtons = document.querySelectorAll('button');
      console.log(`${PREFIX} 📋 Total buttons on page: ${allButtons.length}`);
      
      const forwardRelated = Array.from(allButtons).filter(btn => {
        const ariaLabel = btn.getAttribute('aria-label') || '';
        const title = btn.getAttribute('title') || '';
        const iconName = btn.querySelector('[data-icon-name]')?.getAttribute('data-icon-name') || '';
        return ariaLabel.toLowerCase().includes('forward') || 
               title.toLowerCase().includes('forward') ||
               iconName.includes('Forward');
      });
      
      console.log(`${PREFIX} 📋 Forward-related buttons: ${forwardRelated.length}`);
      forwardRelated.forEach((btn, i) => {
        console.log(`${PREFIX}   ${i+1}. aria-label: "${btn.getAttribute('aria-label')}" | icon: "${btn.querySelector('[data-icon-name]')?.getAttribute('data-icon-name')}"`);
      });
      
      throw new Error('Forward button not found');
    }
    
    console.log(`${PREFIX} ✅ Forward element found:`, forwardButton.getAttribute('aria-label') || forwardButton.getAttribute('title'));
    console.log(`${PREFIX} Element details:`, {
      tagName: forwardButton.tagName,
      role: forwardButton.getAttribute('role'),
      id: forwardButton.id,
      className: forwardButton.className.substring(0, 100),
      tabIndex: forwardButton.tabIndex
    });
    
    console.log(`${PREFIX} 🖱️ Attempting to trigger Forward action...`);
    
    try {
      // Method 1: Try keyboard shortcut FIRST (most reliable)
      console.log(`${PREFIX} 🎹 Method 1: Trying keyboard shortcut Ctrl+Shift+F...`);
      
      // Focus the email first
      document.activeElement?.blur();
      document.body.focus();
      await sleep(100);
      
      // Dispatch keyboard event
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'F',
        code: 'KeyF',
        keyCode: 70,
        which: 70,
        ctrlKey: true,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
        composed: true
      });
      
      document.dispatchEvent(keyEvent);
      document.body.dispatchEvent(keyEvent);
      console.log(`${PREFIX} ✅ Keyboard event dispatched`);
      await sleep(800);
      
      // Check if compose window appeared
      const composeCheck1 = document.querySelector('[aria-label*="Forward"]');
      if (composeCheck1 && composeCheck1.querySelector('[aria-label*="To"]')) {
        console.log(`${PREFIX} ✅ Compose window opened by keyboard shortcut!`);
        await sleep(700);
        // Skip button click methods
        throw new Error('SKIP_BUTTON_CLICK');
      }
      
      // Method 2: Scroll into view
      forwardButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await sleep(300);
      console.log(`${PREFIX} ✅ Scrolled into view`);
      
      // Method 3: For menuitem, use special handling
      if (forwardButton.getAttribute('role') === 'menuitem') {
        console.log(`${PREFIX} 🎯 Forward is a menuitem - using menuitem click sequence...`);
        
        // Hover first (menuitem often needs hover)
        const rect = forwardButton.getBoundingClientRect();
        const mouseoverEvent = new MouseEvent('mouseover', {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2
        });
        forwardButton.dispatchEvent(mouseoverEvent);
        await sleep(100);
        console.log(`${PREFIX} ✅ Hover event dispatched`);
        
        // Click inner span first (user's suggestion)
        const contentSpan = forwardButton.querySelector('.fui-MenuItem__content');
        const textSpan = forwardButton.querySelector('.ye2VL');
        
        if (textSpan) {
          console.log(`${PREFIX} 🎯 Clicking text span (.ye2VL)...`);
          textSpan.click();
          await sleep(100);
        }
        
        if (contentSpan) {
          console.log(`${PREFIX} 🎯 Clicking content span...`);
          contentSpan.click();
          await sleep(100);
        }
        
        // Click the menuitem itself
        console.log(`${PREFIX} 🎯 Clicking menuitem div...`);
        forwardButton.click();
        
        // Dispatch all mouse events
        const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
        const mouseup = new MouseEvent('mouseup', { bubbles: true, cancelable: true });
        const click = new MouseEvent('click', { bubbles: true, cancelable: true });
        
        forwardButton.dispatchEvent(mousedown);
        await sleep(50);
        forwardButton.dispatchEvent(mouseup);
        await sleep(50);
        forwardButton.dispatchEvent(click);
        
        console.log(`${PREFIX} ✅ All menuitem events dispatched`);
        
        // Try triggering keyboard events on menuitem (Enter/Space)
        const enterEvent = new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          bubbles: true,
          cancelable: true
        });
        forwardButton.dispatchEvent(enterEvent);
        console.log(`${PREFIX} ✅ Enter key dispatched on menuitem`);
        
      } else {
        // For button elements
        console.log(`${PREFIX} 🎯 Forward is a button, using standard click...`);
        forwardButton.focus();
        await sleep(100);
        forwardButton.click();
        console.log(`${PREFIX} ✅ Button clicked`);
      }
      
    } catch (e) {
      if (e.message === 'SKIP_BUTTON_CLICK') {
        // Keyboard shortcut worked, continue
      } else {
        console.error(`${PREFIX} ❌ Click error:`, e);
      }
    }
    
    console.log(`${PREFIX} ⏳ Waiting for compose window to appear...`);
    await sleep(CONFIG.TIMING.AFTER_FORWARD_CLICK);
    
    // Step 4: Wait for compose window and To field
    console.log(`${PREFIX} Step 4: Checking if compose window opened...`);
    
    // Debug: Check for compose window indicators
    const composeIndicators = [
      document.querySelector('[role="dialog"]'),
      document.querySelector('[aria-label*="Forward"]'),
      document.querySelector('.compose'),
      document.querySelector('[class*="compose"]'),
      document.querySelector('[class*="Compose"]')
    ];
    
    console.log(`${PREFIX} Compose window indicators:`);
    console.log(`${PREFIX}   - [role="dialog"]: ${composeIndicators[0] ? '✅ Found' : '❌ Not found'}`);
    console.log(`${PREFIX}   - [aria-label*="Forward"]: ${composeIndicators[1] ? '✅ Found' : '❌ Not found'}`);
    console.log(`${PREFIX}   - .compose: ${composeIndicators[2] ? '✅ Found' : '❌ Not found'}`);
    
    console.log(`${PREFIX} Step 4b: Searching for To field...`);
    
    // Debug: List all possible To field candidates
    await sleep(1000);
    console.log(`${PREFIX} 🔍 Searching for To field...`);
    
    // Try multiple selectors
    let toField = document.querySelector('[aria-label="To"]');
    console.log(`${PREFIX} Selector [aria-label="To"]:`, toField ? '✅ Found' : '❌ Not found');
    
    if (!toField) {
      toField = document.querySelector('[aria-label*="To"][role="presentation"]');
      console.log(`${PREFIX} Selector [aria-label*="To"][role="presentation"]:`, toField ? '✅ Found' : '❌ Not found');
    }
    
    if (!toField) {
      toField = document.querySelector('.EditorClass[aria-label*="To"]');
      console.log(`${PREFIX} Selector .EditorClass[aria-label*="To"]:`, toField ? '✅ Found' : '❌ Not found');
    }
    
    if (!toField) {
      toField = document.querySelector('div.g7toD[aria-label*="To"]');
      console.log(`${PREFIX} Selector div.g7toD[aria-label*="To"]:`, toField ? '✅ Found' : '❌ Not found');
    }
    
    if (!toField) {
      toField = document.querySelector('[aria-label*="To"]');
      console.log(`${PREFIX} Selector [aria-label*="To"]:`, toField ? '✅ Found' : '❌ Not found');
    }
    
    if (!toField) {
      toField = document.querySelector('[placeholder*="To"]');
      console.log(`${PREFIX} Selector [placeholder*="To"]:`, toField ? '✅ Found' : '❌ Not found');
    }
    
    if (!toField) {
      toField = document.querySelector('input[type="email"]');
      console.log(`${PREFIX} Selector input[type="email"]:`, toField ? '✅ Found' : '❌ Not found');
    }
    
    if (!toField) {
      toField = document.querySelector('[role="combobox"]');
      console.log(`${PREFIX} Selector [role="combobox"]:`, toField ? '✅ Found' : '❌ Not found');
    }
    
    if (!toField) {
      // Try finding by contenteditable
      const editables = document.querySelectorAll('[contenteditable="true"]');
      console.log(`${PREFIX} Found ${editables.length} contenteditable elements`);
      toField = Array.from(editables).find(el => {
        const label = el.getAttribute('aria-label') || '';
        return label.toLowerCase().includes('to');
      });
      console.log(`${PREFIX} Selector contenteditable with To:`, toField ? '✅ Found' : '❌ Not found');
    }
    
    if (!toField) {
      // Debug: Show all input-like elements
      const inputs = document.querySelectorAll('input, textarea, [contenteditable="true"], [role="textbox"], [role="combobox"]');
      console.log(`${PREFIX} 📋 Found ${inputs.length} input-like elements in compose window:`);
      inputs.forEach((input, i) => {
        console.log(`${PREFIX}   ${i+1}. ${input.tagName} - aria-label: "${input.getAttribute('aria-label')}" - placeholder: "${input.getAttribute('placeholder')}" - role: "${input.getAttribute('role')}"`);
      });
      
      throw new Error('To field not found with any selector');
    }
    
    console.log(`${PREFIX} ✅ To field found:`, toField.tagName, toField.getAttribute('aria-label') || toField.getAttribute('placeholder'));
    await sleep(500);
    
    // Step 5: Fill recipient email
    console.log(`${PREFIX} Step 5: Filling recipient: ${forwardToEmail}`);
    await fillToField(toField, forwardToEmail);
    console.log(`${PREFIX} ⏳ Waiting for recipient validation and Send button to appear...`);
    await sleep(2000); // Increased from 800ms to 2000ms for validation
    
    // Step 6: Click Send button
    console.log(`${PREFIX} Step 6: Searching for Send button...`);
    
    // Wait a bit more for recipient validation
    await sleep(1000);
    
    // CORRECT SELECTOR: data-testid is on parent DIV, button is inside!
    let sendButton = null;
    let sendButtonContainer = document.querySelector('[data-testid="ComposeSendButton"]');
    
    if (sendButtonContainer) {
      console.log(`${PREFIX} ✅ Found Send button container with data-testid="ComposeSendButton"`);
      // Get the actual button inside the container
      sendButton = sendButtonContainer.querySelector('button[aria-label="Send"]') ||
                   sendButtonContainer.querySelector('button[id*="primaryActionButton"]') ||
                   sendButtonContainer.querySelector('button');
      console.log(`${PREFIX} Send button inside container:`, sendButton ? '✅ Found' : '❌ Not found');
    } else {
      console.log(`${PREFIX} ❌ Send button container not found`);
    }
    
    // Fallback: Direct button search
    if (!sendButton) {
      sendButton = document.querySelector('button[aria-label="Send"]');
      console.log(`${PREFIX} Fallback button[aria-label="Send"]:`, sendButton ? '✅ Found' : '❌ Not found');
    }
    
    if (!sendButton) {
      sendButton = document.querySelector('button[id*="primaryActionButton"][aria-label*="Send"]');
      console.log(`${PREFIX} Fallback button[id*="primaryActionButton"]:`, sendButton ? '✅ Found' : '❌ Not found');
    }
    
    if (!sendButton) {
      sendButton = document.querySelector('button[title*="Send"]');
      console.log(`${PREFIX} Fallback button[title*="Send"]:`, sendButton ? '✅ Found' : '❌ Not found');
    }
    
    if (!sendButton) {
      // Try finding in compose area by class (fui-SplitButton__primaryActionButton)
      sendButton = document.querySelector('.fui-SplitButton__primaryActionButton[aria-label="Send"]');
      console.log(`${PREFIX} Fallback .fui-SplitButton__primaryActionButton:`, sendButton ? '✅ Found' : '❌ Not found');
    }
    
    if (!sendButton) {
      // Search by text content
      const composeArea = document.querySelector('[aria-label*="Forward"]') || document.body;
      const allButtons = composeArea.querySelectorAll('button');
      console.log(`${PREFIX} 🔍 Scanning ${allButtons.length} buttons in compose area...`);
      
      sendButton = Array.from(allButtons).find(btn => {
        const text = btn.textContent?.trim().toLowerCase() || '';
        const ariaLabel = (btn.getAttribute('aria-label') || '').toLowerCase();
        const title = (btn.getAttribute('title') || '').toLowerCase();
        return text === 'send' || ariaLabel === 'send' || title.includes('send');
      });
      
      console.log(`${PREFIX} Text search for "Send":`, sendButton ? '✅ Found' : '❌ Not found');
    }
    
    if (!sendButton) {
      // Debug: List all buttons in compose area
      const composeArea = document.querySelector('[aria-label*="Forward"]') || document.body;
      const buttons = composeArea.querySelectorAll('button');
      console.log(`${PREFIX} 📋 Found ${buttons.length} buttons in compose area:`);
      
      Array.from(buttons).slice(0, 20).forEach((btn, i) => {
        const disabled = btn.disabled || btn.getAttribute('aria-disabled') === 'true' ? '🔒 DISABLED' : '✅ ENABLED';
        console.log(`${PREFIX}   ${i+1}. ${disabled} | Text: "${btn.textContent?.trim().substring(0, 30)}" | aria-label: "${btn.getAttribute('aria-label')}" | data-testid: "${btn.getAttribute('data-testid')}" | data-icon: "${btn.querySelector('[data-icon-name]')?.getAttribute('data-icon-name')}"`);
      });
      
      throw new Error('Send button not found with any selector');
    }
    
    console.log(`${PREFIX} ✅ Send button found:`, sendButton.textContent?.trim() || sendButton.getAttribute('aria-label'));
    
    if (sendButton.disabled || sendButton.getAttribute('aria-disabled') === 'true') {
      console.warn(`${PREFIX} ⚠️ Send button is disabled, waiting 2 more seconds...`);
      await sleep(2000);
      
      if (sendButton.disabled || sendButton.getAttribute('aria-disabled') === 'true') {
        throw new Error('Send button is still disabled after waiting');
      }
    }
    
    console.log(`${PREFIX} 🖱️ Clicking Send button...`);
    sendButton.click();
    
    // Also dispatch events
    sendButton.dispatchEvent(new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      view: window
    }));
    
    console.log(`${PREFIX} ✅ Send button clicked!`);
    await sleep(CONFIG.TIMING.AFTER_SEND);
    
    console.log(`${PREFIX} ✅ Email forwarded successfully!`);
    return true;
    
  } catch (error) {
    console.error(`${PREFIX} ❌ Auto-forward failed:`, error.message);
    return false;
  }
}

function findForwardButton() {
  // First try: menuitem (for outlook.cloud.microsoft.com)
  let forwardBtn = document.querySelector('[role="menuitem"][aria-label="Forward"]');
  if (forwardBtn) {
    console.log(`${PREFIX} Found Forward as menuitem`);
    return forwardBtn;
  }
  
  // Second try: menuitem with partial match
  forwardBtn = document.querySelector('[role="menuitem"][aria-label*="Forward"]');
  if (forwardBtn) {
    console.log(`${PREFIX} Found Forward as menuitem (partial)`);
    return forwardBtn;
  }
  
  // Third try: button with icon
  forwardBtn = document.querySelector('[data-icon-name="ArrowForwardRegular"]')?.closest('button');
  if (forwardBtn) {
    console.log(`${PREFIX} Found Forward button with icon`);
    return forwardBtn;
  }
  
  // Fourth try: regular button
  forwardBtn = document.querySelector('button[aria-label*="Forward"]');
  if (forwardBtn) {
    console.log(`${PREFIX} Found Forward button`);
    return forwardBtn;
  }
  
  // Fifth try: scan all clickable elements
  const clickableElements = document.querySelectorAll('button, [role="button"], [role="menuitem"]');
  forwardBtn = Array.from(clickableElements).find(el => {
    const label = el.getAttribute('aria-label') || '';
    const text = el.textContent || '';
    return label.includes('Forward') || text.includes('Forward');
  });
  
  if (forwardBtn) {
    console.log(`${PREFIX} Found Forward element:`, forwardBtn.tagName, forwardBtn.getAttribute('role'));
    return forwardBtn;
  }
  
  return null;
}

async function fillToField(toField, email) {
  console.log(`${PREFIX} 📝 Filling To field with: ${email}`);
  console.log(`${PREFIX} To field type:`, {
    tagName: toField.tagName,
    type: toField.type,
    contentEditable: toField.contentEditable,
    role: toField.getAttribute('role'),
    ariaLabel: toField.getAttribute('aria-label')
  });
  
  // Method 1: Click to focus
  toField.click();
  await sleep(200);
  
  // Method 2: Focus the field
  toField.focus();
  await sleep(200);
  console.log(`${PREFIX} ✅ To field focused`);
  
  // Method 3: Clear existing content
  toField.innerText = '';
  toField.textContent = '';
  if (toField.value !== undefined) {
    toField.value = '';
  }
  
  // Method 4: Type character by character (more realistic)
  console.log(`${PREFIX} 💬 Typing email character by character...`);
  for (let i = 0; i < email.length; i++) {
    const char = email[i];
    
    // Simulate typing each character
    const keydownEvent = new KeyboardEvent('keydown', {
      key: char,
      code: `Key${char.toUpperCase()}`,
      bubbles: true,
      cancelable: true
    });
    const keypressEvent = new KeyboardEvent('keypress', {
      key: char,
      code: `Key${char.toUpperCase()}`,
      bubbles: true,
      cancelable: true
    });
    const inputEvent = new InputEvent('input', {
      data: char,
      bubbles: true,
      cancelable: true
    });
    const keyupEvent = new KeyboardEvent('keyup', {
      key: char,
      code: `Key${char.toUpperCase()}`,
      bubbles: true,
      cancelable: true
    });
    
    toField.dispatchEvent(keydownEvent);
    toField.dispatchEvent(keypressEvent);
    
    // Add character to content
    if (toField.contentEditable === 'true') {
      toField.innerText += char;
    } else {
      toField.value = (toField.value || '') + char;
    }
    
    toField.dispatchEvent(inputEvent);
    toField.dispatchEvent(keyupEvent);
    
    // Small delay between characters
    await sleep(10);
  }
  
  console.log(`${PREFIX} ✅ Email typed: ${toField.innerText || toField.value}`);
  
  // Method 5: Trigger change events
  toField.dispatchEvent(new Event('input', { bubbles: true }));
  toField.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(300);
  
  // Method 6: Simulate Enter key to confirm the recipient
  console.log(`${PREFIX} ⏎ Pressing Enter to confirm recipient...`);
  toField.dispatchEvent(new KeyboardEvent('keydown', { 
    key: 'Enter', 
    keyCode: 13,
    code: 'Enter',
    bubbles: true,
    cancelable: true
  }));
  
  toField.dispatchEvent(new KeyboardEvent('keypress', { 
    key: 'Enter', 
    keyCode: 13,
    code: 'Enter',
    bubbles: true,
    cancelable: true
  }));
  
  toField.dispatchEvent(new KeyboardEvent('keyup', { 
    key: 'Enter', 
    keyCode: 13,
    code: 'Enter',
    bubbles: true,
    cancelable: true
  }));
  
  console.log(`${PREFIX} ✅ To field filled and Enter pressed`);
}

function waitForElement(selector, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const element = document.querySelector(selector);
    if (element) {
      return resolve(element);
    }
    
    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element ${selector} not found after ${timeout}ms`));
    }, timeout);
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Log extension status
console.log('='.repeat(60));
console.log(`${PREFIX} ✅ Content script initialized and ready!`);
console.log(`${PREFIX} Waiting for page to load...`);
console.log('='.repeat(60));
