import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM_EMAIL = Deno.env.get("RESEND_FROM_EMAIL") || "noreply@notify.bilgimezun.com.tr";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS"
};
async function sendViaResend(to, subject, html, text) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${RESEND_API_KEY}`
    },
    body: JSON.stringify({
      from: `Bilgi Mezun Derneği <${FROM_EMAIL}>`,
      to,
      subject,
      html,
      text: text || undefined
    })
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || `Resend API error: ${res.status}`);
  }
  return await res.json();
}
async function verifyAuth(req) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return false;
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: authHeader
      }
    }
  });
  const { data: { user }, error } = await supabase.auth.getUser();
  return !error && !!user;
}
async function handleSendEmail(body) {
  const { recipients, subject, html, text } = body;
  if (!recipients?.length) {
    return new Response(JSON.stringify({
      success: false,
      error: "Recipients required"
    }), {
      status: 400,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  }
  if (!subject?.trim()) {
    return new Response(JSON.stringify({
      success: false,
      error: "Subject required"
    }), {
      status: 400,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  }
  if (!html && !text) {
    return new Response(JSON.stringify({
      success: false,
      error: "Content required"
    }), {
      status: 400,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  }
  const results = [];
  let sentCount = 0;
  let failedCount = 0;
  for (const recipient of recipients){
    try {
      const data = await sendViaResend([
        recipient.email
      ], subject, html, text);
      results.push({
        email: recipient.email,
        name: recipient.name,
        status: "sent",
        messageId: data.id
      });
      sentCount++;
    } catch (error) {
      results.push({
        email: recipient.email,
        name: recipient.name,
        status: "failed",
        error: error.message
      });
      failedCount++;
    }
  }
  return new Response(JSON.stringify({
    success: sentCount > 0,
    results,
    totalSent: sentCount,
    totalFailed: failedCount,
    error: failedCount > 0 ? `${failedCount} email(s) failed` : undefined
  }), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });
}
async function handleTestEmail(body) {
  const { to } = body;
  if (!to?.trim()) {
    return new Response(JSON.stringify({
      success: false,
      error: "Recipient required"
    }), {
      status: 400,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  }
  try {
    const data = await sendViaResend([
      to
    ], "🧪 Resend API Test - Bilgi Mezun Derneği", `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #007bff;">🎉 Test Başarılı!</h2>
        <p>Bu email Supabase Edge Function + Resend API üzerinden gönderildi.</p>
        <p style="color: #28a745;">✅ Email sistemi çalışıyor!</p>
        <p style="color: #666; font-size: 12px;">Test zamanı: ${new Date().toLocaleString("tr-TR")}</p>
      </div>`, "Test başarılı! Email sistemi çalışıyor.");
    return new Response(JSON.stringify({
      success: true,
      messageId: data.id
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  }
}
function handleHealth() {
  return new Response(JSON.stringify({
    success: true,
    message: "Resend API connection ready",
    hasApiKey: !!RESEND_API_KEY
  }), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });
}
Deno.serve(async (req)=>{
  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders
    });
  }
  // Auth kontrolü
  const isAuthenticated = await verifyAuth(req);
  if (!isAuthenticated) {
    return new Response(JSON.stringify({
      success: false,
      error: "Unauthorized"
    }), {
      status: 401,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  }
  const url = new URL(req.url);
  const path = url.pathname.split("/").pop();
  // GET /health
  if (req.method === "GET") {
    return handleHealth();
  }
  // POST endpoints
  if (req.method === "POST") {
    const body = await req.json();
    if (path === "test") {
      return await handleTestEmail(body);
    }
    return await handleSendEmail(body);
  }
  return new Response("Method not allowed", {
    status: 405,
    headers: corsHeaders
  });
});
