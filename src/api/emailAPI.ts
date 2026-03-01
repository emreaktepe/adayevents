import { supabase } from '../lib/supabase';

interface EmailRecipient {
  email: string;
  name: string;
}

interface SendEmailRequest {
  recipients: EmailRecipient[];
  subject: string;
  html: string;
  text?: string;
}

interface EmailResult {
  email: string;
  name: string;
  status: 'sent' | 'failed';
  error?: string;
  messageId?: string;
}

interface EmailResponse {
  success: boolean;
  results: EmailResult[];
  totalSent: number;
  totalFailed: number;
  error?: string;
}

class EmailAPI {
  private async invoke<T>(path: string, body?: unknown): Promise<T> {
    const functionName = path ? `send-email/${path}` : 'send-email';

    const { data, error } = await supabase.functions.invoke(functionName, {
      body: body ?? undefined,
    });

    if (error) {
      // Edge function hata detayını çıkar
      let detail = error.message || 'Edge function error';
      try {
        if (error.context) {
          const errorBody = await error.context.json();
          detail = errorBody?.error || errorBody?.message || detail;
        }
      } catch {
        // context parse edilemezse devam et
      }
      console.error('Edge function error detail:', detail);
      throw new Error(detail);
    }

    return data as T;
  }

  async testConnection(): Promise<boolean> {
    try {
      const data = await this.invoke<{ success: boolean }>('health');
      return data.success === true;
    } catch (error: any) {
      console.error('❌ Edge function connection failed:', error.message);
      return false;
    }
  }

  async sendEmails(request: SendEmailRequest): Promise<EmailResponse> {
    try {
      const data = await this.invoke<EmailResponse>('', {
        recipients: request.recipients,
        subject: request.subject,
        html: request.html,
        text: request.text,
      });

      return {
        success: data.success,
        results: data.results || [],
        totalSent: data.totalSent || 0,
        totalFailed: data.totalFailed || 0,
        error: data.error,
      };
    } catch (error: any) {
      console.error('❌ Email API error:', error);
      throw error;
    }
  }

  async sendTestEmail(to: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const data = await this.invoke<{ success: boolean; messageId?: string }>('test', { to });
      return {
        success: data.success,
        messageId: data.messageId,
      };
    } catch (error: any) {
      console.error('❌ Test email failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export const emailAPI = new EmailAPI();
