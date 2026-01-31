# 📧 Node.js Hosting'de Email Server Yapılandırması

## 🎯 Genel Bakış

Bu proje **iki ayrı Node.js uygulaması** içerir:
1. **Ana React Uygulaması** (Vite ile build edilir → `dist/` klasörü)
2. **Email Backend Server** (`email-server.js` → Express.js)

## 📁 Dosya Yapısı

```
bilgi/
├── email-server.js          # Email backend server
├── package.json             # Dependencies
├── dist/                    # React build çıktısı (npm run build)
├── src/                     # React source code
│   └── api/
│       └── emailAPI.ts      # Frontend email API client
└── .env                     # Environment variables
```

## 🚀 Hosting Senaryoları

### Seçenek 1: Tek Domain, İki Port (Önerilen)

**Ana domain:** `https://bilgimezun.com.tr` (React app)
**Email API:** `https://bilgimezun.com.tr:3001` veya subdomain

#### Adımlar:

1. **React uygulamasını build edin:**
```bash
npm run build
```

2. **Her iki servisi başlatın:**

**Option A - PM2 ile (Önerilen):**
```bash
# PM2 kur (eğer yoksa)
npm install -g pm2

# React app için static server
pm2 serve dist 3000 --name "bilgi-frontend"

# Email server
pm2 start email-server.js --name "bilgi-email-server"

# Servisleri kaydet (otomatik başlat)
pm2 save
pm2 startup
```

**Option B - Manuel:**
```bash
# Terminal 1: React app (static server gerekli)
npx serve -s dist -l 3000

# Terminal 2: Email server
node email-server.js
```

3. **Environment Variables (.env dosyası):**
```env
# Email Backend URL - MUTLAKA GEREKLİ!
VITE_EMAIL_BACKEND_URL=http://localhost:3001

# Eğer subdomain kullanıyorsanız:
# VITE_EMAIL_BACKEND_URL=https://email.bilgimezun.com.tr

# Eğer aynı domain farklı port kullanıyorsanız:
# VITE_EMAIL_BACKEND_URL=https://bilgimezun.com.tr:3001

# SMTP Ayarları
EMAIL_SERVER_PORT=3001
VITE_SMTP_HOST=smtp.gmail.com
VITE_SMTP_PORT=587
VITE_SMTP_USER=your-email@gmail.com
VITE_SMTP_PASS=your-app-password-here
VITE_SMTP_FROM=your-email@gmail.com
```

4. **Nginx Reverse Proxy Yapılandırması (Önerilen):**

```nginx
# /etc/nginx/sites-available/bilgimezun.com.tr

server {
    listen 80;
    server_name bilgimezun.com.tr www.bilgimezun.com.tr;
    
    # React App (Frontend)
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Email Backend API
    location /api/email/ {
        rewrite ^/api/email/(.*)$ /api/$1 break;
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Bu durumda `.env` ayarı:
```env
VITE_EMAIL_BACKEND_URL=https://bilgimezun.com.tr/api/email
```

### Seçenek 2: Subdomain Kullanımı (Daha Temiz)

**Ana domain:** `https://bilgimezun.com.tr` (React app)
**Email API:** `https://email.bilgimezun.com.tr` (Email server)

#### Nginx Yapılandırması:

```nginx
# Ana domain - React App
server {
    listen 80;
    server_name bilgimezun.com.tr www.bilgimezun.com.tr;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Subdomain - Email Server
server {
    listen 80;
    server_name email.bilgimezun.com.tr;
    
    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### .env ayarı:
```env
VITE_EMAIL_BACKEND_URL=https://email.bilgimezun.com.tr
```

### Seçenek 3: Tek Server.js ile Birleştirme (İsteğe Bağlı)

Her iki uygulamayı tek bir Express server'da çalıştırabilirsiniz.

**`server.js` oluşturun:**

```javascript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// SMTP Transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.VITE_SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.VITE_SMTP_PORT || '587'),
    secure: process.env.VITE_SMTP_PORT === '465',
    auth: {
      user: process.env.VITE_SMTP_USER || '',
      pass: process.env.VITE_SMTP_PASS || '',
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Email API Routes (email-server.js içeriğini kopyalayın)
app.post('/api/send-email', async (req, res) => {
  // email-server.js'deki aynı kod
  // ...
});

app.get('/api/test-connection', async (req, res) => {
  // email-server.js'deki aynı kod
  // ...
});

app.post('/api/send-test-email', async (req, res) => {
  // email-server.js'deki aynı kod
  // ...
});

// Serve React static files
app.use(express.static(join(__dirname, 'dist')));

// React routing - tüm diğer route'ları React'a yönlendir
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📧 Email API: http://localhost:${PORT}/api/send-email`);
  console.log(`🌐 Frontend: http://localhost:${PORT}`);
});
```

**package.json'a script ekleyin:**
```json
{
  "scripts": {
    "start": "node server.js",
    "build:prod:full": "npm run build && npm start"
  }
}
```

**Bu durumda `.env` ayarı:**
```env
# Aynı server'da olduğu için relative path
VITE_EMAIL_BACKEND_URL=
# veya
VITE_EMAIL_BACKEND_URL=https://bilgimezun.com.tr
```

## 🔧 Hosting Platformuna Özel Ayarlar

### cPanel / DirectAdmin

1. **Node.js App Setup:**
   - Node.js uygulaması oluştur
   - Application Root: `/home/username/bilgi`
   - Application URL: `bilgimezun.com.tr`
   - Application Startup File: `server.js` (yukarıdaki birleştirilmiş versiyon)

2. **Environment Variables:**
   - cPanel → Node.js → Environment Variables
   - Tüm `VITE_*` ve `EMAIL_*` değişkenlerini ekle

3. **Port Ayarı:**
   - cPanel genelde otomatik port atar
   - `process.env.PORT` kullan

### VPS / Cloud Server

1. **PM2 ile Deployment:**
```bash
# Sunucuda
git clone your-repo
cd bilgi
npm install
npm run build

