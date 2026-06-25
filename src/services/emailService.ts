import { supabase } from '../lib/supabase';
import { buildPublicUrl, getPublicAppUrl } from '../lib/appUrl';
import { DuesService } from './duesService';

export interface EmailRecipient {
  id: string;
  email: string;
  name: string;
  type: 'alumni' | 'guest' | 'user';
}

export interface EmailRequest {
  eventId: string;
  recipients: string[];
  subject: string;
  htmlContent?: string;
  type: 'event_notification' | 'event_reminder' | 'custom';
}

export interface EmailResult {
  email: string;
  name: string;
  status: 'sent' | 'failed';
  error?: string;
  messageId?: string;
}

export interface EmailResponse {
  success: boolean;
  results: EmailResult[];
  totalSent: number;
  totalFailed: number;
  error?: string;
}

type OnboardingEmailType =
  | 'registration_started'
  | 'email_verified'
  | 'application_received'
  | 'application_approved'
  | 'application_rejected'
  | 'payment_instructions'
  | 'dues_approved'
  | 'dues_rejected'
  | 'document_approved'
  | 'document_rejected';

interface OnboardingEmailPayload {
  type: OnboardingEmailType;
  email: string;
  name?: string;
  reason?: string;
  actionUrl?: string;
  documentName?: string;
}

interface BrandedEmailTemplate {
  subject: string;
  eyebrow: string;
  title: string;
  body: string;
  actionText: string;
  actionUrl: string;
  note: string;
}

export type EventRegistrationEmailKind = 'registered' | 'waitlist' | 'promoted';

export interface EventRegistrationEmailPayload {
  eventId: string;
  email: string;
  name?: string;
  kind: EventRegistrationEmailKind;
}

class EmailService {
  async sendOnboardingEmail(payload: OnboardingEmailPayload): Promise<EmailResponse> {
    try {
      const { emailAPI } = await import('../api/emailAPI');
      const template = this.getOnboardingTemplate(payload);

      return await emailAPI.sendEmails({
        recipients: [{
          email: payload.email,
          name: payload.name || payload.email
        }],
        subject: template.subject,
        html: this.generateOnboardingHtml(payload, template),
        text: this.generateOnboardingText(payload, template)
      });
    } catch (error: any) {
      console.error('❌ Onboarding email error:', error);
      return {
        success: false,
        results: [],
        totalSent: 0,
        totalFailed: 1,
        error: error.message || 'Onboarding e-postası gönderilemedi'
      };
    }
  }

  /**
   * Etkinlik kaydı sonrası onay/yedek liste/onaylandı bilgilendirme maili gönderir.
   * Kayıt akışını bozmamak için çağıran taraf hataları yutmalıdır (fire-and-forget).
   */
  async sendEventRegistrationEmail(payload: EventRegistrationEmailPayload): Promise<EmailResponse> {
    try {
      const { data: event, error } = await supabase
        .from('events')
        .select('id, title, start_date, location, venue')
        .eq('id', payload.eventId)
        .single();

      if (error || !event) {
        throw new Error('Etkinlik bulunamadı');
      }

      const baseUrl = getPublicAppUrl();
      const eventUrl = `${baseUrl}/events?event=${event.id}`;
      const when = this.formatEventDateTime(event.start_date);
      const where = [event.location, event.venue].filter(Boolean).join(', ');
      const detailLine = `"${event.title}" — ${when}${where ? ` — ${where}` : ''}`;

      const templates: Record<EventRegistrationEmailKind, BrandedEmailTemplate> = {
        registered: {
          subject: `Etkinlik kaydınız alındı: ${event.title}`,
          eyebrow: 'Kayıt onayı',
          title: 'Etkinlik kaydınız başarıyla gerçekleşmiştir',
          body: `${detailLine}. Kaydınız alınmıştır; sizi etkinliğimizde görmekten mutluluk duyacağız.`,
          actionText: 'Etkinliği Görüntüle',
          actionUrl: eventUrl,
          note: 'Planlarınız değişirse kaydınızı etkinlik sayfası üzerinden iptal edebilir veya bizimle iletişime geçebilirsiniz.'
        },
        waitlist: {
          subject: `Yedek listeye alındınız: ${event.title}`,
          eyebrow: 'Yedek liste',
          title: 'Kaydınız yedek listeye alınmıştır',
          body: `${detailLine}. Etkinlik için belirlenen kontenjana ulaşıldığından kaydınız yedek listede tutulmaktadır. Kontenjanda boşluk oluştuğunda size bilgi verilecektir.`,
          actionText: 'Etkinliği Görüntüle',
          actionUrl: eventUrl,
          note: 'Yedek listedeki sıranızla ilgili sorularınız için bizimle iletişime geçebilirsiniz.'
        },
        promoted: {
          subject: `Kaydınız onaylandı: ${event.title}`,
          eyebrow: 'Kontenjanda yer açıldı',
          title: 'Etkinlik kaydınız onaylanmıştır',
          body: `${detailLine}. Kontenjanda yer açıldığı için yedek listedeki kaydınız asıl katılımcı listesine alınmıştır. Sizi etkinliğimizde görmekten mutluluk duyacağız.`,
          actionText: 'Etkinliği Görüntüle',
          actionUrl: eventUrl,
          note: 'Katılamayacaksanız lütfen kaydınızı iptal ederek yerinizi diğer katılımcılara bırakın.'
        }
      };

      const template = templates[payload.kind];
      const name = payload.name || 'Değerli katılımcı';

      const { emailAPI } = await import('../api/emailAPI');
      return await emailAPI.sendEmails({
        recipients: [{ email: payload.email, name }],
        subject: template.subject,
        html: this.generateBrandedHtml(name, template),
        text: this.generateBrandedText(name, template)
      });
    } catch (error: any) {
      console.error('❌ Event registration email error:', error);
      return {
        success: false,
        results: [],
        totalSent: 0,
        totalFailed: 1,
        error: error.message || 'Etkinlik kayıt maili gönderilemedi'
      };
    }
  }

