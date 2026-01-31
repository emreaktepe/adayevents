# 📧 Email Sistemi - Hızlı Kurulum Rehberi

## ⚡ Hızlı Başlangıç (3 Adım)

### 1️⃣ Environment Variables Ayarla

`.env` dosyası oluştur ve şunları ekle:

```env
# Email Backend URL (MUTLAKA GEREKLİ!)
# Localhost için:
VITE_EMAIL_BACKEND_URL=http://localhost:3001

# Production için (hosting'inizin URL'i):
# VITE_EMAIL_BACKEND_URL=https://bilgimezun.com.tr:3001
# veya subdomain kullanıyorsanız:
# VITE_EMAIL_BACKEND_URL=https://email.bilgimezun.com.tr

# Email Server Port
EMAIL_SERVER_PORT=3001

# SMTP Ayarları (Gmail örneği)
VITE_SMTP_HOST=smtp.gmail.com
VITE_SMTP_PORT=587
VITE_SMTP_USER=sizin-email@gmail.com
VITE_SMTP_PASS=gmail-app-password-buraya
VITE_SMTP_FROM=sizin-email@gmail.com
```

### 2️⃣ Email Server'ı Başlat

```bash
# Development (localhost)
npm run start:email

# veya direkt
node email-server.js
```

Başarılı çıktı:
```
============================================================
🚀 Email Backend Server Started!
============================================================
📡 Server running on: http://localhost:3001
🏥 Health check: http://localhost:3001/health
🧪 Test connection: http://localhost:3001/api/test-connection
📧 Send email: POST http://localhost:3001/api/send-email
============================================================
```

### 3️⃣ Test Et

```bash
# Health check
curl http://localhost:3001/health

# SMTP connection test
curl http://localhost:3001/api/test-connection
```

## 🌐 Production'a Alma

### Senaryo 1: Ayrı Port (Basit)

**1. Her iki servisi başlat:**
```bash
# React app build
npm run build

# React app serve (port 3000)
npx serve -s dist -l 3000

# Email server (port 3001)
node email-server.js
```

**2. .env ayarı:**
```env
VITE_EMAIL_BACKEND_URL=https://domain.com:3001
```

### Senaryo 2: Subdomain (Önerilen)

**1. DNS ayarı:**
- `A Record`: `email.bilgimezun.com.tr` → Sunucu IP

**2. Nginx:**
```nginx
server {
    server_name email.bilgimezun.com.tr;
    location / {
        proxy_pass http://localhost:3001;
    }
}
```

**3. .env ayarı:**
```env
VITE_EMAIL_BACKEND_URL=https://email.bilgimezun.com.tr
```

### Senaryo 3: PM2 ile Auto-Start

```bash
# Email server'ı PM2 ile başlat
pm2 start email-server.js --name bilgi-email

# Otomatik başlatma
pm2 startup
pm2 save
```

## 🐛 Sorunlar ve Çözümler

### ❌ "Email backend sunucusuna bağlanılamadı"

**Neden:** `VITE_EMAIL_BACKEND_URL` yanlış veya email server çalışmıyor.

**Çözüm:**
```bash
# 1. Email server çalışıyor mu?
curl http://localhost:3001/health

# 2. .env dosyasında VITE_EMAIL_BACKEND_URL var mı?
cat .env | grep VITE_EMAIL_BACKEND_URL

# 3. Eğer .env değiştirdiyseniz React'ı yeniden build edin
npm run build
```

### ❌ "SMTP credentials not configured"

**Neden:** SMTP ayarları eksik veya yanlış.

**Çözüm:**
```bash
# 1. .env dosyasını kontrol et
cat .env | grep VITE_SMTP

# 2. Email server'ı restart et
pm2 restart bilgi-email

# 3. SMTP connection'ı test et
curl http://localhost:3001/api/test-connection
```

### ❌ CORS Hatası

**Neden:** Email server, frontend'den gelen isteklere izin vermiyor.

**Çözüm - email-server.js'de:**
```javascript
// Satır 21'i değiştir:
app.use(cors({
  origin: ['https://bilgimezun.com.tr', 'http://localhost:5173'],
  credentials: true
}));
```

## 📍 Dosya Konumları

```
bilgi/
├── email-server.js          ← Email backend server
├── .env                     ← Environment variables (BURASI ÖNEMLİ!)
├── package.json
├── src/
│   └── api/
│       └── emailAPI.ts      ← Frontend email client
└── dist/                    ← React build output
```

## ✅ Production Checklist

Hosting'e yüklemeden önce:

- [ ] `.env` dosyası oluşturuldu
- [ ] `VITE_EMAIL_BACKEND_URL` production URL'i ile set edildi
- [ ] SMTP credentials doğru (test edildi)
- [ ] `npm run build` yapıldı
- [ ] Email server başlatıldı ve çalışıyor
- [ ] `/health` endpoint'i erişilebilir
- [ ] `/api/test-connection` başarılı
- [ ] Firewall/port ayarları yapıldı (3001 açık mı?)

## 🔑 Gmail App Password Alma

1. Google Account → Security
2. 2-Step Verification'ı aktif et
3. App Passwords → "Mail" seç
4. 16 haneli şifreyi kopyala
5. `.env` dosyasında `VITE_SMTP_PASS` olarak kullan

## 📚 Detaylı Dokümantasyon

Daha fazla bilgi için:
- `NODEJS-HOSTING-EMAIL-SETUP.md` - Detaylı hosting rehberi
- `PRODUCTION-DEPLOYMENT.md` - Genel production deployment

## 🆘 Hala Çalışmıyor mu?

1. **Console loglarını kontrol et:**
   ```bash
   # Email server logs
   pm2 logs bilgi-email
   ```

2. **Browser console'u kontrol et:**
   - F12 → Console
   - Network tab → `send-email` request'ine bak

3. **Email server'a direkt istek at:**
   ```bash
   curl -X POST http://localhost:3001/api/send-test-email \
     -H "Content-Type: application/json" \
     -d '{"to":"test@example.com"}'
   ```

## 🎯 TL;DR (Çok Kısa Özet)

```bash
# 1. .env dosyasını doldur (özellikle VITE_EMAIL_BACKEND_URL)
# 2. Email server'ı başlat
node email-server.js
# 3. Test et
curl http://localhost:3001/health
```

**Production'da unutma:** `VITE_EMAIL_BACKEND_URL` hosting URL'inize set et!