# PM2 yapılandırması
pm2 start ecosystem.config.js
```

2. **ecosystem.config.js oluşturun:**
```javascript
module.exports = {
  apps: [
    {
      name: 'bilgi-frontend',
      script: 'npx',
      args: 'serve -s dist -l 3000',
      env: {
        NODE_ENV: 'production'
      }
    },
    {
      name: 'bilgi-email-server',
      script: 'email-server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: 'production',
        EMAIL_SERVER_PORT: 3001
      }
    }
  ]
};
```

## 🧪 Test Etme

### 1. Email Server'ın Çalıştığını Kontrol

```bash
# Terminal'de
curl http://localhost:3001/health

# Beklenen response:
# {"status":"ok","message":"Email server is running","timestamp":"..."}
```

### 2. SMTP Bağlantısını Test

```bash
curl http://localhost:3001/api/test-connection

# Beklenen response (başarılı):
# {"success":true,"message":"SMTP connection successful"}
```

### 3. Frontend'den Test

Browser'da:
1. Admin paneline gir
2. Etkinlik yönetimi → Email gönder
3. Browser console'u aç, network sekmesini kontrol et
4. `send-email` request'inin doğru URL'e gittiğini kontrol et

## 🐛 Sorun Giderme

### Hata: "Email backend sunucusuna bağlanılamadı"

**Neden:** Frontend, email-server.js'i bulamıyor.

**Çözüm:**
1. `.env` dosyasında `VITE_EMAIL_BACKEND_URL` set edilmiş mi?
2. Email server çalışıyor mu? (`pm2 status` ile kontrol et)
3. URL doğru mu? (HTTP/HTTPS, port, domain)

**Test:**
```bash
# Email server'a erişilebiliyor mu?
curl https://your-email-backend-url/health
```

### Hata: "SMTP credentials not configured"

**Neden:** Environment variables yüklenmemiş.

**Çözüm:**
1. `.env` dosyasında tüm SMTP ayarları var mı?
2. Email server yeniden başlatıldı mı? (env değişiklikleri için restart gerekli)
3. Hosting platformunda env variables set edilmiş mi?

### Hata: "CORS error"

**Neden:** Email server, frontend'in domain'inden gelen isteklere izin vermiyor.

**Çözüm - email-server.js'de:**
```javascript
// Önceki
app.use(cors());

// Sonrası (production için)
app.use(cors({
  origin: ['https://bilgimezun.com.tr', 'https://www.bilgimezun.com.tr'],
  credentials: true
}));
```

## 📝 Checklist

- [ ] `npm run build` ile React app build edildi
- [ ] `.env` dosyası oluşturuldu ve tüm değişkenler set edildi
- [ ] `VITE_EMAIL_BACKEND_URL` doğru URL'e set edildi
- [ ] Email server (`email-server.js`) başlatıldı
- [ ] React app serve ediliyor (static server veya integrated)
- [ ] Nginx/Apache reverse proxy yapılandırıldı (eğer kullanılıyorsa)
- [ ] PM2 ile servisler auto-restart için kaydedildi
- [ ] SMTP credentials test edildi (`/api/test-connection`)
- [ ] Production'da test email gönderildi

## 🚨 Güvenlik Notları

1. **`.env` dosyasını asla Git'e commit etmeyin!**
2. **SMTP şifresini güvenli tutun** (Gmail App Password kullanın)
3. **HTTPS kullanın** (Let's Encrypt ile ücretsiz SSL)
4. **CORS ayarlarını** production'da kısıtlayın
5. **Rate limiting** ekleyin (email spam'i önlemek için)

## 📞 Destek

Sorun yaşarsanız:
1. `email-server.js` console loglarını kontrol edin
2. Browser console'da network errors'a bakın
3. `/health` ve `/api/test-connection` endpoint'lerini test edin

