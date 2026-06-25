# Etkinlikler sayfası tasarım değişikliklerini geri alır.

git checkout HEAD -- `
  src/pages/Events.tsx `
  src/components/events/EventCard.jsx `
  src/components/events/EventsHeroBanner.tsx `
  src/services/heroService.ts `
  src/pages/dashboard/ModerationDashboard.tsx `
  supabase/add_hero_show_on_events_page.sql

Remove-Item -Force scripts/revert-events-design.ps1 -ErrorAction SilentlyContinue

Write-Host "Geri alındı." -ForegroundColor Green
