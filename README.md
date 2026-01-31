# 🎓 Bilgi Alumni System

A comprehensive alumni management system built with React, TypeScript, and Supabase for managing university alumni, events, news, forums, and job postings.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account

### Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd bilgi
```

2. **Install dependencies:**
```bash
npm install
```

3. **Setup environment variables:**
```bash
cp env.example .env
```

Edit `.env` and add your Supabase credentials:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. **Start development server:**
```bash
npm run dev
```

Visit `http://localhost:5173`

## 📦 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run build:prod` - Build with type checking and linting
- `npm run build:prod:force` - Quick production build
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors
- `npm run type-check` - Run TypeScript type checking
- `npm run start:email` - Start email server
- `npm run clean` - Clean build artifacts

## 🏗️ Tech Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **React Router v6** - Routing
- **Tailwind CSS** - Styling
- **Material-UI** - Component library
- **Zustand** - State management
- **React Hook Form** - Form handling
- **Zod** - Schema validation

### Backend & Database
- **Supabase** - Backend as a Service
  - PostgreSQL database
  - Authentication
  - Real-time subscriptions
  - Storage for file uploads
  - Row Level Security (RLS)

### Additional Tools
- **Nodemailer** - Email sending
- **XLSX** - Excel export functionality
- **React Markdown** - Markdown rendering
- **Lucide React** - Icons

## 📂 Project Structure

```
bilgi/
├── src/
│   ├── api/              # API services
│   ├── components/       # React components
│   │   ├── admin/       # Admin components
│   │   ├── auth/        # Authentication components
│   │   ├── common/      # Shared components
│   │   ├── layout/      # Layout components
│   │   └── onboarding/  # Onboarding flow
│   ├── hooks/           # Custom React hooks
│   ├── lib/             # Utility libraries
│   ├── pages/           # Page components
│   │   ├── admin/       # Admin pages
│   │   ├── alumni/      # Alumni directory
│   │   ├── auth/        # Auth pages
│   │   ├── dashboard/   # Dashboard pages
│   │   ├── forum/       # Forum pages
│   │   ├── jobs/        # Job postings
│   │   ├── kurumsal/    # Corporate pages
│   │   ├── news/        # News pages
│   │   └── status/      # Status pages
│   ├── services/        # Business logic services
│   ├── store/           # State management
│   ├── types/           # TypeScript types
│   └── utils/           # Utility functions
├── public/              # Static assets
├── supabase/           # Database migrations & functions
├── dist/               # Production build output
└── email-server.js     # Email service backend

```

## 🔐 Authentication & Authorization

### User Roles
- **Alumni** - Regular members with full access
- **Student** - Limited access to certain features
- **Moderator** - Can manage content (news, events)
- **Admin** - Full system access

### Features
- Email/password authentication
- Email verification required
- Password reset functionality
- Profile approval workflow
- Dues payment status tracking
- Session management

## ✨ Key Features

### For Alumni
- 📋 Profile management with photo upload
- 👥 Alumni directory (dues-protected)
- 📰 News and announcements
- 📅 Events calendar
- 💼 Job postings board
- 💬 Discussion forum
- 🔔 Real-time notifications
- 📊 Personal dashboard

### For Moderators
- ✅ Review and approve/reject new members
- 📝 Create and manage news articles
- 📅 Manage events
- 💼 Manage job postings
- 📊 Moderation dashboard with statistics
- 📧 Send bulk emails to members

### For Admins
- 👨‍💼 Full user management
- 🔐 Role assignment
- ⚙️ System configuration
- 📊 Advanced analytics
- 🗃️ Database management
- 💳 Dues management

## 🛠️ Configuration

### Environment Variables

See `env.example` for all available variables:

**Required:**
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Supabase anonymous key

**Optional (Email Service):**
- `EMAIL_SERVER_PORT` - Email server port (default: 3001)
- `VITE_SMTP_HOST` - SMTP server host
- `VITE_SMTP_PORT` - SMTP port (587/465)
- `VITE_SMTP_USER` - SMTP username
- `VITE_SMTP_PASS` - SMTP password
- `VITE_SMTP_FROM` - From email address

### Database Setup

1. Create a Supabase project
2. Run SQL migrations from `supabase/` directory
3. Enable Row Level Security (RLS)
4. Configure storage buckets for file uploads

Detailed instructions: See `RLS-SETUP-INSTRUCTIONS.md`

## 🚀 Production Deployment

For complete deployment instructions, see:
- **[PRODUCTION-DEPLOYMENT.md](./PRODUCTION-DEPLOYMENT.md)** - Comprehensive deployment guide
- **[README-DEPLOYMENT.md](./README-DEPLOYMENT.md)** - Quick deployment reference

### Quick Production Build

```bash
npm run build:prod
```

The `dist/` folder will contain optimized production files.

### Deployment Platforms

Configured for:
- ✅ Vercel (see `vercel.json`)
- ✅ Netlify (see `netlify.toml`)
- ✅ Docker (see `Dockerfile`, `docker-compose.yml`)
- ✅ Traditional hosting (cPanel, etc.)

### Production Optimizations

✅ Automatic console.log removal  
✅ Code splitting with lazy loading  
✅ Aggressive minification  
✅ Asset optimization  
✅ Browser caching configured  
✅ Gzip compression  
✅ Security headers  

## 📧 Email Service

The system includes an optional email backend for sending notifications:

```bash
npm run start:email
```

This starts a Node.js server on port 3001 that handles:
- New member notifications
- Bulk email campaigns
- System notifications
- Password reset emails

## 🧪 Development

### Code Quality

```bash
# Type checking
npm run type-check

# Linting
npm run lint
npm run lint:fix

# Full check before commit
npm run build:prod
```

### Project Guidelines

- Use TypeScript for type safety
- Follow ESLint rules
- Write meaningful commit messages
- Test before pushing
- Keep dependencies updated

## 🔒 Security

- All API calls use Supabase RLS policies
- Sensitive data encrypted
- HTTPS enforced in production
- CORS configured properly
- SQL injection prevention via Supabase
- XSS protection via React
- CSRF protection

## 📊 Performance

Current metrics:
- Initial bundle: ~500KB (gzipped)
- Code splitting active
- Lazy loading for all routes
- Assets cached with hashed filenames
- Images optimized
- PDF files handled efficiently

## 🐛 Troubleshooting

### Common Issues

**Build fails:**
```bash
npm run clean
npm install
npm run build
```

**Type errors:**
```bash
npm run type-check
```

**Environment variables not working:**
- Ensure they start with `VITE_`
- Restart dev server after changes

**Database connection issues:**
- Check Supabase credentials
- Verify project is not paused
- Check RLS policies

## 📝 License

Private project - All rights reserved

## 🤝 Contributing

This is a private project. For authorized contributors:
1. Create a feature branch
2. Make your changes
3. Run tests and linting
4. Submit a pull request

## 📞 Support

For issues or questions:
- Check documentation files
- Review error logs
- Contact system administrator

## 🗺️ Roadmap

- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] Integration with payment gateways
- [ ] Multi-language support
- [ ] Enhanced search functionality
- [ ] Real-time chat feature

---

**Built with ❤️ for Bilgi University Alumni**

Last Updated: November 2025 | Version: 1.0.0


