import { emailAPI } from '../api/emailAPI';
import { buildPublicUrl } from '../lib/appUrl';

export type OnboardingEmailType =
  | 'registration_started'
  | 'email_verified'
  | 'application_received'
  | 'application_approved'
  | 'application_rejected';

interface OnboardingEmailPayload {
  type: OnboardingEmailType;
  email: string;
  name?: string;
  reason?: string;
}

const TEMPLATES: Record<
  OnboardingEmailType,
  { subject: string; title: string; body: string; actionText: string; actionUrl: string; note?: string }
> = {
  registration_started: {
    subject: 'A DAY Events — Üyelik başvurunuz başladı',
    title: 'A DAY Events topluluğuna hoş geldiniz',
    body: 'Hesabınız oluşturuldu. E-posta adresinizi doğrulayın ve kısa üyelik formunu tamamlayın.',
    actionText: 'E-postamı Doğrula',
    actionUrl: buildPublicUrl('/email-verification'),
    note: 'Doğrulama e-postasını göremiyorsanız spam klasörünü kontrol edin.',
  },
  email_verified: {
    subject: 'A DAY Events — E-postanız doğrulandı',
    title: 'Profilinizi tamamlayın',
    body: 'E-posta adresiniz doğrulandı. A DAY Events topluluğuna katılmak için kısa üyelik formunu doldurun.',
    actionText: 'Üyelik Formunu Tamamla',
    actionUrl: buildPublicUrl('/uyelik'),
  },
  application_received: {
    subject: 'A DAY Events — Başvurunuz alındı',
    title: 'Bilgileriniz bize ulaştı',
    body: 'Üyelik başvurunuz alınmıştır. Yönetim ekibimiz inceleyecek ve sonuç hakkında sizi bilgilendirecektir.',
    actionText: 'Başvuru Durumumu Gör',
    actionUrl: buildPublicUrl('/onay-bekliyor'),
  },
  application_approved: {
    subject: 'A DAY Events — Üyeliğiniz onaylandı',
    title: 'Topluluğa katıldınız!',
    body: 'Üyelik başvurunuz onaylandı. Marka vitrinini keşfedebilir, kampanyalara erişebilir ve marka başvurusu yapabilirsiniz.',
    actionText: 'Panele Git',
    actionUrl: buildPublicUrl('/panel'),
    note: 'For Good People • For Cool Finds • For Kind Hearts',
  },
  application_rejected: {
    subject: 'A DAY Events — Başvuru durumu',
    title: 'Başvurunuz için ek düzenleme gerekiyor',
    body: 'Başvurunuz şu aşamada onaylanamadı. Gerekli düzenlemeleri yaptıktan sonra tekrar başvurabilirsiniz.',
    actionText: 'Yeniden Başvur',
    actionUrl: buildPublicUrl('/uyelik'),
    note: 'Sorularınız için hello@adayevents.com',
  },
};

function buildHtml(name: string, template: (typeof TEMPLATES)[OnboardingEmailType]): string {
  return `<!DOCTYPE html><html lang="tr"><body style="margin:0;padding:0;background:#FAF7F2;font-family:DM Sans,Arial,sans-serif;color:#1A1A1A;">
<div style="max-width:560px;margin:0 auto;padding:24px;">
<div style="background:#fff;border:1px solid #e5e5e5;border-radius:16px;overflow:hidden;">
<div style="background:linear-gradient(135deg,#1B4FD8,#E5242A);padding:28px;color:#fff;">
<p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:.04em;">A DAY Events</p>
<h1 style="margin:0;font-size:22px;">${template.title}</h1>
</div>
<div style="padding:28px;">
<p style="margin:0 0 20px;line-height:1.6;color:#444;">Merhaba ${name},</p>
<p style="margin:0 0 24px;line-height:1.6;color:#444;">${template.body}</p>
<a href="${template.actionUrl}" style="display:inline-block;background:#1B4FD8;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;">${template.actionText}</a>
${template.note ? `<p style="margin:24px 0 0;font-size:13px;color:#888;">${template.note}</p>` : ''}
</div>
<div style="background:#1A1A1A;padding:16px 28px;text-align:center;color:#aaa;font-size:12px;">
<p style="margin:0;">A DAY Events — hello@adayevents.com</p>
</div>
</div></div></body></html>`;
}

function buildText(name: string, template: (typeof TEMPLATES)[OnboardingEmailType]): string {
  return `A DAY Events\n\nMerhaba ${name},\n\n${template.body}\n\n${template.actionText}: ${template.actionUrl}\n\nhello@adayevents.com`;
}

export const emailService = {
  async sendOnboardingEmail(payload: OnboardingEmailPayload): Promise<{ success: boolean; error?: string }> {
    const template = TEMPLATES[payload.type];
    if (!template) return { success: false, error: 'Unknown email type' };

    let body = template.body;
    if (payload.type === 'application_rejected' && payload.reason) {
      body = `Başvurunuz şu nedenle onaylanamadı: ${payload.reason}. Gerekli düzenlemeleri yaptıktan sonra tekrar başvurabilirsiniz.`;
    }

    const t = { ...template, body };
    const name = payload.name || 'Üye';

    try {
      const result = await emailAPI.sendEmails({
        recipients: [{ email: payload.email, name }],
        subject: t.subject,
        html: buildHtml(name, t),
        text: buildText(name, t),
      });
      return { success: result.success && result.totalSent > 0, error: result.error };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Email send failed' };
    }
  },
};
