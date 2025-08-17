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
  personalMessage?: string;
  invitationToken: string;
}

interface TeamInvitationEmailData {
  recipientEmail: string;
  recipientName?: string;
  inviterName: string;
  agencyName: string;
  personalMessage?: string;
  invitationToken: string;
}

export async function sendClientInvitationEmail(data: InvitationEmailData) {
  const {
    recipientEmail,
    inviterName,
    agencyName,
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


Click this link to get started: ${invitationUrl}

This invitation expires in 7 days.

Looking forward to working together!

Best regards,
The OneClient Team
  `;

  try {
    const { data: emailData, error } = await resend.emails.send({
      from: 'OneClient <noreply@oneclient.live>',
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

export async function sendTeamInvitationEmail(data: TeamInvitationEmailData) {
  const {
    recipientEmail,
    recipientName,
    inviterName,
    agencyName,
    personalMessage,
    invitationToken,
  } = data;

  // Create invitation URL
  const invitationUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/invite/team/${invitationToken}`;

  // Email subject
  const subject = `Join ${agencyName} - Team Invitation`;

  // Email HTML content
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Team Invitation</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #2563eb; margin-bottom: 10px; }
          .content { background: #f9fafb; padding: 30px; border-radius: 8px; margin-bottom: 20px; }
          .button { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500; margin: 20px 0; }
          .button:hover { background: #1d4ed8; }
          .message { background: white; padding: 20px; border-radius: 6px; border-left: 4px solid #2563eb; margin: 20px 0; font-style: italic; }
          .footer { text-align: center; color: #6b7280; font-size: 14px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">OneClient</div>
          <p>Professional Team Collaboration</p>
        </div>
        
        <div class="content">
          <h2>You're invited to join ${agencyName}!</h2>
          
          <p>Hi ${recipientName || 'there'},</p>
          
          <p><strong>${inviterName}</strong> has invited you to join their team at <strong>${agencyName}</strong> on OneClient.</p>
          
          ${personalMessage ? `<div class="message">"${personalMessage}"</div>` : ''}
          
          <p>As a team member, you'll be able to:</p>
          <ul>
            <li>Collaborate on assigned projects</li>
            <li>Communicate with team members and clients</li>
            <li>Manage tasks and track progress</li>
            <li>Access project documents and deliverables</li>
          </ul>
          
          <div style="text-align: center;">
            <a href="${invitationUrl}" class="button">Join Team →</a>
          </div>
          
          <p><small>This invitation expires in 7 days. If you have any questions, please contact ${inviterName}.</small></p>
        </div>
        
        <div class="footer">
          <p>This invitation was sent through OneClient</p>
          <p>If you have any questions, please don't hesitate to reach out.</p>
        </div>
      </body>
    </html>
  `;

  // Plain text version
  const text = `
You're invited to join ${agencyName}!

Hi ${recipientName || 'there'},

${inviterName} has invited you to join their team at ${agencyName} on OneClient.

${personalMessage ? `Personal message: "${personalMessage}"` : ''}

As a team member, you'll be able to collaborate on projects, communicate with team members and clients, manage tasks, and access project documents.

Click this link to join the team: ${invitationUrl}

This invitation expires in 7 days.

Best regards,
The OneClient Team
  `;

  try {
    const { data: emailData, error } = await resend.emails.send({
      from: 'OneClient <noreply@oneclient.live>',
      to: [recipientEmail],
      subject,
      html,
      text,
    });

    if (error) {
      console.error('Resend team invitation email error:', error);
      const errorMessage = typeof error === 'object' && error !== null 
        ? (error as any).error || (error as any).message || JSON.stringify(error)
        : String(error);
      throw new Error(`Failed to send team invitation email: ${errorMessage}`);
    }

    return { success: true, emailId: emailData?.id };
  } catch (error) {
    console.error('Team invitation email sending failed:', error);
    throw error;
  }
}