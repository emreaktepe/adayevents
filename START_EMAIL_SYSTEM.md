# 🚀 Email Sistemi Başlatma - Hızlı Başlangıç

## 📋 3 Basit Adım

### 1️⃣ Backend Email Server'ı Başlatın

**YENİ TERMINAL AÇIN** ve şunu çalıştırın:

```bash
node email-server.js
```

**Beklenen çıktı:**
```
============================================================
🚀 Email Backend Server Started!
============================================================
📡 Server running on: http://localhost:3001
✅ Ready to send emails!
```

✅ Bu terminal **açık kalmalı**!

---

### 2️⃣ Frontend Uygulamasını Başlatın

**BAŞKA BİR TERMINAL AÇIN** ve şunu çalıştırın:

```bash
npm run dev
```

**Beklenen çıktı:**
```
VITE v5.4.2  ready in 500 ms

➜  Local:   http://localhost:5173/
```

✅ Bu terminal de **açık kalmalı**!

---

### 3️⃣ Tarayıcıda Test Edin

1. Tarayıcıda `http://localhost:5173` açın
2. Admin paneline giriş yapın
3. **Moderation** → **Events** tabına gidin
4. Bir etkinlik seçin
5. **"📧 Mail Gönder"** butonuna tıklayın
6. Alıcıları seçin
7. **"Email Gönder"** butonuna tıklayın
8. ✅ **Gerçek mail gönderilecek!**

---

## 🎯 İki Terminal Çalışmalı

```
Terminal 1: node email-server.js    (Backend - Port 3001)
Terminal 2: npm run dev              (Frontend - Port 5173)
```

**Her ikisi de aynı anda çalışmalı!**

---

## ✅ Kontrol Listesi

Başlamadan önce:

- [ ] `.env` dosyası var ve SMTP bilgileri girildi
- [ ] SMTP testi başarılı (`node test-smtp.js`)
- [ ] Terminal 1'de `node email-server.js` çalışıyor
- [ ] Terminal 2'de `npm run dev` çalışıyor
- [ ] `http://localhost:3001/health` açılıyor
- [ ] `http://localhost:5173` açılıyor

---

## 🧪 Hızlı Test

Backend çalışıyor mu test edin:

**Tarayıcıda açın:**
```
http://localhost:3001/health
```

**Görmelisiniz:**
```json
{
  "status": "ok",
  "message": "Email server is running"
}
```

---

## 🐛 Sorun mu var?

### Backend başlamıyor

**Kontrol edin:**
```bash
# .env dosyası var mı?
dir .env

# SMTP bilgileri doğru mu?
node test-smtp.js your-email@gmail.com
```

### Frontend backend'e bağlanamıyor

**Kontrol edin:**
1. Backend çalışıyor mu? → `http://localhost:3001/health`
2. Port 3001 açık mı?
3. İki terminal de açık mı?

---

## 📝 Özet

**Çalıştırma sırası:**

```bash
# Terminal 1
node email-server.js

# Terminal 2  
npm run dev

# Tarayıcı
http://localhost:5173
```

**Şimdi gerçek mail gönderebilirsiniz! 🎉**

