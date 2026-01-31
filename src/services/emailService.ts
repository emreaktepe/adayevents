import { supabase } from '../lib/supabase';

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

class EmailService {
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

      // Test connection first
      const connectionTest = await emailAPI.testConnection();
      if (!connectionTest) {
        throw new Error('SMTP bağlantısı başarısız. .env dosyasındaki SMTP ayarlarını kontrol edin.');
      }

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
  private generateHTMLEmailContent(event: any, type: string, subject: string): string {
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

    let headerColor = '#667eea';
    let headerTitle = 'Bilgi Mezun Derneği';
    let icon = '🎓';

    switch (type) {
      case 'event_notification':
        headerColor = '#28a745';
        icon = '🎉';
        headerTitle = 'Yeni Etkinlik Duyurusu';
        break;
      case 'event_reminder':
        headerColor = '#ffc107';
        icon = '⏰';
        headerTitle = 'Etkinlik Hatırlatması';
        break;
      default:
        headerColor = '#007bff';
        icon = '📧';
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
      <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, ${headerColor} 0%, #764ba2 100%); color: white; padding: 30px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">${icon} ${headerTitle}</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Bilgi Mezun Derneği</p>
          </div>
          
          <!-- Content -->
          <div style="padding: 30px;">
            <h2 style="color: #333; margin-top: 0;">${event.title}</h2>
            
            ${this.getEmailContentByType(type)}
            
            <!-- Event Details -->
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0;">📅 Etkinlik Detayları</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; color: #666; width: 100px;"><strong>📌 Etkinlik:</strong></td>
                  <td style="padding: 8px 0; color: #333;">${event.title}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;"><strong>📅 Tarih:</strong></td>
                  <td style="padding: 8px 0; color: #333;">${eventDate}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;"><strong>⏰ Saat:</strong></td>
                  <td style="padding: 8px 0; color: #333;">${eventTime}</td>
                </tr>
                ${event.location ? `
                <tr>
                  <td style="padding: 8px 0; color: #666;"><strong>📍 Konum:</strong></td>
                  <td style="padding: 8px 0; color: #333;">${event.location}</td>
                </tr>
                ` : ''}
                ${event.venue ? `
                <tr>
                  <td style="padding: 8px 0; color: #666;"><strong>🏢 Mekan:</strong></td>
                  <td style="padding: 8px 0; color: #333;">${event.venue}</td>
                </tr>
                ` : ''}
              </table>
            </div>
            
            ${event.description ? `
            <div style="background: #e9ecef; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <h4 style="color: #333; margin-top: 0;">📝 Açıklama</h4>
              <p style="color: #666; line-height: 1.6; margin: 0;">${event.description}</p>
            </div>
            ` : ''}
            
            <!-- CTA Button -->
            <div style="text-align: center; margin: 30px 0;">
              <a href="https://bilgimezun.com/events" 
                 style="display: inline-block; background: ${headerColor}; color: white; padding: 15px 30px; 
                        text-decoration: none; border-radius: 5px; font-weight: bold;">
                🔗 Etkinlikleri Görüntüle
              </a>
            </div>
          </div>
          
          <!-- Footer -->
          <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 14px;">
            <p style="margin: 0 0 10px 0;">Bu e-posta Bilgi Mezun Derneği tarafından gönderilmiştir.</p>
            <p style="margin: 0;">
              📧 <a href="mailto:info@bilgimezun.com.tr" style="color: #007bff;">info@bilgimezun.com.tr</a> | 
              🌐 <a href="https://bilgimezun.com" style="color: #007bff;">bilgimezun.com</a>
            </p>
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

    content += `\n🔗 Etkinlikleri görüntülemek için: https://bilgimezun.com/events\n\n`;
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

    content += `\n🔗 Etkinlikleri görüntülemek için: https://bilgimezun.com/events\n\n`;
    content += `Bu e-posta Bilgi Mezun Derneği tarafından gönderilmiştir.\n`;
    content += `Sorularınız için: info@bilgimezun.com`;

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
        const { data: users } = await supabase
          .from('users')
          .select('id, email')
          .in('id', userIds);

        users?.forEach(user => {
          usersMap.set(user.id, user);
        });

        // Fetch all alumni at once
        const { data: alumni } = await supabase
          .from('alumni')
          .select('id, user_id, first_name, last_name')
          .in('user_id', userIds);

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
        const { data: users } = await supabase
          .from('users')
          .select('id, email')
          .in('id', userIds);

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
