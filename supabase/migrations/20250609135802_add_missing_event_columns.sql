-- Events table
CREATE TABLE IF NOT EXISTS events (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content TEXT,
    category VARCHAR(50) NOT NULL CHECK (category IN ('networking', 'career', 'academic', 'social', 'sports')),
    type VARCHAR(20) NOT NULL CHECK (type IN ('public', 'members_only', 'private')),
    status VARCHAR(20) DEFAULT 'published' CHECK (status IN ('draft', 'published', 'cancelled')),
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE,
    location VARCHAR(255) NOT NULL,
    venue VARCHAR(255),
    image_url VARCHAR(500),
    max_attendees INTEGER,
    registration_required BOOLEAN DEFAULT true,
    registration_deadline TIMESTAMP WITH TIME ZONE,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add content column if it doesn't exist
ALTER TABLE events ADD COLUMN IF NOT EXISTS content TEXT;

-- Event registrations table
CREATE TABLE IF NOT EXISTS event_registrations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    status VARCHAR(20) DEFAULT 'registered' CHECK (status IN ('registered', 'waitlist', 'cancelled')),
    name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    organization VARCHAR(255),
    dietary_restrictions TEXT,
    notes TEXT,
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(event_id, user_id)
);

-- Enable RLS
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_registrations ENABLE ROW LEVEL SECURITY;

-- RLS policies for events
CREATE POLICY "Events are viewable by everyone" ON events
    FOR SELECT USING (
        status = 'published' AND 
        (type = 'public' OR (type = 'members_only' AND auth.uid() IS NOT NULL))
    );

CREATE POLICY "Admin can manage events" ON events
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- RLS policies for event registrations
CREATE POLICY "Users can view their own registrations" ON event_registrations
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can register for events" ON event_registrations
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own registrations" ON event_registrations
    FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own registrations" ON event_registrations
    FOR DELETE USING (user_id = auth.uid());

CREATE POLICY "Admin can view all registrations" ON event_registrations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Sample events data - using UPDATE after INSERT for content
INSERT INTO events (title, description, category, type, start_date, end_date, location, max_attendees, registration_deadline) VALUES
(
    'Alumni Networking Gecesi',
    'Mezunlarımızın bir araya geldiği networking etkinliği. Yeni bağlantılar kurun, deneyimlerinizi paylaşın.',
    'networking',
    'members_only',
    '2024-02-15 18:00:00+03',
    '2024-02-15 21:30:00+03',
    'İstanbul Kongre Merkezi, Şişli/İstanbul',
    100,
    '2024-02-13 23:59:59+03'
),
(
    'Kariyer Geliştirme Semineri',
    'Uzmanlardan kariyer ipuçları, CV hazırlama ve mülakat teknikleri üzerine kapsamlı seminer.',
    'career',
    'public',
    '2024-02-20 14:00:00+03',
    '2024-02-20 17:00:00+03',
    'Bilkent Üniversitesi Konferans Salonu',
    150,
    '2024-02-18 23:59:59+03'
),
(
    'Teknoloji Trendleri Panel Tartışması',
    'Yapay zeka, blockchain ve gelecek teknolojileri üzerine uzman paneli.',
    'academic',
    'public',
    '2024-03-05 19:00:00+03',
    '2024-03-05 21:30:00+03',
    'ITÜ Ayazağa Kampüsü, Maslak/İstanbul',
    200,
    '2024-03-03 23:59:59+03'
),
(
    'Sosyal Sorumluluk Projesi: Çevre Temizliği',
    'Alumni olarak çevreye duyarlılığımızı göstereceğimiz sosyal sorumluluk etkinliği.',
    'social',
    'public',
    '2024-03-10 09:00:00+03',
    '2024-03-10 16:00:00+03',
    'Belgrad Ormanı, Sarıyer/İstanbul',
    80,
    '2024-03-08 23:59:59+03'
),
(
    'Alumni Spor Turnuvası: Futbol',
    'Mezunlarımızın katılacağı futbol turnuvası. Takımınızı oluşturun ve mücadele edin!',
    'sports',
    'members_only',
    '2024-03-16 10:00:00+03',
    '2024-03-16 18:00:00+03',
    'Zekeriyaköy Spor Kompleksi, Sarıyer/İstanbul',
    96,
    '2024-03-14 23:59:59+03'
);

