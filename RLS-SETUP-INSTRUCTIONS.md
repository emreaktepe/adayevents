# RLS Setup Instructions

## Mevcut Hatalar:
- "Profile found null" - Alumni profili bulunamıyor
- "Could not embed because more than one relationship was found" - Supabase ilişki sorunları
- "Could not find the 'is_remote' column" - Veritabanında olmayan kolon

## Çözümler:

### 1. RLS Policies Kurulumu
Supabase Dashboard → SQL Editor → `fix-job-applications-rls-final.sql` dosyasını çalıştır

### 2. Kod Düzeltmeleri ✅
- JobManagement.tsx → İlişki sorunları düzeltildi
- JobCreateForm.tsx → is_remote kolonu kaldırıldı
- Jobs.tsx → Zaten düzgün çalışıyordu

### 3. Test Adımları:
1. RLS script'i çalıştır
2. Alumni panelinde yeni iş ilanı oluşturmayı dene
3. Admin panelinde ilanları onaylamayı dene
4. Public sayfada iş ilanlarını görmeyi dene
5. İş başvurusu yapmayı dene

### 4. Beklenen Sonuç:
- ✅ Alumni iş ilanı oluşturabilir
- ✅ Admin ilanları onaylayabilir/reddedebilir
- ✅ Public kullanıcılar aktif ilanları görebilir
- ✅ Kullanıcılar başvuru yapabilir
- ✅ İlan sahipleri başvuruları yönetebilir 