  // Etkinlik saatini admin panelde girildiği gibi (timezone kaydırmadan) yazar
  private formatEventDateTime(dateString?: string): string {
    if (!dateString) return 'Tarih bilgisi yok';

    const [datePart, timePart = ''] = String(dateString).split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    if (!year || !month || !day) return 'Tarih bilgisi yok';

    const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const time = timePart.slice(0, 5);
    return `${day} ${months[month - 1]} ${year}${time ? ` ${time}` : ''}`;
  }

  /**
   * Send emails for an event to selected recipients
   */
  async sendEventEmail(request: EmailRequest): Promise<EmailResponse> {
    try {
      // Get event details
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('*')
        .eq('id', request.eventId)
        .single();

      if (eventError || !eventData) {
        throw new Error('Event not found');
      }

      // Get all registrations for this event
      const { data: registrations, error: regError } = await supabase
        .from('event_registrations')
        .select(`
          id,
          user_id,
          name,
          email
        `)
        .eq('event_id', request.eventId)
        .in('id', request.recipients);

      if (regError) {
        throw regError;
      }

      // Get recipient details with emails
      const recipients: any[] = [];
      const userIds = registrations?.filter(r => r.user_id).map(r => r.user_id) || [];

      // Batch fetch users
      const usersMap = new Map();
      const alumniMap = new Map();

      if (userIds.length > 0) {
        const { data: users } = await supabase
          .from('users')
          .select('id, email')
          .in('id', userIds);

        users?.forEach(user => {
          usersMap.set(user.id, user);
        });

        const { data: alumni } = await supabase
          .from('alumni')
          .select('id, user_id, first_name, last_name')
          .in('user_id', userIds);

        alumni?.forEach(alumnus => {
          alumniMap.set(alumnus.user_id, alumnus);
        });
      }

      // Process registrations to build recipients array
      for (const registration of registrations || []) {
        if (registration.user_id) {
          const userData = usersMap.get(registration.user_id);
          
          if (userData?.email) {
            const alumniData = alumniMap.get(registration.user_id);
            const displayName = alumniData 
              ? `${alumniData.first_name} ${alumniData.last_name}`
              : userData.email;

            recipients.push({
              id: registration.id,
              email: userData.email,
              name: displayName
            });
          }
        } else if (registration.email) {
          // Guest registration
          recipients.push({
            id: registration.id,
            email: registration.email,
            name: registration.name || 'Misafir Katılımcı'
          });
        }
      }

      // Generate subject if not provided
      let finalSubject = request.subject;
      if (!finalSubject || finalSubject.trim() === '') {
        switch (request.type) {
          case 'event_notification':
            finalSubject = `🎉 Yeni Etkinlik: ${eventData.title}`;
            break;
          case 'event_reminder':
            finalSubject = `⏰ Hatırlatma: ${eventData.title}`;
            break;
          default:
            finalSubject = `📅 ${eventData.title} Hakkında`;
        }
      }

      // Prepare function data for email sending
      const functionData = {
        success: true,
        event: {
          id: eventData.id,
          title: eventData.title,
          description: eventData.description,
          date: eventData.start_date,
          location: eventData.location,
          venue: eventData.venue
        },
        recipients: recipients,
        subject: finalSubject,
        content: request.htmlContent,
        type: request.type
      };

      // Send emails using local email API
      const results = await this.sendEmailsViaLocalAPI(functionData);
      
      return results;

    } catch (error: any) {
      console.error('❌ Email service error:', error);
      return {
        success: false,
        results: [],
        totalSent: 0,
        totalFailed: 0,
        error: error.message || 'Email gönderimi sırasında hata oluştu'
      };
    }
  }

