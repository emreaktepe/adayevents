# Bilgili Markalar — Ürün ve Teknik Plan

> Pop-up market etkinliği kapsamında mezun markalarını dernek portaline dahil etme modülü.

## Onaylanmış kararlar

| Konu | Karar |
|------|--------|
| Başvuru ücreti | **2.500 TL** (admin panelden değiştirilebilir) |
| Onay süreci | **Paralel** — başvuru için dekont zorunlu; dekont ve içerik incelemesi aynı anda |
| Sicil no görünürlüğü | **Sadece admin** |
| Marka limiti | **Çoklu marka** — kullanıcı birden fazla marka ekleyebilir |
| Pop-up katılımı | **Portal başvurusu zorunlu** — pop-up için formda işaretlenmeli |
| Moderasyon | **Sadece admin** onaylar |
| Detay sayfası | **Ayrı URL** (`/bilgili-markalar/:slug`) — modal yok |

## Kullanıcı akışları

### Marka sahibi (aktif mezun üye)
1. Giriş yap (üye olmadan başvuru yok)
2. `/bilgili-markalar/basvur` — çok adımlı form
3. Marka bilgileri + görseller + sosyal medya
4. Ticaret odası + sicil no (sicil no public'te görünmez)
5. Pop-up katılım checkbox (pop-up için zorunlu)
6. 2.500 TL bağış + dekont yükleme
7. Durum: `pending_review` — admin paralel inceleme
8. Onay → `approved` → detay sayfası yayında
9. Üyelere özel indirim/kampanya tanımlayabilir (admin veya marka sahibi düzenleme — Faz 2)

### Ziyaretçi (giriş yok)
- `/bilgili-markalar` — onaylı marka listesi, filtreler, random sıralama
- `/bilgili-markalar/:slug` — marka detayı (indirim/kampanya gizli, CTA ile giriş)

### Aktif üye (giriş)
- Detay sayfasında indirim kodu ve kampanya bilgisi görünür

### Admin
- Admin panel → Bilgili Markalar sekmesi
- Dekont + içerik paralel inceleme, onay/red
- Başvuru ücreti ayarı
- Sicil no ve ticari bilgiler admin görünümünde

## Veritabanı

### `bilgili_brands`
Ana marka kaydı — bkz. `supabase/add_bilgili_brands.sql`

### `bilgili_brand_settings`
Singleton ayar satırı: `listing_fee` (varsayılan 2500), `receipt_note`, `applications_open`

### Storage (`graduation-documents`)
- `brand-logos/{user_id}/`
- `brand-covers/{user_id}/`
- `brand-receipts/{brand_id}/`

## Frontend yapısı

```
src/
  pages/brands/
    BilgiliMarkalar.tsx      # Public liste
    BrandDetail.tsx          # Public detay (üye avantajları koşullu)
    BrandApplication.tsx     # Protected başvuru
  components/brands/
    BrandCard.tsx
    BrandsHeroBanner.tsx
    BrandPaymentSection.tsx
    MemberOfferBlock.tsx
  components/admin/
    BrandManagement.tsx
  services/
    brandService.ts
  types/
    bilgiliBrand.ts
  utils/
    brandShuffle.ts
```

## Rotalar

| Path | Erişim |
|------|--------|
| `/bilgili-markalar` | Public |
| `/bilgili-markalar/:slug` | Public |
| `/bilgili-markalar/basvur` | Protected + aktif üye |

## Tasarım

- Etkinlikler sayfası (`Events.tsx`) layout referansı
- Renk: `#E30613`, `bg-gray-50`
- Sol sidebar filtreler, sağ grid kartlar
- Günlük seed ile random sıralama (`brandShuffle.ts`)
- Manuel `is_featured` + random rotasyon

## Filtreler

- Sektör / kategori
- Pop-up katılımcıları
- Mezuniyet yılı, fakülte
- Üyelere özel avantajı olanlar (sadece login)
- Metin arama

## Uygulama fazları

### Faz 1 (bu sprint) ✅ başlandı
- [x] Plan dokümanı
- [x] SQL migration
- [x] Public liste + detay sayfası
- [x] Başvuru formu + dekont
- [x] Admin yönetim sekmesi
- [x] Header + rotalar

### Faz 2
- [ ] E-posta bildirimleri
- [ ] Marka sahibi dashboard'da markalarım
- [ ] Hero slides (brands page)
- [ ] Pop-up etkinlik cross-link
- [ ] Excel export

### Faz 3
- [ ] Analytics, paylaşım kartı
- [ ] Marka sahibi kampanya düzenleme (onaylı markalar)

## Pop-up market kampanyası

Migration: `supabase/add_popup_market_campaign.sql`

### Admin kontrolleri (Admin → Bilgili Markalar)
- **Kampanya aktif** — master switch
- **CTA bandı görünür** — Bilgili Markalar sayfasındaki pop-up banner
- **Pop-up marka başvuruları açık** — `/bilgili-markalar/pop-up-basvur`
- **Genel marka başvuruları açık** — `/bilgili-markalar/basvur`
- **Marka / Ziyaretçi etkinliği aktif** — Events listesinde görünürlük
- **Otomatik etkinlik oluştur** — Marka sahipleri (`members_only`) + Ziyaretçi (`public`) kayıtları

### İki etkinlik türü
| Etkinlik | Rol | Erişim | Akış |
|----------|-----|--------|------|
| Marka Başvurusu | `brand_application` | Üyeler | → `/bilgili-markalar/pop-up-basvur` |
| Pop-up Market | `public_visitor` | Herkes | Klasik etkinlik kaydı |

### Pop-up başvuru akışları
- **Mevcut onaylı marka:** Marka seç → admin pop-up onayı (dekont yok)
- **Yeni marka:** `/bilgili-markalar/basvur?popup=1` → 2.500 TL + dekont
- **Çoklu marka:** Pop-up başvurusunda hangi markayla katılınacağı seçilir

### Rotalar (güncel)
| Path | Erişim |
|------|--------|
| `/bilgili-markalar/pop-up-basvur` | Protected + aktif üye |
| `/bilgili-markalar/basvur?popup=1` | Pop-up modunda yeni marka |

## Pop-up market entegrasyonu (legacy not)

- Başvuru formunda `popup_market_participant` checkbox
- Pop-up katılımı için portal başvurusu şart
- Onaylı pop-up markaları listede filtre ile vurgulanır (`popup_application_status = approved`)
