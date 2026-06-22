const nodemailer = require('nodemailer');
const dns = require('dns');

// Force IPv4 resolution (Fixes the ENETUNREACH IPv6 error on Render)
dns.setDefaultResultOrder('ipv4first');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

exports.sendOTP = async (email, otp) => {
  if (!process.env.EMAIL_USER || process.env.EMAIL_USER.includes('your_email')) {
    console.log(`\n========================================`);
    console.log(`MOCK EMAIL SENT TO: ${email}`);
    console.log(`YOUR OTP IS: ${otp}`);
    console.log(`========================================\n`);
    return;
  }

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Pi-Olx: Your OTP for Registration',
    text: `Your OTP is ${otp}. It is valid for 10 minutes.`,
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
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ OTP email successfully sent to ${email}`);
  } catch (error) {
    console.error(`❌ Failed to send OTP email to ${email}:`, error);
    throw new Error('Failed to send email. Please check your email configuration.');
  }
};

exports.sendReceipt = async (email, itemDetails, paymentId) => {
  if (!process.env.EMAIL_USER || process.env.EMAIL_USER.includes('your_email')) {
    console.log(`\n========================================`);
    console.log(`MOCK RECEIPT SENT TO: ${email}`);
    console.log(`PAYMENT ID: ${paymentId}`);
    console.log(`ITEM: ${itemDetails.name}`);
    console.log(`========================================\n`);
    return;
  }

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: `Pi-Olx: Payment Receipt for ${itemDetails.title}`,
    text: `Your payment for ${itemDetails.title} was successful. \nPayment ID: ${paymentId}\nAmount: ₹${itemDetails.price}\n\nThank you for using our platform!`,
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
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Receipt email successfully sent to ${email}`);
  } catch (error) {
    console.error(`❌ Failed to send receipt email to ${email}:`, error);
  }
};