  /**
   * Send emails using local email API
   */
  private async sendEmailsViaLocalAPI(functionData: any): Promise<EmailResponse> {
    try {
      // Import email API dynamically
      const { emailAPI } = await import('../api/emailAPI');
      
      // Prepare recipients for the email service
      const recipients = functionData.recipients?.map((recipient: any) => ({
        email: recipient.email,
        name: recipient.name
      })) || [];

      // Generate HTML content for the email
      const htmlContent = this.generateHTMLEmailContent(
        functionData.event, 
        functionData.type, 
        functionData.subject
      );

      const requestBody = {
        recipients: recipients,
        subject: functionData.subject,
        html: htmlContent,
        text: this.generateTextEmailContent(functionData.event, functionData.type)
      };

      // Send emails
      const result = await emailAPI.sendEmails(requestBody);

      // Update email logs in Supabase
      for (const emailResult of result.results || []) {
        await supabase
          .from('email_logs')
          .update({
            status: emailResult.status,
            error_message: emailResult.error || null,
            sent_at: new Date().toISOString()
          })
          .eq('recipient_email', emailResult.email)
          .eq('event_id', functionData.event.id);
      }

      return {
        success: result.success,
        results: result.results || [],
        totalSent: result.totalSent || 0,
        totalFailed: result.totalFailed || 0,
        error: result.error
      };

    } catch (error: any) {
      console.error('❌ Local email API error:', error);
      
      return {
        success: false,
        results: [],
        totalSent: 0,
        totalFailed: 0,
        error: error.message || 'Email gönderimi sırasında hata oluştu'
      };
    }
  }

  /**
   * Generate HTML email content
   */
  generateEventEmailHtml(event: any, type: string, subject: string): string {
    return this.generateHTMLEmailContent(event, type, subject);
  }

  generateEventEmailText(event: any, type: string): string {
    return this.generateTextEmailContent(event, type);
  }

  private getEventDateValue(event: any): string | undefined {
    return event?.start_date || event?.date;
  }

  private parseEventDateParts(dateString: string | undefined) {
    if (!dateString) return null;

    const normalizedDate = String(dateString).trim().replace(' ', 'T');
    const [datePart, timePart = ''] = normalizedDate.split('T');
    const [year, month, day] = datePart.split('-').map(Number);

    if (!year || !month || !day) return null;

    return {
      date: new Date(year, month - 1, day),
      time: timePart.slice(0, 5)
    };
  }

