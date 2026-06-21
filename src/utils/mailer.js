const nodemailer = require('nodemailer');
const dns = require('dns');

// Force IPv4 resolution (Fixes the ENETUNREACH IPv6 error on Render)
dns.setDefaultResultOrder('ipv4first');

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  family: 4,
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
    subject: 'Your OTP for Registration',
    text: `Your OTP is ${otp}. It is valid for 10 minutes.`,
  };
  await transporter.sendMail(mailOptions);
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
    subject: `Payment Receipt for ${itemDetails.title}`,
    text: `Your payment for ${itemDetails.title} was successful. \nPayment ID: ${paymentId}\nAmount: ₹${itemDetails.price}\n\nThank you for using our platform!`,
  };
  await transporter.sendMail(mailOptions);
};