-- Update with detailed content after INSERT
UPDATE events SET content = E'Bu özel networking gecesinde:\n\n• Farklı sektörlerden mezunlarla tanışma fırsatı\n• İş dünyasında networking teknikleri sunumu\n• Kokteyl ve ikramlar\n• B2B bağlantı kurma oturumları\n\nEtkinlik akışı:\n18:00 - Kayıt ve karşılama\n18:30 - Açılış konuşması\n19:00 - Networking oturumları\n20:30 - Kokteyl ve sohbet\n21:30 - Kapanış'
WHERE title = 'Alumni Networking Gecesi';

UPDATE events SET content = E'Kariyerinizi bir üst seviyeye taşıyacak bu seminerde:\n\n• CV yazma teknikleri ve örnekleri\n• LinkedIn profil optimizasyonu\n• Mülakat hazırlığı ve teknikleri\n• Kişisel marka oluşturma\n• Networking stratejileri\n\nKonuşmacılar:\n• Dr. Ahmet Yılmaz - İK Uzmanı\n• Ayşe Demir - Kariyer Koçu\n• Mehmet Kaya - Tech Lead\n\nSeminer sonrası soru-cevap ve networking oturumu'
WHERE title = 'Kariyer Geliştirme Semineri';

UPDATE events SET content = E'Geleceğin teknolojilerini keşfedeceğimiz bu panelde:\n\n• Yapay Zeka ve Machine Learning trendleri\n• Blockchain teknolojisinin geleceği\n• Web3 ve metaverse dünyası\n• Siber güvenlik challenges\n• Sürdürülebilir teknolojiler\n\nPanel konuşmacıları:\n• Prof. Dr. Zehra Çataltepe - Boğaziçi Üniversitesi\n• Cem Dilmegani - Microsoft Türkiye CTO\n• Elif Kılıç - Blockchain Turkey Founder\n• Barış Özcan - Teknoloji Yazarı\n\nModeratör: Kerem Kurtulus\n\nPanel sonrası networking ve coffee break'
WHERE title = 'Teknoloji Trendleri Panel Tartışması';

UPDATE events SET content = E'Doğa ile iç içe geçireceğimiz bu sosyal sorumluluk etkinliğinde:\n\n• Belgrad Ormanı temizlik aktivitesi\n• Çevre bilinci ve sürdürülebilirlik sunumu\n• Ağaç dikme etkinliği\n• Picnic ve sosyal aktiviteler\n• Çevre dostu yaşam ipuçları\n\nGetirmeniz gerekenler:\n• Rahat kıyafet ve ayakkabı\n• Eldiven (varsa)\n• Su şişesi\n• Güneş kremi\n\nYemek ve içecek organizasyon tarafından karşılanacaktır.'
WHERE title = 'Sosyal Sorumluluk Projesi: Çevre Temizliği';

UPDATE events SET content = E'Spor severler için düzenlenen futbol turnuvası:\n\n• 7''şer kişilik takımlar halinde\n• Eleme usulü turnuva sistemi\n• Ödül töreni ve kupa takdimi\n• Soyunma odası ve duş imkanı\n• Spor malzemeleri sağlanır\n• Turnuva sonrası barbekü parti\n\nKatılım şartları:\n• Minimum 7, maksimum 12 kişilik takım\n• Takım kaptanı kayıt yaptırır\n• Sağlık raporu gerekli değil\n• Sigorta organizasyon tarafından yapılır\n\nÖdüller:\n🥇 Şampiyon: Kupa + 5000₺\n🥈 İkinci: Madalya + 3000₺\n🥉 Üçüncü: Madalya + 2000₺'
WHERE title = 'Alumni Spor Turnuvası: Futbol';

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_events_start_date ON events(start_date);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
CREATE INDEX IF NOT EXISTS idx_events_type ON events(type);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_user_id ON event_registrations(user_id);
