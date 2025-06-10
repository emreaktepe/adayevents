# CLAUDE.md

This file provides comprehensive guidance to Claude Code (claude.ai/code) when working with the Bilgi Alumni Management System codebase.

## Project Overview

**Bilgi Alumni Management System** is a full-stack university alumni platform featuring member registration, profile management, event coordination, job board, and administrative oversight. Built for scalability and user experience with modern web technologies.

## Development Commands

### Frontend (React + TypeScript + Vite)
```bash
# Development server
npm run dev            # Starts Vite dev server on port 5173

# Build and linting
npm run build          # TypeScript compilation + Vite build  
npm run lint           # ESLint code analysis
npm run preview        # Preview production build
```

### Backend (Node.js + Express)
```bash
cd backend
npm run dev            # Start with nodemon (auto-reload)
npm start              # Production start with node
```

### Production Setup
```bash
# Run in Supabase SQL Editor for initial setup
# Execute: setup-production.sql
# This sets up notifications, admin_notes tables and RLS policies
```

## Architecture Overview

### Authentication System
**Primary**: Supabase Auth with comprehensive user management
- Configured in `src/lib/supabase.ts` 
- State managed via `src/hooks/useAuth.jsx` (React Context) and `src/store/authStore.ts` (Zustand)
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Auto-refresh tokens, persistent sessions, URL detection enabled

### Database Architecture
**Supabase PostgreSQL** with 13-table comprehensive schema:

#### Core Tables
- `users` - Authentication, roles (admin/moderator/alumni/student), verification
- `alumni` - Complete profile data, onboarding status, membership management
- `alumni_education` - Educational background tracking
- `alumni_jobs` - Career history management

#### Content Management
- `events` - Event management with registration, categories, capacity
- `news` - Announcements, articles with categories and tagging
- `job_postings` - Job board with applications, salary ranges, filters
- `notifications` - User notification system

#### Application Workflow
- `onboarding_steps` - Multi-step registration process tracking
- `application_documents` - Document verification system
- `event_registrations` - Event attendance management
- `job_applications` - Job application tracking

### Frontend Architecture

#### Tech Stack
- **Framework**: React 18 with TypeScript
- **UI Library**: Material-UI v7 + Tailwind CSS v3
- **Build Tool**: Vite with sourcemaps enabled
- **State Management**: Zustand for global state, React Context for auth
- **Routing**: React Router v6 with protected routes
- **Path Aliases**: `@/` → `src/` directory

#### Component Structure
```
src/
├── components/          # Reusable UI components
│   ├── admin/          # Admin-specific components  
│   ├── alumni/         # Alumni directory & profiles
│   ├── auth/           # Authentication & protected routes
│   ├── events/         # Event management components
│   ├── home/           # Landing page sections
│   ├── jobs/           # Job board components
│   ├── layout/         # Navigation, header, footer
│   ├── onboarding/     # Multi-step registration forms
│   └── ui/             # Base UI components (Button, Card, etc.)
├── pages/              # Route components organized by feature
├── hooks/              # Custom React hooks
├── store/              # Zustand state stores
├── lib/                # Utility libraries & Supabase client
├── services/           # API services & external integrations
└── types/              # TypeScript type definitions
```

#### Styling System
**Tailwind CSS** with custom color palette:
- **Primary**: `#E30613` (University Red) - 10 shades
- **Secondary**: `#003A70` (Deep Blue) - 10 shades  
- **Accent**: `#D4AF37` (Gold) - 10 shades
- **Semantic**: Success, Warning, Error with full shade ranges
- **Typography**: Inter font family, extended border radius

### Backend Architecture

#### Express.js API Server
- **Port**: 3001 (configurable via PORT env var)
- **Middleware**: CORS, JSON parsing, Morgan logging
- **Routes**: Onboarding, achievements, addresses, admin notes
- **Health Check**: `/api/health` endpoint
- **Error Handling**: Centralized error middleware

#### Key Routes
- `/api/onboarding` - Multi-step registration management
- `/api/achievements` - Alumni achievement tracking
- `/api/addresses` - Address management system
- `/api/admin-notes` - Administrative note system

## Key Features Implementation

### User Roles & Permissions
```typescript
type UserRole = 'admin' | 'moderator' | 'alumni' | 'student';
```

#### Role-Based Access Control
- **Admin**: Full system access, user management, content moderation
- **Moderator**: Content approval, limited user management
- **Alumni**: Full member features, profile management, networking
- **Student**: Limited access, graduation pathway to alumni status

### Onboarding System
Multi-step registration with progress tracking:

1. **Basic Information** - Name, contact, university details
2. **Education History** - Academic background, degrees
3. **Career Information** - Current job, work history
4. **Document Upload** - Verification documents
5. **Admin Review** - Approval/rejection workflow

#### Onboarding Status Flow
```
not_started → in_progress → completed → pending_approval → active/rejected
```

### Profile Management
Comprehensive alumni profiles with completion tracking:
- **Personal Info**: Demographics, contact details
- **Education**: Multiple degrees, universities, achievements
- **Career**: Job history, current position, skills
- **Social**: LinkedIn, website, bio, interests
- **Membership**: Status, type (regular/honorary/lifetime), dates

