# Supabase Configuration

Bu klasör, Bilgi Alumni System projesinin Supabase veritabanı konfigürasyonunu içerir.

## Klasör Yapısı

```
supabase/
├── migrations/           # Veritabanı migration dosyaları
├── functions/           # PostgreSQL fonksiyonları
├── config.toml         # Supabase CLI konfigürasyonu
├── tables.json         # Tablo şemaları tanımları
├── policies.json       # Row Level Security (RLS) politikaları
├── indexes.json        # Veritabanı indeksleri
├── triggers.json       # Trigger tanımları
├── seed.sql           # Test verileri
└── README.md          # Bu dosya
```

## Migration Dosyaları

1. **20240320000000_create_alumni_profiles.sql** - İlk alumni profil tabloları
2. **20250106000000_onboarding_simplification.sql** - Onboarding sistemi güncellemeleri
3. **20250106000001_create_notifications_table.sql** - Bildirim sistemi
4. **20250109000000_create_communication_preferences.sql** - İletişim tercihleri

## Önemli Tablolar

### Alumni
Mezun bilgilerini içerir. Ana profil tablosu.

### Communication_Preferences
Alumni directory görünürlük ayarları ve iletişim tercihleri:
- `alumni_directory_visible`: Mezun dizininde görünür olup olmadığı
- `directory_opt_out_at`: Kütüphaneden son çıkış zamanı; çıkış yapan kullanıcı 7 gün boyunca tekrar görünür olamaz (kötüye kullanım önleme)
- `contact_info_visible`: İletişim bilgilerinin görünür olup olmadığı
- `email_notifications`: E-posta bildirimlerini almak isteyip istemediği

### Events, News, Job_Postings
Platform içeriği tabloları.

## RLS (Row Level Security) Politikaları

Tüm tablolarda RLS etkin. Kullanıcılar:
- Kendi verilerini görüntüleyebilir/düzenleyebilir
- Diğer kullanıcıların public verilerini görüntüleyebilir
- Admin/moderatör rolleri özel yetkilere sahip

## Kurulum

1. Supabase CLI'ı yükleyin
2. Projeye bağlanın: `supabase link --project-ref YOUR_PROJECT_ID`
3. Migration'ları uygulayın: `supabase db push`
4. Test verileri yükleyin: `supabase db seed`

## Environment Variables

Frontend projede `.env` dosyasında şunlar gerekli:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Özellikler

- **Alumni Directory**: "Yayınlanmayı kabul et ki yayınlananları göresin" mantığı
- **Mutual Visibility**: Kullanıcılar görünür olmayı kabul ederse diğer görünür kullanıcıları görebilir
- **Profile Completion**: Profil tamamlama yüzdesi takibi
- **Onboarding System**: Adım adım kayıt süreci
- **Admin Approval**: Admin onayı gerektiren sistem

## Güvenlik

- RLS politikaları ile güvenli veri erişimi
- JWT tabanlı authentication
- User role bazlı yetkilendirme
- Encrypted sensitive data (TC No vs.)

## Bakım

Migration dosyaları chronological sırada tutulmalı. Yeni değişiklikler için:

1. Yeni migration dosyası oluştur: `supabase migration new description`
2. SQL kodunu yaz
3. Test et: `supabase db reset`
4. Remote'a push et: `supabase db push` 