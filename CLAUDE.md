# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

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

## Architecture Overview

### Dual Authentication System
The project uses **two separate authentication systems**:

1. **Supabase Auth** (Primary): Used by frontend React components
   - Configured in `src/lib/supabase.ts`
   - State managed via `src/hooks/useAuth.js` (React Context) and `src/store/authStore.ts` (Zustand)
   - Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

2. **Express Backend Auth** (Legacy): JWT-based with in-memory storage
   - Located in `backend/src/routes/auth.js`
   - Currently using mock user array (not connected to database)
   - Environment variables: `JWT_SECRET`

### Database Architecture
- **Primary**: Supabase PostgreSQL with comprehensive schema defined in `supabase/tables.json`
- **Legacy**: Express backend configured for MongoDB (`backend/src/config/database.js`) but not actively used
- **Key tables**: `users`, `alumni`, `alumni_education`, `alumni_jobs`

### Frontend Structure
- **UI Framework**: Material-UI + Tailwind CSS with custom theme
- **State Management**: Zustand for auth state, React Context for auth provider
- **Routing**: React Router with protected routes (`src/components/auth/ProtectedRoute.tsx`)
- **Path Aliases**: `@/` points to `src/` directory

### Key Components Organization
```
src/
├── components/          # Reusable UI components
│   ├── admin/          # Admin-specific components  
│   ├── alumni/         # Alumni directory components
│   ├── auth/           # Authentication components
│   ├── events/         # Event management components
│   ├── jobs/           # Job board components
│   └── ui/             # Base UI components (Button, Card, etc.)
├── pages/              # Route components
├── hooks/              # Custom React hooks
├── store/              # Zustand state stores
├── lib/                # Utility libraries (Supabase client, utils)
└── types/              # TypeScript type definitions
```

### Theme System
Tailwind configured with custom color palette in `tailwind.config.js`:
- Primary: `#E30613` (Red)
- Secondary: `#003A70` (Blue) 
- Accent: `#D4AF37` (Gold)
- Extended color scales for success, warning, error states

## Development Notes

### Environment Setup
Frontend requires these environment variables:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Backend requires:
```
JWT_SECRET=your_jwt_secret
SUPABASE_URL=your_supabase_url  
SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Authentication Flow
1. User registration/login happens via Supabase Auth
2. User profile data stored in `alumni` table linked to Supabase user
3. Frontend uses `useAuth` hook for auth state and `useAuthStore` for profile data
4. Protected routes check authentication status before rendering

### Database Schema Key Points
- `users` table: Basic auth info, roles (admin/moderator/alumni/student)
- `alumni` table: Comprehensive profile data including education, job history
- Address and current job data stored as JSONB for flexibility
- Membership management with status and type tracking

## Common Development Patterns

When adding new features:
1. Check if Supabase tables need updates in `supabase/tables.json`
2. Add TypeScript types in `src/types/`
3. Create components following existing patterns in `src/components/`
4. Use existing UI components from `src/components/ui/`
5. Follow established routing patterns in `src/App.tsx`
6. Add authentication checks using `ProtectedRoute` wrapper when needed