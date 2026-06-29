import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

// ----- Paylaşım URL'leri -----

export const getEventShareUrl = (event: any): string =>
  `${window.location.origin}/events?event=${event.id}`;

export const getNewsShareUrl = (article: any): string =>
  `${window.location.origin}/news/${article.slug || article.id}`;

export const getBlogShareUrl = (post: { slug?: string; id?: string }): string =>
  `${window.location.origin}/blog/${post.slug || post.id}`;

// ----- Tarih biçimleme (admin panelinde girilen saat aynen korunur) -----

const formatEventDateTime = (dateString?: string): string => {
  if (!dateString) return '';
  try {
    const [datePart, timePart = ''] = String(dateString).split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    if (!year || !month || !day) return '';
    const formatted = format(new Date(year, month - 1, day), 'dd MMMM yyyy', { locale: tr });
    const time = timePart.slice(0, 5);
    return time ? `${formatted}, ${time}` : formatted;
  } catch {
    return '';
  }
};

const getEventLocationText = (event: any): string => {
  if (typeof event?.location === 'string') return event.location;
  if (event?.location?.address) return event.location.address;
  return '';
};

// ----- Hazır paylaşım metinleri -----

export const buildEventShareText = (event: any): string => {
  const lines: string[] = [`🎓 ${event.title}`];

  const dateText = formatEventDateTime(event.start_date);
  if (dateText) lines.push(`📅 ${dateText}`);

  const locationText = getEventLocationText(event);
  if (locationText) lines.push(`📍 ${locationText}`);

  lines.push('', `Kayıt ve detaylar: ${getEventShareUrl(event)}`);
  return lines.join('\n');
};

export const buildNewsShareText = (article: any): string => {
  const lines: string[] = [`📰 ${article.title}`];

  const summary = article.summary || article.excerpt;
  if (summary) lines.push('', String(summary).trim());

  lines.push('', `Devamını oku: ${getNewsShareUrl(article)}`);
  return lines.join('\n');
};

export const buildBlogShareText = (post: { title: string; summary?: string; slug?: string; id?: string }): string => {
  const lines: string[] = [`✍️ ${post.title}`];
  if (post.summary) lines.push('', post.summary.trim());
  lines.push('', `Devamını oku: ${getBlogShareUrl(post)}`);
  return lines.join('\n');
};

// ----- Platform paylaşım linkleri -----

export const getWhatsAppShareUrl = (text: string): string =>
  `https://wa.me/?text=${encodeURIComponent(text)}`;

// Not: paylaşım metni linki zaten içerdiğinden ayrıca url parametresi eklenmez (tekrarı önler)
export const getXShareUrl = (text: string): string =>
  `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;

export const getLinkedInShareUrl = (url: string): string =>
  `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
