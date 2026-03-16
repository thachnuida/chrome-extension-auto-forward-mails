# Quick Installation Guide

## Cài Đặt Extension (Installation)

### Bước 1: Load Extension vào Chrome

1. Mở Chrome và truy cập: `chrome://extensions/`
2. Bật "Developer mode" (góc trên bên phải)
3. Click "Load unpacked" (Tải tiện ích giải nén)
4. Chọn folder: `d:\apps\chrome-extension-auto-forward-mails`
5. Extension sẽ xuất hiện trong danh sách

### Bước 2: Cấu Hình (Configuration)

1. Click vào icon extension trên thanh công cụ Chrome
2. Nhập email nhận (Forward to): `your-email@gmail.com`
3. Đánh dấu "Enable auto-forwarding"
4. Click "Save Settings"

### Bước 3: Sử Dụng (Usage)

1. Mở Outlook: https://outlook.office.com
2. Đăng nhập vào tài khoản công nghiệp
3. Giữ tab Outlook mở
4. Extension sẽ tự động forward email mới!

## Kiểm Tra Hoạt Động (Testing)

### Xem Logs:

1. Trên trang Outlook, nhấn `F12` để mở DevTools
2. Chuyển qua tab "Console"
3. Filter: `[Auto-Forward]`
4. Bạn sẽ thấy logs như:
   ```
   [Auto-Forward] Extension loaded
   [Auto-Forward] Monitoring inbox for new emails...
   [Auto-Forward] New unread email detected: ...
   [Auto-Forward] Starting auto-forward process...
   [Auto-Forward] ✅ Email forwarded successfully!
   ```

### Kiểm Tra Thủ Công:

1. Gửi 1 email test đến Outlook của bạn
2. Xem console logs
3. Kiểm tra email nhận (Gmail) để xác nhận đã forward

## Troubleshooting

### Extension không hoạt động?

✅ **Kiểm tra:**
- Extension đã được enable chưa?
- Email forward đã nhập đúng chưa?
- Tab Outlook có đang mở không?
- Console có báo lỗi gì không?

### Email không được forward?

✅ **Thử:**
1. Refresh lại trang Outlook
2. Disable/Enable extension
3. Xem console logs để debug
4. Kiểm tra email có phải "Unread" không

### Lỗi "Forward button not found"?

⚠️ Microsoft có thể đã thay đổi UI. Cần update selectors trong `content.js`

## Các Selectors Quan Trọng

Nếu Outlook thay đổi UI, update trong file `content.js`:

```javascript
// Line ~170: Forward button
const forwardButton = document.querySelector('[data-icon-name="ArrowForwardRegular"]');

// Line ~240: To field  
const toField = document.querySelector('[aria-label="To"]');

// Line ~250: Send button
const sendButton = document.querySelector('[data-testid="ComposeSendButton"]');
```

## Xóa Extension (Uninstall)

1. Vào `chrome://extensions/`
2. Tìm "Outlook Email Auto-Forwarder"
3. Click "Remove"

## Hỗ Trợ (Support)

Nếu gặp vấn đề:
1. Kiểm tra console logs
2. Xem file README.md để biết chi tiết
3. Kiểm tra cấu trúc HTML Outlook có thay đổi không

---

**Lưu Ý:** Extension chỉ hoạt động khi tab Outlook đang mở!
