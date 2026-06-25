-- Dekontlu etkinliklerde kullanıcıya gösterilecek özelleştirilebilir ödeme notu
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS receipt_note text;

COMMENT ON COLUMN public.events.receipt_note IS 'Dekont istenen etkinliklerde ödeme adımında gösterilen bilgilendirme metni. Boşsa varsayılan metin kullanılır.';

-- Havale açıklamasına yazılacak, kullanıcının tek tıkla kopyalayacağı etkinlik metni
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS payment_description text;

COMMENT ON COLUMN public.events.payment_description IS 'Dekontlu etkinliklerde ödeme açıklamasına yazılması için kopyalanabilir metin (ör. İKSV JAZ FESTİVALİ).';
