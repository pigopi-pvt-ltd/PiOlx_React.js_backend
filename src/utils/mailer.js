const { Resend } = require('resend');

// Initialize Resend with your API key from Render Environment Variables
const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key');

exports.sendOTP = async (email, otp) => {
  // If no API key is provided, log to console for local testing
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY.includes('your_api_key')) {
    console.log(`\n========================================`);
    console.log(`MOCK EMAIL SENT TO: ${email}`);
    console.log(`YOUR OTP IS: ${otp}`);
    console.log(`========================================\n`);
    return;
  }
  
  try {
    const { data, error } = await resend.emails.send({
      from: 'Pi-Olx <onboarding@resend.dev>', // Resend sandbox requires this exact from address
      to: [email],
      subject: 'Your OTP for Registration',
      html: `<div style="font-family: Arial, sans-serif; padding: 20px;">
               <h2>Welcome to Pi-Olx!</h2>
               <p>Your OTP for registration is:</p>
               <h1 style="color: #4f46e5; letter-spacing: 5px;">${otp}</h1>
               <p>This code is valid for 10 minutes.</p>
             </div>`,
    });

    if (error) {
      console.error('Resend Error:', error);
      throw new Error(error.message);
    }
    
    console.log('OTP sent successfully via Resend:', data);
  } catch (error) {
    console.error('Error sending OTP via Resend:', error);
    throw error;
  }
};

exports.sendReceipt = async (email, itemDetails, paymentId) => {
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY.includes('your_api_key')) {
    console.log(`\n========================================`);
    console.log(`MOCK RECEIPT SENT TO: ${email}`);
    console.log(`PAYMENT ID: ${paymentId}`);
    console.log(`ITEM: ${itemDetails.title || itemDetails.name}`);
    console.log(`========================================\n`);
    return;
  }

  try {
    const { data, error } = await resend.emails.send({
      from: 'Pi-Olx <onboarding@resend.dev>',
      to: [email],
      subject: `Payment Receipt for ${itemDetails.title || itemDetails.name}`,
      html: `<div style="font-family: Arial, sans-serif; padding: 20px;">
               <h2>Thank you for your purchase!</h2>
               <p>Your payment for <strong>${itemDetails.title || itemDetails.name}</strong> was successful.</p>
               <p><strong>Payment ID:</strong> ${paymentId}</p>
               <p><strong>Amount:</strong> ₹${itemDetails.price}</p>
               <br/>
               <p>Thank you for using Pi-Olx!</p>
             </div>`,
    });

    if (error) {
      console.error('Resend Error:', error);
      throw new Error(error.message);
    }

    console.log('Receipt sent successfully via Resend:', data);
  } catch (error) {
    console.error('Error sending receipt via Resend:', error);
    throw error;
  }
};
