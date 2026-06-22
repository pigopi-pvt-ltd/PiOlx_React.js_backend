const { Resend } = require('resend');

// Initialize Resend
const resend = new Resend(process.env.RESEND_API_KEY);

// Log Configuration Status for Debugging
console.log('--- Resend Configuration Status ---');
console.log(`RESEND_API_KEY configured: ${!!process.env.RESEND_API_KEY}`);
console.log('-----------------------------------');

exports.sendOTP = async (email, otp) => {
  if (!process.env.RESEND_API_KEY) {
    console.log(`\n========================================`);
    console.log(`MOCK EMAIL SENT TO: ${email}`);
    console.log(`YOUR OTP IS: ${otp}`);
    console.log(`========================================\n`);
    return;
  }

  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
      to: email,
      subject: 'Pi-Olx: Your OTP for Registration',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0f172a; text-align: center;">Welcome to Pi-Olx!</h2>
          <p style="color: #334155; font-size: 16px;">Please use the following One-Time Password (OTP) to complete your registration:</p>
          <div style="background-color: #f8fafc; padding: 15px; text-align: center; border-radius: 6px; margin: 20px 0;">
            <strong style="font-size: 24px; letter-spacing: 4px; color: #3b82f6;">${otp}</strong>
          </div>
          <p style="color: #64748b; font-size: 14px; text-align: center;">This OTP is valid for 10 minutes. Do not share this code with anyone.</p>
        </div>
      `
    });

    if (error) {
      throw new Error(error.message);
    }

    console.log(`✅ OTP email successfully sent to ${email} | Response ID: ${data?.id}`);
  } catch (error) {
    console.error(`❌ Failed to send OTP email to ${email}. Full Error Details:`, error);
    throw new Error(`Failed to send email. Reason: ${error.message}`);
  }
};

exports.sendReceipt = async (email, itemDetails, paymentId) => {
  if (!process.env.RESEND_API_KEY) {
    console.log(`\n========================================`);
    console.log(`MOCK RECEIPT SENT TO: ${email}`);
    console.log(`PAYMENT ID: ${paymentId}`);
    console.log(`ITEM: ${itemDetails.title}`);
    console.log(`========================================\n`);
    return;
  }

  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
      to: email,
      subject: `Pi-Olx: Payment Receipt for ${itemDetails.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #16a34a; text-align: center;">Payment Successful!</h2>
          <p style="color: #334155; font-size: 16px;">Thank you for your purchase on Pi-Olx. Here are your receipt details:</p>
          
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #64748b;">Item</td>
              <td style="padding: 10px 0; font-weight: bold; text-align: right; color: #0f172a;">${itemDetails.title}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #64748b;">Amount Paid</td>
              <td style="padding: 10px 0; font-weight: bold; text-align: right; color: #0f172a;">₹${itemDetails.price}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 0; color: #64748b;">Payment ID</td>
              <td style="padding: 10px 0; text-align: right; font-family: monospace; color: #0f172a;">${paymentId}</td>
            </tr>
          </table>
          
          <p style="color: #64748b; font-size: 14px; text-align: center; margin-top: 30px;">Thank you for using Pi-Olx!</p>
        </div>
      `
    });

    if (error) {
      throw new Error(error.message);
    }

    console.log(`✅ Receipt email successfully sent to ${email} | Response ID: ${data?.id}`);
  } catch (error) {
    console.error(`❌ Failed to send receipt email to ${email}. Full Error Details:`, error);
  }
};