### Content Management
- **Events**: Registration system, capacity management, categories
- **News**: Article publishing, categorization, view tracking  
- **Jobs**: Application system, salary ranges, filtering
- **Notifications**: Real-time user notifications, read status, admin-created alerts
- **Admin Notes**: Administrative notes for user management, approval/rejection tracking

## Environment Configuration

### Frontend Environment Variables
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Backend Environment Variables
```env
PORT=3001
SUPABASE_URL=your_supabase_project_url  
SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Database Schema Key Points

### User Management
- UUID primary keys throughout
- Row Level Security (RLS) policies implemented
- Foreign key relationships with cascade/set null options
- JSONB fields for flexible data (address, current_job)

### Data Relationships
- `users` ↔ `alumni` (one-to-one via user_id)
- `alumni` ↔ `alumni_education` (one-to-many)
- `alumni` ↔ `alumni_jobs` (one-to-many)
- `users` ↔ `events` (many-to-many via event_registrations)
- `users` ↔ `notifications` (one-to-many)
- `users` ↔ `admin_notes` (one-to-many for both user and admin)

### Status Management
- **Membership Status**: active, inactive, pending
- **Onboarding Status**: not_started, in_progress, completed, pending_approval
- **Verification Status**: pending, verified, rejected, requires_update
- **Notification Types**: info, success, warning, error, system, approval, rejection
- **Admin Note Types**: approval, rejection, general, warning

## Common Development Patterns

### Adding New Features
1. **Database**: Update `supabase/tables.json` if schema changes needed
2. **Types**: Add TypeScript definitions in `src/types/`
3. **Components**: Follow existing patterns in `src/components/`
4. **API**: Add backend routes in `backend/src/routes/`
5. **UI**: Use existing components from `src/components/ui/`
6. **Routing**: Update `src/App.tsx` with protected routes as needed

### Authentication Patterns
```tsx
// Protected route usage
<ProtectedRoute adminOnly>
  <AdminComponent />
</ProtectedRoute>

<ProtectedRoute moderatorAccess>
  <ModeratorComponent />
</ProtectedRoute>

<ProtectedRoute requiresActiveUser={false}>
  <OnboardingComponent />
</ProtectedRoute>
```

### State Management Patterns
```tsx
// Zustand store usage
const { user, profile, loading } = useAuthStore();

// React Context usage  
const { isAuthenticated, login, logout } = useAuth();
```

### API Integration Patterns
```tsx
// Supabase client usage
import { supabase } from '@/lib/supabase';

const { data, error } = await supabase
  .from('alumni')
  .select('*')
  .eq('user_id', userId);
```

## Security Considerations

### Row Level Security (RLS)
- All tables protected with RLS policies
- User can only access their own data
- Admin/moderator elevated permissions
- Public read access for events/news where appropriate

### Data Validation
- TypeScript types for compile-time checking
- Zod schemas for runtime validation
- Express validator middleware on backend
- Form validation with react-hook-form

### File Upload Security
- Document verification system for sensitive uploads
- File type and size restrictions
- Secure file path storage in application_documents table

## Performance Optimizations

### Frontend
- Vite for fast development and optimized builds
- React lazy loading for route components
- Zustand for efficient state management
- Tailwind CSS purging for minimal bundle size

### Database
- Proper indexing on frequently queried columns
- JSONB for flexible data without over-normalization
- Efficient foreign key relationships
- Query optimization with selective loading

## Testing Strategy

### Frontend Testing
```bash
# Add when implementing tests
npm run test          # Jest test runner
npm run test:coverage # Coverage reports
```

### Backend Testing
```bash
cd backend
npm run test          # Jest with Supertest
```

## Deployment Notes

### Build Process
```bash
# Frontend production build
npm run build

# Backend production start
cd backend && npm start
```

### Environment Setup
- Frontend builds to `dist/` directory
- Backend serves from `src/index.js`
- Supabase handles database hosting and auth
- Static file uploads stored in backend/uploads/

## Troubleshooting

### Common Issues
1. **Auth Errors**: Check Supabase environment variables
2. **Build Failures**: Verify TypeScript types and imports
3. **Database Errors**: Check RLS policies and permissions
4. **Routing Issues**: Verify protected route configuration

### Debug Information
- Frontend dev server: http://localhost:5173
- Backend health check: http://localhost:3001/api/health
- Supabase dashboard for database management
- Browser dev tools for React/network debugging

## Development Workflow

### Code Standards
- TypeScript strict mode enabled
- ESLint configuration in `eslint.config.js`
- Prettier formatting (configure in editor)
- Component naming: PascalCase for React components
- File naming: camelCase for utilities, PascalCase for components

### Git Workflow
- Feature branches from main
- Descriptive commit messages
- Code review before merging
- Production deployments from main branch

### Directory Organization
- Group by feature, not by file type
- Co-locate related components, hooks, and styles
- Use index files for clean imports
- Separate API routes by domain area

---

This guide provides comprehensive context for working with the Bilgi Alumni Management System. Follow these patterns and conventions to maintain code quality and system consistency.