import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

// IMPORTANT: Email domain configuration
// - For production: Change 'from' email to use your verified domain (e.g., 'noreply@yourdomain.com')
// - To verify domain: Go to https://resend.com/domains and add your domain
// - Current setup uses 'onboarding@resend.dev' which works for testing without domain verification

interface InvitationEmailData {
  recipientEmail: string;
  inviterName?: string;
  agencyName?: string;
  companyName?: string;
  personalMessage?: string;
  invitationToken: string;
}

export async function sendClientInvitationEmail(data: InvitationEmailData) {
  const {
    recipientEmail,
    inviterName,
    agencyName,
    companyName,
    personalMessage,
    invitationToken,
  } = data;

  // Create invitation URL
  const invitationUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/invite/client/${invitationToken}`;

  // Email subject
  const subject = agencyName 
    ? `You're invited to collaborate with ${agencyName}`
    : `You're invited to collaborate with ${inviterName || 'us'}`;

  // Email HTML content
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Client Invitation</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #2563eb; margin-bottom: 10px; }
          .content { background: #f9fafb; padding: 30px; border-radius: 8px; margin-bottom: 20px; }
          .button { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500; margin: 20px 0; }
          .button:hover { background: #1d4ed8; }
          .message { background: white; padding: 20px; border-radius: 6px; border-left: 4px solid #2563eb; margin: 20px 0; font-style: italic; }
          .footer { text-align: center; color: #6b7280; font-size: 14px; margin-top: 30px; }
          .expiry { color: #ef4444; font-weight: 500; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">OneClient</div>
          <h1>You're Invited!</h1>
        </div>
        
        <div class="content">
          <p>Hi there,</p>
          
          <p>
            <strong>${inviterName || 'Someone'}</strong>
            ${agencyName ? `from <strong>${agencyName}</strong>` : ''} 
            has invited you to collaborate on upcoming projects through OneClient.
          </p>
          
          ${personalMessage ? `
            <div class="message">
              "${personalMessage}"
            </div>
          ` : ''}
          
          ${companyName ? `<p>We're excited to work with <strong>${companyName}</strong>!</p>` : ''}
          
          <p>Click the button below to get started:</p>
          
          <div style="text-align: center;">
            <a href="${invitationUrl}" class="button">Accept Invitation & Get Started</a>
          </div>
          
          <p class="expiry">⏰ This invitation expires in 7 days.</p>
          
          <p>Looking forward to working together!</p>
        </div>
        
        <div class="footer">
          <p>Best regards,<br>The OneClient Team</p>
          <p>If you have any questions, please don't hesitate to reach out.</p>
        </div>
      </body>
    </html>
  `;

  // Plain text version
  const text = `
You're invited to collaborate with ${agencyName || inviterName || 'us'}!

Hi there,

${inviterName || 'Someone'} ${agencyName ? `from ${agencyName}` : ''} has invited you to collaborate on upcoming projects through OneClient.

${personalMessage ? `Personal message: "${personalMessage}"` : ''}

${companyName ? `We're excited to work with ${companyName}!` : ''}

Click this link to get started: ${invitationUrl}

This invitation expires in 7 days.

Looking forward to working together!

Best regards,
The OneClient Team
  `;

  try {
    const { data: emailData, error } = await resend.emails.send({
      from: 'OneClient <onboarding@resend.dev>', // Use Resend's test domain for now
      to: [recipientEmail],
      subject,
      html,
      text,
    });

    if (error) {
      console.error('Resend email error:', error);
      // Handle the error object properly - it might not have a message property
      const errorMessage = typeof error === 'object' && error !== null 
        ? (error as any).error || (error as any).message || JSON.stringify(error)
        : String(error);
      throw new Error(`Failed to send email: ${errorMessage}`);
    }

    return { success: true, emailId: emailData?.id };
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
}