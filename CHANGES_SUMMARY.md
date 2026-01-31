# Event Registration Fix - Değişiklik Özeti

## Problem
Admin, members-only etkinliklere kayıt yapan kullanıcıları göremiyor.

## Çözüm

### 1. Veritabanı Şeması Güncellemesi
**Dosya: `add_guest_registration_fields.sql`**
- `event_registrations` tablosuna guest registration için alanlar eklendi:
  - `name` (text)
  - `email` (text) 
  - `phone` (text)
  - `organization` (text)
  - `dietary_restrictions` (text)
- Unique constraint'ler güncellendi
- Guest ve üye kayıtları için ayrı unique indexler oluşturuldu

### 2. Registration Logic Güncellemesi

#### `src/pages/Events.tsx`
- Event tipini kontrol eden logic eklendi
- **Members-only etkinlikler**: Sadece giriş yapmış kullanıcılar kaydolabilir
- **Public etkinlikler**: Hem üyeler hem de guest kullanıcılar kaydolabilir
- **Private etkinlikler**: Sadece giriş yapmış kullanıcılar
- Guest kullanıcılar için duplicate registration kontrolü (email bazlı)
- Üye kullanıcılar için duplicate registration kontrolü (user_id bazlı)

#### `src/components/home/EventsSection.tsx`
- Benzer logic eklendi
- Home page'de sadece logged-in user registrations destekleniyor
- Guest registrations için ana Events sayfasına yönlendirme

### 3. Admin Dashboard Güncellemesi

#### `src/pages/dashboard/ModerationDashboard.tsx`
- Guest registration bilgilerinin görüntülenmesi eklendi
- Email, telefon, organizasyon ve diyet kısıtlamaları bilgileri gösteriliyor
- Mevcut alumni registration görüntüleme korundu

## Yeni Kurallar

### Alumni Kullanıcılar
✅ **Members-only etkinliklere** kaydolabilir  
✅ **Public etkinliklere** kaydolabilir  
✅ **Private etkinliklere** kaydolabilir (davetli ise)  
✅ Kayıtları admin tarafından görülebilir

### Giriş Yapmamış Kullanıcılar (Guests)
✅ **Sadece public etkinliklere** kaydolabilir  
❌ **Members-only etkinliklere** kaydolamaz  
❌ **Private etkinliklere** kaydolamaz  
✅ Kayıtları admin tarafından görülebilir

### Admin
✅ Tüm kayıtları (hem üye hem guest) görüntüleyebilir  
✅ Guest kayıtları için ek bilgiler (telefon, organizasyon, vb.) görülebilir  
✅ Excel export ve mail gönderme fonksiyonları korundu

## Güvenlik
- RLS policies korundu
- Guest registrations için email bazlı unique constraint
- Member registrations için user_id bazlı unique constraint
- Event type kontrolü frontend'de yapılıyor

## Test Edilmesi Gerekenler
1. Alumni kullanıcı members-only etkinliğe kayıt
2. Guest kullanıcı public etkinliğe kayıt
3. Guest kullanıcı members-only etkinliğe kayıt denemesi (engellenecek)
4. Admin dashboard'ta her iki tip kaydın görüntülenmesi
5. Duplicate registration kontrolü (hem email hem user_id bazlı)
