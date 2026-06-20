# Skill: email-report

Trigger: user says "gửi email report", "send report", "email từ sheet", "note template", "/email-report", hoặc paste link Google Sheet kèm yêu cầu gửi email.

---

## Email Template (Meeting Notes)

Dùng template này để render nội dung email từ sheet data:

```
Subject: [PROJECT NAME] - Meeting Notes [DD/MM/YYYY]

Dear [recipients],

Em xin phép gửi [hai/các] anh notes cuộc họp [Project Name] vào ngày [DATE].

1. Mục tiêu của cuộc họp:
   - [objective 1]
   - [objective 2]
   - ...

2. Công việc tiếp theo:
   - Về phía [Person A]: [action items]
   - Về phía [Person B]: [action items]
   - Về phía [Person C]: [action items]
   - ...

3. Một số thông tin thêm:
   - [additional info 1]
   - [additional info 2]
   - ...

Rất mong [hai/các] anh góp ý thêm cho em nếu em có thiếu sót hay bỏ qua nội dung quan trọng nào, em xin chân thành cảm ơn.

Best regards,
[Sender name]
```

---

## Steps

### 1. Read the sheet
Extract spreadsheet ID from the URL (between `/d/` and `/edit`).

Use `mcp__google-docs__readSpreadsheet` with range `A1:Z100`.

Fallback nếu lỗi: dùng `mcp__google-sheets__readSpreadsheet` (cần restart Claude Code để load).

### 2. Parse the data
Map sheet content to template sections:
- **Date** → from sheet header or cell containing date
- **Project name** → from sheet title or top cell
- **Meeting objectives** → rows tagged as goals/objectives/mục tiêu
- **Next steps per person** → rows with person name + action
- **Additional info** → remaining notable data points

### 3. Render email
Fill the template above with the parsed data.
Produce a clean plain-text draft and show it to the user for review.

Format shown to user:
```
--- PREVIEW ---
Subject: ...

[full email body]
--- END PREVIEW ---
```

### 4. Ask for confirmation
After showing the preview, ask:
> "Nội dung ok chưa? Nếu ok em gửi cho ai? (nhập email hoặc tên)"

Wait for the user to:
- Confirm + provide recipient(s) → proceed to send
- Request edits → apply edits, re-show preview
- Cancel → stop

### 5. Send
Use Bash to run the HTML email script (supports bold, underline, italic):
```bash
node send-html-email.js --file email-test.json
```

Build the JSON payload with `htmlBody` using HTML tags:
- Section headers: `<u><strong>Tiêu đề:</strong></u>`
- Person labels: `<strong>Về phía anh X:</strong>`
- Bold italic: `<strong><em>text</em></strong>`
- Line breaks: `<br>`

Confirm after sending: "Đã gửi email đến [recipient] ✓"
