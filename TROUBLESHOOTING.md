# 🔧 Troubleshooting Guide

## Không Thấy Log Gì Cả?

### Bước 1: Kiểm Tra Extension Đã Load Chưa

1. Mở Chrome → `chrome://extensions/`
2. Tìm "Outlook Email Auto-Forwarder"
3. Kiểm tra:
   - ✅ Extension có màu xanh (enabled)?
   - ✅ Có lỗi đỏ nào không?
   - ✅ Toggle "Developer mode" đã bật?

### Bước 2: Kiểm Tra Console Đúng Tab

**QUAN TRỌNG:** Phải mở Console trên đúng tab Outlook!

1. Đang ở tab Outlook (https://outlook.office.com)
2. Nhấn `F12` để mở DevTools
3. Chọn tab "Console"
4. Bạn sẽ thấy logs này ngay khi refresh trang:

```
============================================================
🚀 OUTLOOK AUTO-FORWARDER - CONTENT SCRIPT LOADING...
============================================================
[Auto-Forward] ✅ Content script initialized and ready!
[Auto-Forward] Waiting for page to load...
============================================================
[Auto-Forward] Calling init() function...
[Auto-Forward] ✅ Extension loaded successfully!
[Auto-Forward] URL: https://outlook.office.com/mail/...
[Auto-Forward] Domain: outlook.office.com
[Auto-Forward] Loading settings from storage...
```

### Bước 3: Nếu Vẫn KHÔNG Thấy Log

**Nguyên nhân 1: Extension chưa inject vào page**

→ **Giải pháp:**
1. Reload extension:
   - Vào `chrome://extensions/`
   - Click nút reload (↻) ở extension
2. Refresh lại tab Outlook (F5)
3. Mở Console lại (F12)

**Nguyên nhân 2: URL không match**

→ **Kiểm tra URL:**
- URL phải bắt đầu với: `https://outlook.office.com/` HOẶC `https://outlook.live.com/`
- Nếu bạn dùng domain khác (ví dụ: `outlook.office365.com`), extension đã support!

**Nguyên nhân 3: Có lỗi JavaScript**

→ **Kiểm tra:**
1. Mở Console (F12)
2. Xem có error màu đỏ không?
3. Chụp ảnh error gửi cho tôi

### Bước 4: Test Thủ Công

Chạy lệnh này trong Console để test:

```javascript
// Test 1: Check if content script loaded
console.log('Testing extension...');

// Test 2: Check storage access
chrome.storage.sync.get(['forwardToEmail', 'isEnabled'], (result) => {
  console.log('Settings:', result);
});

// Test 3: Check for unread emails
const unreadEmails = document.querySelectorAll('[aria-label^="Unread"]');
console.log('Unread emails found:', unreadEmails.length);
unreadEmails.forEach((email, i) => {
  console.log(`Email ${i + 1}:`, email.getAttribute('aria-label').substring(0, 80));
});
```

### Bước 5: Kiểm Tra Manifest

URL của bạn có match với manifest không?

```json
"content_scripts": [
  {
    "matches": [
      "https://outlook.office.com/*",
      "https://outlook.live.com/*",
      "https://outlook.office365.com/*"
    ]
  }
]
```

## Debug Checklist

- [ ] Extension enabled trong chrome://extensions/
- [ ] Không có error đỏ trong chrome://extensions/
- [ ] Đang ở đúng tab Outlook
- [ ] Console mở trên tab Outlook (không phải background page)
- [ ] URL là outlook.office.com hoặc outlook.live.com
- [ ] Đã refresh trang sau khi load extension
- [ ] Đã cấu hình email trong popup

## Lỗi Thường Gặp

### Lỗi: "Cannot access chrome.storage"
→ Extension chưa được load đúng, reload extension

### Không thấy log "Extension loaded"
→ Content script chưa chạy:
1. Check manifest.json có đúng không
2. Reload extension
3. Refresh trang Outlook

### Thấy log "disabled or email not configured"
→ Chưa setup:
1. Click icon extension
2. Nhập email
3. Bật "Enable auto-forwarding"
4. Save

### Thấy log nhưng không forward
→ Không có email mới hoặc đã forward rồi:
1. Gửi email mới
2. Xem console chi tiết
3. Check email đã ở trạng thái "Unread" chưa

## Test Script

Copy/paste vào Console để test:

```javascript
// Full diagnostic test
(function() {
  console.log('='.repeat(60));
  console.log('🔍 EXTENSION DIAGNOSTIC TEST');
  console.log('='.repeat(60));
  
  // Test 1: Extension presence
  if (typeof chrome !== 'undefined' && chrome.storage) {
    console.log('✅ Chrome Extension API available');
  } else {
    console.log('❌ Chrome Extension API not available!');
    return;
  }
  
  // Test 2: Settings
  chrome.storage.sync.get(['forwardToEmail', 'isEnabled'], (result) => {
    console.log('📧 Forward Email:', result.forwardToEmail || '(not set)');
    console.log('⚡ Enabled:', result.isEnabled !== false ? 'YES' : 'NO');
  });
  
  // Test 3: Unread emails
  setTimeout(() => {
    const unreadEmails = document.querySelectorAll('[aria-label^="Unread"]');
    console.log('📨 Unread emails in DOM:', unreadEmails.length);
    
    if (unreadEmails.length > 0) {
      console.log('First unread email:', unreadEmails[0].getAttribute('aria-label').substring(0, 100));
    }
    
    // Test 4: Forward button
    const forwardBtn = document.querySelector('[data-icon-name="ArrowForwardRegular"]');
    console.log('➡️ Forward button exists:', forwardBtn ? 'YES' : 'NO');
    
    console.log('='.repeat(60));
    console.log('✅ Diagnostic test complete!');
    console.log('='.repeat(60));
  }, 500);
})();
```

## Cần Thêm Trợ Giúp?

Nếu vẫn không hoạt động, hãy:
1. Chụp ảnh màn hình console
2. Chụp ảnh chrome://extensions/
3. Cho tôi biết URL Outlook chính xác của bạn