  private formatEventDate(dateString: string | undefined): string {
    const parts = this.parseEventDateParts(dateString);
    if (!parts) return 'Tarih bilgisi yok';

    return parts.date.toLocaleDateString('tr-TR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  private formatEventTime(dateString: string | undefined): string {
    const parts = this.parseEventDateParts(dateString);
    return parts?.time || '--:--';
  }

  private escapeHtml(value: unknown): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private generateHTMLEmailContent(event: any, type: string, subject: string): string {
    const eventDateValue = this.getEventDateValue(event);
    const eventDate = this.formatEventDate(eventDateValue);
    const eventTime = this.formatEventTime(eventDateValue);
    const eventTitle = this.escapeHtml(event.title);
    const eventLocation = this.escapeHtml(event.location);
    const eventVenue = this.escapeHtml(event.venue);
    const eventDescription = this.escapeHtml(event.description).replace(/\n/g, '<br>');

    let accentColor = '#E30613';
    let accentSoftColor = '#FFF7F7';
    let accentBorderColor = '#FFDADA';
    let headerTitle = 'Etkinlik Bilgilendirmesi';
    let icon = '📅';
    let introTitle = 'Etkinlik hakkında bilgilendirme';
    let introText = 'Aşağıdaki etkinlik detaylarını inceleyebilirsiniz.';

    switch (type) {
      case 'event_notification':
        accentColor = '#E30613';
        accentSoftColor = '#FFF7F7';
        accentBorderColor = '#FFDADA';
        icon = '🎉';
        headerTitle = 'Yeni Etkinlik Duyurusu';
        introTitle = 'Size yeni bir etkinlik duyurusu var! 🎉';
        introText = 'Etkinliğimize katılımınızı bekliyoruz. Detayları inceleyerek kayıt olabilir veya daha fazla bilgi alabilirsiniz.';
        break;
      case 'event_reminder':
        accentColor = '#D4AF37';
        accentSoftColor = '#FCF8E9';
        accentBorderColor = '#F3E3A7';
        icon = '⏰';
        headerTitle = 'Etkinlik Hatırlatması';
        introTitle = 'Kayıt olduğunuz etkinlik yaklaşıyor! ⏰';
        introText = 'Etkinliği unutmayın ve zamanında katılım sağlayın. Etkinlik detaylarını aşağıda bulabilirsiniz.';
        break;
      default:
        accentColor = '#003A70';
        accentSoftColor = '#E6EEF5';
        accentBorderColor = '#CCDCEB';
        icon = '📅';
        headerTitle = 'Bilgi Mezun Derneği';
    }

    return `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
      </head>
      <body style="margin:0; padding:0; background:#f7f7f8; font-family:Inter, Arial, Helvetica, sans-serif; color:#1f2937;">
        <div style="max-width:600px; margin:0 auto; padding:24px;">
          <div style="background:#ffffff; border:1px solid #e5e7eb; border-radius:18px; overflow:hidden; box-shadow:0 12px 30px rgba(0, 58, 112, 0.10);">
          <div style="background:linear-gradient(135deg, #E30613 0%, #003A70 100%); padding:28px; color:#ffffff;">
            <img src="https://www.bilgimezun.com.tr/logolar/bilgimezunhtag.jpeg" alt="Bilgi Mezun Derneği" width="155" style="width:155px; max-width:155px; height:auto; margin-bottom:16px; border-radius:12px; background:#ffffff; padding:6px; display:block;" />
            <p style="margin:0 0 10px; color:#E6EEF5; font-size:13px; font-weight:700; letter-spacing:.04em;">${icon} ${headerTitle}</p>
            <h1 style="margin:0; color:#ffffff; font-size:26px; line-height:1.25; font-weight:800;">${eventTitle}</h1>
          </div>

          <div style="padding:30px;">
            <div style="background:${accentSoftColor}; border:1px solid ${accentBorderColor}; border-left:4px solid ${accentColor}; border-radius:14px; padding:18px 20px; margin:0 0 22px;">
              <p style="margin:0 0 8px; color:${accentColor}; font-size:16px; line-height:1.6; font-weight:800;">${introTitle}</p>
              <p style="margin:0; color:#4b5563; font-size:15px; line-height:1.7;">${introText}</p>
            </div>

            <div style="background:#F9FAFB; border:1px solid #e5e7eb; border-radius:14px; padding:22px 24px; margin:0 0 22px;">
              <h2 style="margin:0 0 18px; color:#003A70; font-size:20px; line-height:1.35;">📅 Etkinlik Detayları</h2>
              <table role="presentation" style="width:100%; border-collapse:collapse;">
                <tr>
                  <td style="padding:8px 14px 8px 0; color:#6b7280; width:110px; font-weight:700;">📌 Etkinlik:</td>
                  <td style="padding:8px 0; color:#111827; font-weight:600;">${eventTitle}</td>
                </tr>
                <tr>
                  <td style="padding:8px 14px 8px 0; color:#6b7280; font-weight:700;">📅 Tarih:</td>
                  <td style="padding:8px 0; color:#111827;">${eventDate}</td>
                </tr>
                <tr>
                  <td style="padding:8px 14px 8px 0; color:#6b7280; font-weight:700;">⏰ Saat:</td>
                  <td style="padding:8px 0; color:#003A70; font-weight:700;">${eventTime}</td>
                </tr>
                ${event.location ? `
                <tr>
                  <td style="padding:8px 14px 8px 0; color:#6b7280; font-weight:700;">📍 Konum:</td>
                  <td style="padding:8px 0; color:#111827;">${eventLocation}</td>
                </tr>
                ` : ''}
                ${event.venue ? `
                <tr>
                  <td style="padding:8px 14px 8px 0; color:#6b7280; font-weight:700;">🏢 Mekan:</td>
                  <td style="padding:8px 0; color:#111827;">${eventVenue}</td>
                </tr>
                ` : ''}
              </table>
            </div>

            ${event.description ? `
            <div style="background:#ffffff; border:1px solid #e5e7eb; border-top:3px solid #D4AF37; border-radius:14px; padding:20px 22px; margin:0 0 28px;">
              <h2 style="margin:0 0 14px; color:#003A70; font-size:18px; line-height:1.35;">📝 Açıklama</h2>
              <p style="margin:0; color:#4b5563; font-size:15px; line-height:1.7;">${eventDescription}</p>
            </div>
            ` : ''}

            <div style="text-align:center; margin:32px 0 28px;">
              <a href="${buildPublicUrl('/events')}" 
                 style="display:inline-block; background:#E30613; color:#ffffff; padding:15px 32px; text-decoration:none; border-radius:12px; font-weight:800; font-size:15px; box-shadow:0 8px 18px rgba(227, 6, 19, 0.22);">
                🔗 Etkinlikleri Görüntüle
              </a>
            </div>

          </div>

          <div style="background:#003A70; padding:20px 28px; text-align:center; color:#E6EEF5; font-size:13px; line-height:1.6;">
            <p style="margin:0 0 8px;">Bu e-posta Bilgi Mezun Derneği tarafından gönderilmiştir.</p>
            <p style="margin:0;">
              📧 <a href="mailto:info@bilgimezun.com.tr" style="color:#ffffff; text-decoration:none;">info@bilgimezun.com.tr</a> |
              🌐 <a href="${getPublicAppUrl()}" style="color:#ffffff; text-decoration:none;">bilgimezun.com.tr</a>
            </p>
          </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate text email content
   */
  private generateTextEmailContent(event: any, type: string): string {
    const eventDateValue = this.getEventDateValue(event);
    const eventDate = this.formatEventDate(eventDateValue);
    const eventTime = this.formatEventTime(eventDateValue);

    let content = 'BILGI MEZUN DERNEĞI\n\n';

    switch (type) {
      case 'event_notification':
        content += '🎉 YENİ ETKİNLİK DUYURUSU\n\n';
        content += `Size yeni bir etkinlik duyurusu var! 🎉\n\n${event.title} etkinliğimize katılımınızı bekliyoruz.\n\n`;
        break;
      case 'event_reminder':
        content += '⏰ ETKİNLİK HATIRLATMASI\n\n';
        content += `Kayıt olduğunuz etkinlik yaklaşıyor! ⏰\n\n${event.title} etkinliğini unutmayın.\n\n`;
        break;
      default:
        content += `${event.title} etkinliği hakkında bilgilendirme.\n\n`;
    }

    content += `📅 ETKİNLİK DETAYLARI:\n`;
    content += `📌 Etkinlik: ${event.title}\n`;
    content += `📅 Tarih: ${eventDate}\n`;
    content += `⏰ Saat: ${eventTime}\n`;
    
    if (event.location) {
      content += `📍 Konum: ${event.location}\n`;
    }
    
    if (event.venue) {
      content += `🏢 Mekan: ${event.venue}\n`;
    }
    
    if (event.description) {
      content += `📝 Açıklama: ${event.description}\n`;
    }

    content += `\n🔗 Etkinlikleri görüntülemek için: ${buildPublicUrl('/events')}\n\n`;
    content += `Bu e-posta Bilgi Mezun Derneği tarafından gönderilmiştir.\n`;
    content += `Sorularınız için: info@bilgimezun.com.tr`;

    return content;
  }

  /**
   * Get email content by type
   */
  private getEmailContentByType(type: string): string {
    switch (type) {
      case 'event_notification':
        return `
          <p style="color: #333; font-size: 16px; line-height: 1.6;">
            Size yeni bir etkinlik duyurusu var! 🎉
          </p>
          <p style="color: #666; line-height: 1.6;">
            Etkinliğimize katılımınızı bekliyoruz. Aşağıdaki detayları inceleyerek 
            kayıt olabilir veya daha fazla bilgi alabilirsiniz.
          </p>
        `;
      case 'event_reminder':
        return `
          <p style="color: #333; font-size: 16px; line-height: 1.6;">
            Kayıt olduğunuz etkinlik yaklaşıyor! ⏰
          </p>
          <p style="color: #666; line-height: 1.6;">
            Etkinliği unutmayın ve zamanında katılım sağlayın. 
            Etkinlik detaylarını aşağıda bulabilirsiniz.
          </p>
        `;
      default:
        return `
          <p style="color: #333; font-size: 16px; line-height: 1.6;">
            Etkinlik hakkında bilgilendirme
          </p>
          <p style="color: #666; line-height: 1.6;">
            Aşağıdaki etkinlik detaylarını inceleyebilirsiniz.
          </p>
        `;
    }
  }

  private getOnboardingTemplate(payload: OnboardingEmailPayload) {
    // Tarayıcı origin'i değil, public app URL helper'ı kullanıyoruz —
    // mailler localhost'tan gönderilse bile linkler her zaman production'ı gösterir.
    const baseUrl = getPublicAppUrl();
    const templates = {
      registration_started: {
        subject: 'Bilgi Mezun üyelik başvurunuz başladı',
        eyebrow: 'Başvurunuzu aldık',
        title: 'Aramıza hoş geldiniz',
        body: 'Üyelik hesabınız oluşturuldu. Devam etmek için e-posta adresinizi doğrulayın ve ardından profil bilgilerinizi tamamlayın.',
        actionText: 'E-postamı Doğrula',
        actionUrl: `${baseUrl}/email-verification`,
        note: 'Doğrulama e-postasını göremiyorsanız spam veya gereksiz klasörünü de kontrol edebilirsiniz.'
      },
      email_verified: {
        subject: 'E-postanız doğrulandı, sıradaki adım profiliniz',
        eyebrow: 'E-posta doğrulandı',
        title: 'Profilinizi tamamlayabilirsiniz',
        body: 'E-posta adresiniz başarıyla doğrulandı. Başvurunuzu değerlendirebilmemiz için kısa üyelik formunu ve gerekli belgeleri tamamlamanız gerekiyor.',
        actionText: 'Başvurumu Tamamla',
        actionUrl: `${baseUrl}/onboarding`,
        note: 'Formu tamamladıktan sonra başvurunuz yönetim ekibimize iletilecektir.'
      },
      application_received: {
        subject: 'Üyelik başvurunuz incelemeye alındı',
        eyebrow: 'Başvuru tamamlandı',
        title: 'Bilgileriniz bize ulaştı',
        body: 'Üyelik formunuz ve belgeleriniz alınmıştır. Yönetim ekibimiz başvurunuzu inceleyecek ve sonuç hakkında sizi bilgilendirecektir.',
        actionText: 'Başvuru Durumumu Gör',
        actionUrl: `${baseUrl}/pending-approval`,
        note: 'İnceleme sürecinde ek bilgi gerekirse sizinle iletişime geçeceğiz.'
      },
      application_approved: {
        subject: 'Onboarding süreciniz onaylandı',
        eyebrow: 'Başvuru onaylandı',
        title: 'Onboarding süreciniz onaylanmıştır',
        body: 'Üyelik başvurunuz yönetim ekibimiz tarafından onaylandı. Aidat ödeme/dekont işlemleri ve ödeme onayı tamamlandıktan sonra üyeliğiniz aktif hale gelecektir.',
        actionText: 'Ödeme Bilgilerini Gör',
        actionUrl: `${baseUrl}/pending-approval`,
        note: 'Ödeme bildiriminizi yaptıysanız dekontunuz yöneticilerimiz tarafından kontrol edilecektir.'
      },
      application_rejected: {
        subject: 'Üyelik başvurunuz hakkında bilgilendirme',
        eyebrow: 'Başvuru durumu',
        title: 'Başvurunuz için ek düzenleme gerekiyor',
        body: payload.reason
          ? `Başvurunuz şu nedenle onaylanamadı: ${payload.reason}. Gerekli düzenlemeleri yaptıktan sonra tekrar başvurabilirsiniz.`
          : 'Başvurunuz şu aşamada onaylanamadı. Gerekli düzenlemeleri yaptıktan sonra tekrar başvurabilirsiniz.',
        actionText: 'Başvurumu Güncelle',
        actionUrl: `${baseUrl}/onboarding`,
        note: 'Sorularınız için bizimle iletişime geçebilirsiniz.'
      },
      payment_instructions: {
        subject: 'Üyelik işlemleriniz için ödeme bilgisi',
        eyebrow: 'Ödeme adımı',
        title: 'Üyelik işleminizi tamamlayın',
        body:
          `Üyelik sürecinizin tamamlanması için ilk üyelik giriş aidatı olan ${DuesService.getInitialMembershipFee().toLocaleString('tr-TR')} TL ödeme/dekont adımını tamamlamanız gerekiyor. Yıllık üyelik aidatı mevcut üyeler için ${DuesService.getAnnualMembershipDues().toLocaleString('tr-TR')} TL olarak uygulanır. *${DuesService.getAidatTarifesiFootnote()}`,
        actionText: 'Ödeme Bilgilerini Gör',
        actionUrl: `${baseUrl}/pending-approval`,
        note: 'Dekontunuz iletildikten sonra yöneticilerimiz ödeme durumunuzu kontrol edecektir.'
      },
      dues_approved: {
        subject: 'Aidat ödemeniz onaylandı',
        eyebrow: 'Aidat onaylandı',
        title: 'Aidat ödemeniz onaylanmıştır',
        body: 'Aidat/dekont ödemeniz yönetim ekibimiz tarafından onaylandı. Üyeliğiniz artık aktiftir; platform özelliklerini kullanmaya başlayabilirsiniz.',
        actionText: 'Üye Paneline Git',
        actionUrl: `${baseUrl}/dashboard`,
        note: 'Bilgi Mezun ağına hoş geldiniz. Profilinizi güncel tutmanızı öneririz.'
      },
      dues_rejected: {
        subject: 'Aidat ödemeniz hakkında bilgilendirme',
        eyebrow: 'Aidat durumu',
        title: 'Aidat ödemeniz reddedilmiştir',
        body: payload.reason
          ? `Aidat/dekont bildiriminiz şu nedenle onaylanamadı: ${payload.reason}. Lütfen ödeme bilgilerinizi kontrol ederek yeniden dekont yükleyin.`
          : 'Aidat/dekont bildiriminiz şu aşamada onaylanamadı. Lütfen ödeme bilgilerinizi kontrol ederek yeniden dekont yükleyin.',
        actionText: 'Ödeme Bilgilerini Gör',
        actionUrl: `${baseUrl}/pending-approval`,
        note: 'Sorularınız için bizimle iletişime geçebilirsiniz.'
      },
      document_approved: {
        subject: 'Belgeniz onaylandı',
        eyebrow: 'Belge onayı',
        title: 'Belgeniz onaylanmıştır',
        body: `${payload.documentName || 'Yüklediğiniz belge'} yönetim ekibimiz tarafından onaylandı. Başvuru sürecinizdeki diğer adımları sistem üzerinden takip edebilirsiniz.`,
        actionText: 'Başvuru Durumumu Gör',
        actionUrl: `${baseUrl}/pending-approval`,
        note: 'Tüm kontroller tamamlandığında üyelik durumunuz ayrıca bildirilecektir.'
      },
      document_rejected: {
        subject: 'Belgeniz hakkında bilgilendirme',
        eyebrow: 'Belge durumu',
        title: 'Belgeniz reddedilmiştir',
        body: payload.reason
          ? `${payload.documentName || 'Yüklediğiniz belge'} şu nedenle onaylanamadı: ${payload.reason}. Lütfen ilgili belgeyi güncelleyerek tekrar yükleyin.`
          : `${payload.documentName || 'Yüklediğiniz belge'} şu aşamada onaylanamadı. Lütfen ilgili belgeyi güncelleyerek tekrar yükleyin.`,
        actionText: 'Başvurumu Güncelle',
        actionUrl: `${baseUrl}/onboarding`,
        note: 'Eksik veya hatalı belgeyi düzelttikten sonra başvurunuz tekrar değerlendirilecektir.'
      }
    };

    const template = templates[payload.type];
    return {
      ...template,
      actionUrl: payload.actionUrl || template.actionUrl
    };
  }

  private generateOnboardingHtml(payload: OnboardingEmailPayload, template: ReturnType<EmailService['getOnboardingTemplate']>): string {
    return this.generateBrandedHtml(payload.name || 'Değerli mezunumuz', template);
  }

  private generateBrandedHtml(name: string, template: BrandedEmailTemplate): string {
    return `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${template.subject}</title>
      </head>
      <body style="margin:0; padding:0; background:#f7f7f8; font-family:Inter, Arial, sans-serif; color:#111827;">
        <div style="max-width:600px; margin:0 auto; padding:24px;">
          <div style="background:white; border-radius:18px; overflow:hidden; border:1px solid #e5e7eb; box-shadow:0 12px 30px rgba(0,58,112,0.10);">
            <div style="background:linear-gradient(135deg, #E30613 0%, #003A70 100%); padding:28px; color:white;">
              <img src="https://www.bilgimezun.com.tr/logolar/bilgimezunhtag.jpeg" alt="Bilgi Mezun Derneği" width="155" style="width:155px; max-width:155px; height:auto; margin-bottom:16px; border-radius:12px; background:#ffffff; padding:6px; display:block;" />
              <p style="margin:0 0 8px; color:#F9F1D3; font-size:12px; font-weight:700; letter-spacing:.08em; text-transform:uppercase;">${template.eyebrow}</p>
              <h1 style="margin:0; font-size:24px; line-height:1.25; color:white;">${template.title}</h1>
            </div>
            <div style="padding:28px;">
              <p style="margin:0 0 16px; font-size:16px; line-height:1.7;">Merhaba ${name},</p>
              <p style="margin:0 0 24px; font-size:15px; line-height:1.7; color:#374151;">${template.body}</p>
              <div style="text-align:center; margin:28px 0;">
                <a href="${template.actionUrl}" style="display:inline-block; background:#E30613; color:white; text-decoration:none; padding:13px 22px; border-radius:12px; font-weight:700; font-size:14px;">
                  ${template.actionText}
                </a>
              </div>
              <div style="background:#FFF7F7; border:1px solid #FFDADA; border-left:4px solid #E30613; border-radius:14px; padding:14px 16px;">
                <p style="margin:0; color:#74030A; font-size:13px; line-height:1.6;">${template.note}</p>
              </div>
            </div>
            <div style="padding:18px 28px; background:#003A70; color:#E6EEF5; font-size:12px; line-height:1.6;">
              <p style="margin:0;">Bilgi Mezun Derneği</p>
              <p style="margin:4px 0 0;">Sorularınız için <a href="mailto:info@bilgimezun.com.tr" style="color:#ffffff;">info@bilgimezun.com.tr</a></p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private generateOnboardingText(payload: OnboardingEmailPayload, template: ReturnType<EmailService['getOnboardingTemplate']>): string {
    return this.generateBrandedText(payload.name || 'Değerli mezunumuz', template);
  }

  private generateBrandedText(name: string, template: BrandedEmailTemplate): string {
    return [
      `Merhaba ${name},`,
      '',
      template.title,
      template.body,
      '',
      `${template.actionText}: ${template.actionUrl}`,
      '',
      template.note,
      '',
      'Bilgi Mezun Derneği',
      'info@bilgimezun.com.tr'
    ].join('\n');
  }

  /**
   * Generate email content for EmailJS template (deprecated - keeping for compatibility)
   */
  private generateEmailContent(event: any, type: string, recipientName: string): string {
    const eventDate = new Date(event.date).toLocaleDateString('tr-TR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const eventTime = new Date(event.date).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    let content = `Merhaba ${recipientName},\n\n`;

    switch (type) {
      case 'event_notification':
        content += `Size yeni bir etkinlik duyurusu var! 🎉\n\n${event.title} etkinliğimize katılımınızı bekliyoruz.\n\n`;
        break;
      case 'event_reminder':
        content += `Kayıt olduğunuz etkinlik yaklaşıyor! ⏰\n\n${event.title} etkinliğini unutmayın.\n\n`;
        break;
      default:
        content += `${event.title} etkinliği hakkında bilgilendirme.\n\n`;
    }

    content += `📅 Etkinlik Detayları:\n`;
    content += `📌 Etkinlik: ${event.title}\n`;
    content += `📅 Tarih: ${eventDate}\n`;
    content += `⏰ Saat: ${eventTime}\n`;
    
    if (event.location) {
      content += `📍 Konum: ${event.location}\n`;
    }
    
    if (event.venue) {
      content += `🏢 Mekan: ${event.venue}\n`;
    }
    
    if (event.description) {
      content += `📝 Açıklama: ${event.description}\n`;
    }

    content += `\n🔗 Etkinlikleri görüntülemek için: ${buildPublicUrl('/events')}\n\n`;
    content += `Bu e-posta Bilgi Mezun Derneği tarafından gönderilmiştir.\n`;
    content += `Sorularınız için: info@bilgimezun.com.tr`;

    return content;
  }

  /**
   * Get all recipients for an event (registered users)
   */
  async getEventRecipients(eventId: string): Promise<EmailRecipient[]> {
    try {

      const { data: registrations, error } = await supabase
        .from('event_registrations')
        .select(`
          id,
          user_id,
          name,
          email
        `)
        .eq('event_id', eventId);

      if (error) {
        console.error('❌ Error fetching event recipients:', error);
        throw error;
      }

      const recipients: EmailRecipient[] = [];
      const userIds = registrations?.filter(r => r.user_id).map(r => r.user_id) || [];

      // Batch fetch users and alumni if there are any user registrations
      const usersMap = new Map();
      const alumniMap = new Map();

      if (userIds.length > 0) {
        // Fetch all users at once
        const { data: users, error: usersError } = await supabase
          .from('users')
          .select('id, email')
          .in('id', userIds);

        if (usersError) {
          console.error('❌ Error fetching recipient users:', usersError);
          throw usersError;
        }

        users?.forEach(user => {
          usersMap.set(user.id, user);
        });

        // Fetch all alumni at once
        const { data: alumni, error: alumniError } = await supabase
          .from('alumni')
          .select('id, user_id, first_name, last_name')
          .in('user_id', userIds);

        if (alumniError) {
          console.error('❌ Error fetching recipient alumni:', alumniError);
          throw alumniError;
        }

        alumni?.forEach(alumnus => {
          alumniMap.set(alumnus.user_id, alumnus);
        });
      }

      // Process registrations
      for (const registration of registrations || []) {
        if (registration.user_id) {
          const userData = usersMap.get(registration.user_id);
          
          if (userData?.email) {
            const alumniData = alumniMap.get(registration.user_id);
            const displayName = alumniData 
              ? `${alumniData.first_name} ${alumniData.last_name}`
              : userData.email;

            recipients.push({
              id: registration.id,
              email: userData.email,
              name: displayName,
              type: alumniData ? 'alumni' : 'user'
            });
          }
        } else if (registration.email) {
          // Guest registration
          recipients.push({
            id: registration.id,
            email: registration.email,
            name: registration.name || 'Misafir Katılımcı',
            type: 'guest'
          });
        }
      }

      return recipients;

    } catch (error: any) {
      console.error('❌ Error getting event recipients:', error);
      throw new Error('Katılımcı listesi alınırken hata oluştu: ' + error.message);
    }
  }

  /**
   * Get all alumni for general mailings
   */
  async getAllAlumni(): Promise<EmailRecipient[]> {
    try {

      const { data: alumni, error } = await supabase
        .from('alumni')
        .select(`
          id,
          first_name,
          last_name,
          user_id
        `)
        .eq('admin_approval_status', 'approved')
        .not('user_id', 'is', null);

      if (error) {
        console.error('❌ Error fetching alumni:', error);
        throw error;
      }

      const recipients: EmailRecipient[] = [];
      const userIds = alumni?.map(a => a.user_id) || [];

      if (userIds.length > 0) {
        // Batch fetch all user emails
        const { data: users, error: usersError } = await supabase
          .from('users')
          .select('id, email')
          .in('id', userIds);

        if (usersError) {
          console.error('❌ Error fetching alumni users:', usersError);
          throw usersError;
        }

        const usersMap = new Map();
        users?.forEach(user => {
          usersMap.set(user.id, user);
        });

        // Create recipients list
        for (const alumnus of alumni || []) {
          const userData = usersMap.get(alumnus.user_id);
          
          if (userData?.email) {
            recipients.push({
              id: alumnus.id,
              email: userData.email,
              name: `${alumnus.first_name} ${alumnus.last_name}`,
              type: 'alumni' as const
            });
          }
        }
      }

      return recipients;

    } catch (error: any) {
      console.error('❌ Error getting all alumni:', error);
      throw new Error('Alumni listesi alınırken hata oluştu: ' + error.message);
    }
  }

  /**
   * Get email sending history for an event
   */
  async getEmailHistory(eventId: string): Promise<any[]> {
    try {

      const { data: emailLogs, error } = await supabase
        .from('email_logs')
        .select('*')
        .eq('event_id', eventId)
        .order('sent_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching email history:', error);
        throw error;
      }

      return emailLogs || [];

    } catch (error: any) {
      console.error('❌ Error getting email history:', error);
      throw new Error('Email geçmişi alınırken hata oluştu: ' + error.message);
    }
  }

  /**
   * Generate email templates
   */
  generateEmailTemplates() {
    return {
      event_notification: {
        subject: '🎉 Yeni Etkinlik Duyurusu',
        template: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center;">
              <h1>🎓 Bilgi Mezun Derneği</h1>
              <h2>Yeni Etkinlik Duyurusu</h2>
            </div>
            <div style="padding: 30px; background: white;">
              <p>Merhaba {{name}},</p>
              <p>Size yeni bir etkinlik duyurusu var! 🎉</p>
              <p>Etkinlik detayları için aşağıdaki bilgileri inceleyebilirsiniz.</p>
              <!-- Event details will be added automatically -->
            </div>
          </div>
        `
      },
      event_reminder: {
        subject: '⏰ Etkinlik Hatırlatması',
        template: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; text-align: center;">
              <h1>⏰ Etkinlik Hatırlatması</h1>
            </div>
            <div style="padding: 30px; background: white;">
              <p>Merhaba {{name}},</p>
              <p>Kayıt olduğunuz etkinlik yaklaşıyor! ⏰</p>
              <p>Etkinliği unutmayın ve zamanında katılım sağlayın.</p>
              <!-- Event details will be added automatically -->
            </div>
          </div>
        `
      },
      custom: {
        subject: 'Özel Mesaj',
        template: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center;">
              <h1>🎓 Bilgi Mezun Derneği</h1>
            </div>
            <div style="padding: 30px; background: white;">
              <p>Merhaba {{name}},</p>
              <!-- Custom content will be added here -->
            </div>
          </div>
        `
      }
    };
  }
}

export const emailService = new EmailService();
