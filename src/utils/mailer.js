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

exports.sendNewProductNotification = async (emails, itemDetails) => {
  if (!process.env.RESEND_API_KEY) {
    console.log(`\n========================================`);
    console.log(`MOCK NEW PRODUCT NOTIFICATION SENT TO: ${emails.length} users`);
    console.log(`ITEM: ${itemDetails.title}`);
    console.log(`========================================\n`);
    return;
  }

  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
      to: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev', // Sending to self
      bcc: emails, // Use BCC to not expose emails to each other
      subject: `Pi-Olx: New Product Listed - ${itemDetails.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0f172a; text-align: center;">New Product Listed!</h2>
          <p style="color: #334155; font-size: 16px;">A new product has just been listed on Pi-Olx:</p>
          
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #3b82f6;">${itemDetails.title}</h3>
            <p style="color: #64748b; margin-bottom: 5px;"><strong>Category:</strong> ${itemDetails.category}</p>
            <p style="color: #64748b; margin-bottom: 5px;"><strong>Price:</strong> ₹${itemDetails.price}</p>
            <p style="color: #64748b;">${itemDetails.description}</p>
          </div>
          
          <p style="color: #64748b; font-size: 14px; text-align: center;">Check it out on Pi-Olx before it's gone!</p>
        </div>
      `
    });

    if (error) {
      throw new Error(error.message);
    }

    console.log(`✅ New product notification sent successfully | Response ID: ${data?.id}`);
  } catch (error) {
    console.error(`❌ Failed to send new product notification. Full Error Details:`, error);
  }
};

exports.sendProductSoldNotification = async (adminEmails, itemDetails) => {
  if (!process.env.RESEND_API_KEY) {
    console.log(`\n========================================`);
    console.log(`MOCK PRODUCT SOLD NOTIFICATION SENT TO ADMINS: ${adminEmails.length}`);
    console.log(`ITEM: ${itemDetails.title}`);
    console.log(`========================================\n`);
    return;
  }

  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
      to: adminEmails,
      subject: `Pi-Olx Admin: Product Sold - ${itemDetails.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #ef4444; text-align: center;">Product Sold</h2>
          <p style="color: #334155; font-size: 16px;">The following product has been marked as sold on Pi-Olx:</p>
          
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #0f172a;">${itemDetails.title}</h3>
            <p style="color: #64748b; margin-bottom: 5px;"><strong>Product ID:</strong> ${itemDetails.id}</p>
            <p style="color: #64748b; margin-bottom: 5px;"><strong>Price:</strong> ₹${itemDetails.price}</p>
          </div>
        </div>
      `
    });

    if (error) {
      throw new Error(error.message);
    }

    console.log(`✅ Product sold notification sent to admins successfully | Response ID: ${data?.id}`);
  } catch (error) {
    console.error(`❌ Failed to send product sold notification to admins. Full Error Details:`, error);
  }
};
