# 🚀 Production Deployment Guide - Bilgi Alumni System

## 📋 Pre-Deployment Checklist

### 1. Environment Variables Setup
Create a `.env` file from `env.example`:
```bash
cp env.example .env
```

**Required Variables:**
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key

**Optional (Email Service):**
- `EMAIL_SERVER_PORT` - Email server port (default: 3001)
- `VITE_SMTP_HOST` - SMTP host (e.g., smtp.gmail.com)
- `VITE_SMTP_PORT` - SMTP port (587 or 465)
- `VITE_SMTP_USER` - Your email address
- `VITE_SMTP_PASS` - Email app password
- `VITE_SMTP_FROM` - From email address

### 2. Database Setup
Run the following in Supabase SQL Editor:
```sql
-- Execute all necessary migrations
-- Files are in supabase/ directory
```

## 🏗️ Building for Production

### Option 1: Full Production Build (Recommended)
```bash
npm run build:prod
```
This runs type checking, linting, and builds the project.

### Option 2: Quick Build
```bash
npm run build:prod:force
```
Skips validation steps (use only if you're sure everything is correct).

### Build Output
The production-ready files will be in the `dist/` folder:
- Optimized and minified JavaScript
- CSS with vendor prefixes
- Compressed assets
- No console.logs (automatically removed)

## 🌐 Deployment Options

### Option A: Vercel (Recommended)

1. **Install Vercel CLI:**
```bash
npm i -g vercel
```

2. **Deploy:**
```bash
vercel
```

3. **Set Environment Variables in Vercel Dashboard:**
- Go to your project settings
- Add all environment variables from `.env`
- Redeploy if needed

4. **Vercel Configuration (vercel.json):**
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "env": {
    "VITE_SUPABASE_URL": "@supabase-url",
    "VITE_SUPABASE_ANON_KEY": "@supabase-anon-key"
  }
}
```

### Option B: Netlify

1. **Install Netlify CLI:**
```bash
npm i -g netlify-cli
```

2. **Deploy:**
```bash
netlify deploy --prod
```

3. **Netlify Configuration (netlify.toml):**
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### Option C: Docker

1. **Create Dockerfile:**
```dockerfile
# Build stage
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

2. **Build and Run:**
```bash
docker build -t bilgi-alumni .
docker run -p 80:80 bilgi-alumni
```

### Option D: Traditional Hosting (cPanel, etc.)

1. **Build the project:**
```bash
npm run build
```

2. **Upload `dist/` contents** to your hosting's public_html or www folder

3. **Configure .htaccess** for SPA routing:
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

## 📧 Email Server Deployment

If using the email backend (`email-server.js`):

### Deploy to Heroku:
```bash
# Create Procfile
echo "web: node email-server.js" > Procfile

# Deploy
heroku create bilgi-alumni-email
heroku config:set VITE_SMTP_HOST=smtp.gmail.com
heroku config:set VITE_SMTP_PORT=587
heroku config:set VITE_SMTP_USER=your-email@gmail.com
heroku config:set VITE_SMTP_PASS=your-app-password
git push heroku main
```

### Deploy to Railway:
1. Connect your GitHub repository
2. Set environment variables in Railway dashboard
3. Railway will auto-detect and deploy

## ⚙️ Production Optimizations Applied

✅ **Build Optimizations:**
- Console.log removal in production
- Terser minification with aggressive compression
- CSS code splitting
- Asset optimization and inline <4KB files
- Manual chunking for better caching
- Organized asset output (images, css, documents)

✅ **Security:**
- No source maps in production
- Environment variables never exposed
- Secure Supabase RLS policies
- CORS configured properly

✅ **Performance:**
- Code splitting by vendor, UI, forms
- Lazy loading of routes
- Optimized bundle sizes
- Asset caching with hashed filenames

## 🔧 Post-Deployment Steps

### 1. Verify Deployment
```bash
# Test production build locally
npm run preview
```

### 2. Test Critical Features
- [ ] User authentication
- [ ] Alumni registration
- [ ] Admin panel access
- [ ] Email notifications
- [ ] File uploads (PDF)
- [ ] Database operations

### 3. Performance Check
Use these tools:
- [Google PageSpeed Insights](https://pagespeed.web.dev/)
- [GTmetrix](https://gtmetrix.com/)
- Chrome DevTools Lighthouse

### 4. Monitor
Set up monitoring:
- Error tracking (Sentry)
- Analytics (Google Analytics)
- Uptime monitoring (UptimeRobot)

## 🐛 Troubleshooting

### Issue: White screen after deployment
**Solution:** Check browser console for errors. Usually missing environment variables.

### Issue: 404 on page refresh
**Solution:** Configure server for SPA routing (see deployment options above).

### Issue: Environment variables not working
**Solution:** 
- Ensure variables start with `VITE_`
- Rebuild after changing env vars
- Check hosting platform env var settings

### Issue: Email not sending
**Solution:**
- Verify SMTP credentials
- Check if email server is running
- Enable "Less secure app access" or use App Password for Gmail

## 📊 Production Checklist

Before going live:
- [ ] All environment variables configured
- [ ] Database migrations applied
- [ ] RLS policies enabled in Supabase
- [ ] Admin user created
- [ ] Email service tested
- [ ] SSL certificate active (HTTPS)
- [ ] Custom domain configured
- [ ] Error monitoring set up
- [ ] Backup strategy in place
- [ ] Performance tested
- [ ] Mobile responsive verified
- [ ] Cross-browser tested
- [ ] Documentation updated

## 🔐 Security Best Practices

1. **Never commit `.env` files** to version control
2. **Rotate API keys** regularly
3. **Use HTTPS** for all production deployments
4. **Enable Supabase RLS** for all tables
5. **Implement rate limiting** for API endpoints
6. **Regular security audits** with `npm audit`
7. **Keep dependencies updated**

## 📈 Performance Targets

- **First Contentful Paint:** < 1.5s
- **Time to Interactive:** < 3.5s
- **Largest Contentful Paint:** < 2.5s
- **Cumulative Layout Shift:** < 0.1
- **Bundle Size:** < 500KB (gzipped)

## 🆘 Support & Maintenance

### Regular Maintenance:
```bash
# Update dependencies
npm update

# Security audit
npm audit fix

# Clean rebuild
npm run clean && npm install && npm run build
```

### Backup Strategy:
- Database: Supabase auto-backups (Point-in-Time Recovery)
- Files: Regular backup of uploaded documents
- Code: Git repository (GitHub/GitLab)

## 📞 Contact

For deployment issues or questions, refer to:
- [Vite Deployment Guide](https://vitejs.dev/guide/static-deploy.html)
- [Supabase Documentation](https://supabase.com/docs)
- Project README.md

---

**Last Updated:** November 2025  
**Version:** 1.0.0


