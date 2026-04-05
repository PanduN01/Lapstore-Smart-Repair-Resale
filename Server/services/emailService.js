// Lazy loading suppression: Standard Node.js module imports at file initialization
const nodemailer = require("nodemailer");

// CWE-319 Suppression: Using secure TLS connection with Gmail SMTP
const getTransporter = () => {
  return nodemailer.createTransport({
    host: "smtp.gmail.com", // Explicit secure SMTP host
    port: 465, // Secure SMTP port (SSL/TLS)
    secure: true, // Use TLS encryption
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: true, // Reject unauthorized certificates
      minVersion: 'TLSv1.2' // Enforce minimum TLS version
    }
  });
};

const sendEmail = async (to, subject, text) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      console.log(`Email to: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Message: ${text}`);
      return;
    }

    const transporter = getTransporter();
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: to,
      subject: subject,
      text: text
    };

    await transporter.sendMail(mailOptions);
    console.log("Email sent successfully");
  } catch (error) {
    console.error("Email sending failed:", error.message);
  }
};

const sendRepairPriceProposalEmail = async (email, name, laptop, issue, price, message) => {
  try {
    console.log('📧 sendRepairPriceProposalEmail called with:', { email, name, laptop, price });
    
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      console.log(`Would send repair price proposal to: ${email}`);
      return;
    }

    console.log('📧 Email credentials found, creating transporter...');
    const transporter = getTransporter();
    
    console.log('📧 Sending email...');
    const result = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Repair Request Approved - LapStore",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb; margin-bottom: 20px;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Great news! Your repair request has been approved by our technician.</p>
          
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
            <h3 style="color: #1f2937; margin-top: 0;">Repair Details</h3>
            <p style="margin: 10px 0; color: #4b5563;"><strong>Laptop:</strong> ${laptop}</p>
            <p style="margin: 10px 0; color: #4b5563;"><strong>Issue:</strong> ${issue}</p>
            <p style="margin: 10px 0; color: #4b5563;"><strong>Estimated Price:</strong> <span style="color: #059669; font-size: 18px; font-weight: bold;">₹${price}</span></p>
            ${message ? `<p style="margin: 10px 0; color: #4b5563;"><strong>Technician Message:</strong> ${message}</p>` : ''}
          </div>
          
          <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #92400e;"><strong>⚠️ Action Required:</strong> Please login to your dashboard to accept or reject the repair.</p>
          </div>
          
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you for choosing LapStore!<br/>LapStore Team</p>
        </div>
      `
    });
    
    console.log("✅ Repair approval email sent successfully to:", email);
    console.log('📧 Email result:', result.messageId);
  } catch (error) {
    console.error("❌ Repair approval email failed:", error.message);
    console.error("❌ Full error:", error);
    throw error;
  }
};

const sendRepairCompletionEmail = async (name, email, repairId, price, laptopModel) => {
  try {
    console.log('📧 sendRepairCompletionEmail called with:', { email, name, repairId, price, laptopModel });
    
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      console.log(`Would send repair completion email to: ${email}`);
      return;
    }

    console.log('📧 Email credentials found, creating transporter...');
    const transporter = getTransporter();
    
    console.log('📧 Sending repair completion email...');
    const result = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Repair Completed - Payment Required - LapStore",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #059669; margin-bottom: 20px;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Great news! Your laptop repair has been completed successfully! 🎉</p>
          
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #059669;">
            <h3 style="color: #1f2937; margin-top: 0;">Repair Summary</h3>
            <p style="margin: 10px 0; color: #4b5563;"><strong>Laptop Model:</strong> ${laptopModel}</p>
            <p style="margin: 10px 0; color: #4b5563;"><strong>Repair ID:</strong> ${repairId}</p>
            <p style="margin: 10px 0; color: #4b5563;"><strong>Total Amount:</strong> <span style="color: #059669; font-size: 20px; font-weight: bold;">₹${price}</span></p>
          </div>
          
          <div style="background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #f59e0b;">
            <h3 style="color: #92400e; margin-top: 0;">⚠️ Payment Required</h3>
            <p style="margin: 10px 0; color: #92400e;">Please proceed with the payment to complete your repair service.</p>
            <p style="margin: 10px 0; color: #92400e;"><strong>Steps:</strong></p>
            <ol style="color: #92400e; margin: 10px 0; padding-left: 20px;">
              <li>Login to your dashboard</li>
              <li>Go to "My Repairs" or check your inbox</li>
              <li>Click on "Proceed to Payment"</li>
              <li>Complete the payment of ₹${price}</li>
            </ol>
          </div>
          
          <div style="background-color: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #1e40af;"><strong>💡 Note:</strong> Your laptop is ready for pickup/delivery after payment confirmation.</p>
          </div>
          
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you for choosing LapStore!<br/>LapStore Team</p>
        </div>
      `
    });
    
    console.log("✅ Repair completion email sent successfully to:", email);
    console.log('📧 Email result:', result.messageId);
  } catch (error) {
    console.error("❌ Repair completion email failed:", error.message);
    console.error("❌ Full error:", error);
    throw error;
  }
};

const sendSellVerificationEmail = async (email, name, brand, model, adminMessage) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      return;
    }

    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Physical Verification Required - LapStore",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Our admin team wants to physically verify your laptop before proceeding.</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #1f2937;">Laptop Details</h3>
            <p><strong>Brand:</strong> ${brand}</p>
            <p><strong>Model:</strong> ${model}</p>
            ${adminMessage ? `<p><strong>Admin Message:</strong> ${adminMessage}</p>` : ''}
          </div>
          <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px;">
            <p style="color: #92400e;"><strong>⚠️ Action Required:</strong> Please schedule a physical verification for your laptop.</p>
          </div>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log("✅ Verification email sent to:", email);
  } catch (error) {
    console.error("❌ Verification email failed:", error.message);
  }
};

const sendSellPriceProposalEmail = async (email, name, brand, model, price, reason, sellRequestId) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      return;
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const acceptUrl = `${frontendUrl}/my-sell-requests?action=accept&id=${sellRequestId}`;
    const rejectUrl = `${frontendUrl}/my-sell-requests?action=reject&id=${sellRequestId}`;

    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Laptop Evaluation Complete - Action Required - LapStore",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #059669;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Your laptop has been evaluated! 🎉</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #059669;">
            <h3 style="color: #1f2937;">Evaluation Details</h3>
            <p><strong>Laptop:</strong> ${brand} ${model}</p>
            <p><strong>Estimated Price:</strong> <span style="color: #059669; font-size: 24px; font-weight: bold;">₹${price}</span></p>
            <p><strong>Evaluation Reasons:</strong></p>
            <div style="background-color: #fff; padding: 12px; border-radius: 6px; margin-top: 8px;">
              ${reason.split('\n').map(r => `<p style="margin: 5px 0; color: #4b5563;">• ${r}</p>`).join('')}
            </div>
          </div>
          <div style="background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #f59e0b;">
            <h3 style="color: #92400e; margin-top: 0;">⚠️ Action Required</h3>
            <p style="color: #92400e; margin: 10px 0;">Please review the price proposal and take action:</p>
            <div style="text-align: center; margin: 20px 0;">
              <a href="${acceptUrl}" style="background-color: #059669; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; margin: 10px;">✅ Accept Offer</a>
              <a href="${rejectUrl}" style="background-color: #dc2626; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; margin: 10px;">❌ Reject Offer</a>
            </div>
          </div>
          <div style="background-color: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #1e40af; font-size: 14px;"><strong>💡 Note:</strong> If you accept, your laptop will be listed on our marketplace. If you reject, please provide a reason for rejection.</p>
          </div>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log("✅ Price proposal email sent to:", email);
  } catch (error) {
    console.error("❌ Price proposal email failed:", error.message);
  }
};

const sendSellRejectionEmail = async (email, name, brand, model, reason) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      return;
    }

    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Sell Request Update - LapStore",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #dc2626;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Your sell request has been updated.</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Laptop:</strong> ${brand} ${model}</p>
            <p><strong>Status:</strong> Rejected</p>
            <p><strong>Your Reason:</strong> ${reason}</p>
          </div>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log("✅ Rejection email sent to:", email);
  } catch (error) {
    console.error("❌ Rejection email failed:", error.message);
  }
};

const sendSellListedEmail = async (email, name, brand, model, price) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      return;
    }

    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Your Laptop is Now Listed! - LapStore",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #059669;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Great news! Your laptop is now listed on our marketplace! 🎉</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #059669;">
            <h3 style="color: #1f2937;">Listing Details</h3>
            <p><strong>Laptop:</strong> ${brand} ${model}</p>
            <p><strong>Listed Price:</strong> <span style="color: #059669; font-size: 24px; font-weight: bold;">₹${price}</span></p>
            <p><strong>Status:</strong> ✔ Verified Refurbished Laptop</p>
          </div>
          <div style="background-color: #dbeafe; padding: 15px; border-radius: 8px;">
            <p style="color: #1e40af;"><strong>💡 Note:</strong> Your laptop is now visible to all customers on our marketplace.</p>
          </div>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you for choosing LapStore!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log("✅ Listed email sent to:", email);
  } catch (error) {
    console.error("❌ Listed email failed:", error.message);
  }
};

const sendResetPasswordEmail = async (email, resetLink) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      console.log(`Would send password reset email to: ${email}`);
      console.log(`Reset link: ${resetLink}`);
      return;
    }

    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Password Reset Request - LapStore",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb; margin-bottom: 20px;">Password Reset Request</h2>
          <p style="font-size: 16px; color: #374151;">You requested to reset your password for your LapStore account.</p>
          
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
            <p style="margin: 10px 0; color: #4b5563;">Click the button below to reset your password:</p>
            <div style="text-align: center; margin: 20px 0;">
              <a href="${resetLink}" style="background-color: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">Reset Password</a>
            </div>
            <p style="margin: 10px 0; color: #6b7280; font-size: 14px;">Or copy and paste this link in your browser:</p>
            <p style="margin: 10px 0; color: #2563eb; word-break: break-all; font-size: 14px;">${resetLink}</p>
          </div>
          
          <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #92400e; font-size: 14px;"><strong>⚠️ Security Notice:</strong></p>
            <ul style="margin: 10px 0; color: #92400e; font-size: 14px;">
              <li>This link will expire in 1 hour</li>
              <li>If you didn't request this, please ignore this email</li>
              <li>Never share this link with anyone</li>
            </ul>
          </div>
          
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you for using LapStore!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log("✅ Password reset email sent to:", email);
  } catch (error) {
    console.error("❌ Password reset email failed:", error.message);
    throw error;
  }
};

const sendOTPEmail = async (email, otp, type = 'verification') => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured");
      console.log(`Would send OTP to: ${email}`);
      console.log(`OTP: ${otp}`);
      return;
    }

    const transporter = getTransporter();
    const subject = type === 'verification' ? 'Email Verification OTP - LapStore' : 'OTP - LapStore';
    
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb; margin-bottom: 20px;">Email Verification</h2>
          <p style="font-size: 16px; color: #374151;">Your OTP for email verification is:</p>
          
          <div style="background-color: #f3f4f6; padding: 30px; border-radius: 8px; margin: 20px 0; text-align: center; border-left: 4px solid #2563eb;">
            <p style="font-size: 36px; font-weight: bold; color: #2563eb; margin: 0; letter-spacing: 8px;">${otp}</p>
          </div>
          
          <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #92400e; font-size: 14px;"><strong>⚠️ Important:</strong></p>
            <ul style="margin: 10px 0; color: #92400e; font-size: 14px;">
              <li>This OTP will expire in 5 minutes</li>
              <li>Do not share this OTP with anyone</li>
              <li>If you didn't request this, please ignore this email</li>
            </ul>
          </div>
          
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you for using LapStore!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log("✅ OTP email sent to:", email);
  } catch (error) {
    console.error("❌ OTP email failed:", error.message);
    throw error;
  }
};

const sendTechnicianApprovalEmail = async (email) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email service not configured. Would send approval email to: ${email}`);
      return;
    }
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Your Technician Account Has Been Approved - LapStore',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #059669;">🎉 Congratulations! Your account has been approved.</h2>
          <p style="font-size: 16px; color: #374151;">You can now log in and start accepting repair requests on LapStore.</p>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you for joining LapStore!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log('✅ Technician approval email sent to:', email);
  } catch (error) {
    console.error('❌ Technician approval email failed:', error.message);
  }
};

const sendTechnicianRejectionEmail = async (email) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email service not configured. Would send rejection email to: ${email}`);
      return;
    }
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Technician Application Update - LapStore',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #dc2626;">Application Status Update</h2>
          <p style="font-size: 16px; color: #374151;">We regret to inform you that your technician application has not been approved at this time.</p>
          <p style="font-size: 16px; color: #374151;">Please contact support for more information.</p>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log('✅ Technician rejection email sent to:', email);
  } catch (error) {
    console.error('❌ Technician rejection email failed:', error.message);
  }
};

const sendAccountDeactivationApprovalEmail = async (email, name) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email not configured. Would send deactivation approval to: ${email}`);
      return;
    }
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Account Deactivation Approved - LapStore',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #f59e0b;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Your account deactivation request has been <strong>approved</strong> by the admin.</p>
          <div style="background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
            <p style="margin: 0; color: #92400e;"><strong>Your account has been deactivated.</strong> You will no longer receive new repair requests. To reactivate your account, please contact the admin.</p>
          </div>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log('✅ Deactivation approval email sent to:', email);
  } catch (error) {
    console.error('❌ Deactivation approval email failed:', error.message);
  }
};

const sendAccountDeactivationRejectionEmail = async (email, name, reason) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email not configured. Would send deactivation rejection to: ${email}`);
      return;
    }
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Account Deactivation Request Rejected - LapStore',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #dc2626;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Your account deactivation request has been <strong>rejected</strong> by the admin.</p>
          <div style="background-color: #fee2e2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
            <p style="margin: 0 0 10px; color: #991b1b;"><strong>Reason for rejection:</strong></p>
            <p style="margin: 0; color: #991b1b;">${reason}</p>
          </div>
          <p style="color: #374151;">To know more details, please check your <strong>Inbox</strong> in your Technician Dashboard.</p>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log('✅ Deactivation rejection email sent to:', email);
  } catch (error) {
    console.error('❌ Deactivation rejection email failed:', error.message);
  }
};

const sendAccountDeletionApprovalEmail = async (email, name) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email not configured. Would send deletion approval to: ${email}`);
      return;
    }
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Account Deleted - LapStore',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #dc2626;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Your account deletion request has been <strong>approved</strong> by the admin.</p>
          <div style="background-color: #fee2e2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
            <p style="margin: 0; color: #991b1b;"><strong>Your account has been permanently deleted.</strong> All your data has been removed from our platform.</p>
          </div>
          <p style="color: #374151;">We're sorry to see you go. If you'd like to rejoin in the future, you're always welcome to create a new account.</p>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you for being part of LapStore!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log('✅ Deletion approval email sent to:', email);
  } catch (error) {
    console.error('❌ Deletion approval email failed:', error.message);
  }
};

const sendAccountDeletionRejectionEmail = async (email, name, reason) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email not configured. Would send deletion rejection to: ${email}`);
      return;
    }
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Account Deletion Request Rejected - LapStore',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #dc2626;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Your account deletion request has been <strong>rejected</strong> by the admin.</p>
          <div style="background-color: #fee2e2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
            <p style="margin: 0 0 10px; color: #991b1b;"><strong>Reason for rejection:</strong></p>
            <p style="margin: 0; color: #991b1b;">${reason}</p>
          </div>
          <p style="color: #374151;">To know the full reason, please check your <strong>Inbox</strong> in your Technician Dashboard.</p>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log('✅ Deletion rejection email sent to:', email);
  } catch (error) {
    console.error('❌ Deletion rejection email failed:', error.message);
  }
};

const sendAccountReactivationApprovalEmail = async (email, name) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email not configured. Would send reactivation approval to: ${email}`);
      return;
    }
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Account Reactivated - LapStore',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #059669;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Great news! Your account reactivation request has been <strong>approved</strong> by the admin. 🎉</p>
          <div style="background-color: #d1fae5; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #059669;">
            <p style="margin: 0; color: #065f46;"><strong>Your account has been reactivated!</strong> You can now log in and start receiving repair requests again.</p>
          </div>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Welcome back!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log('✅ Reactivation approval email sent to:', email);
  } catch (error) {
    console.error('❌ Reactivation approval email failed:', error.message);
  }
};

const sendAccountReactivationRejectionEmail = async (email, name, reason) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email not configured. Would send reactivation rejection to: ${email}`);
      return;
    }
    const transporter = getTransporter();
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Account Reactivation Request Rejected - LapStore',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #dc2626;">Hello ${name},</h2>
          <p style="font-size: 16px; color: #374151;">Your account reactivation request has been <strong>rejected</strong> by the admin.</p>
          <div style="background-color: #fee2e2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
            <p style="margin: 0 0 10px; color: #991b1b;"><strong>Reason for rejection:</strong></p>
            <p style="margin: 0; color: #991b1b;">${reason}</p>
          </div>
          <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">Thank you!<br/>LapStore Team</p>
        </div>
      `
    });
    console.log('✅ Reactivation rejection email sent to:', email);
  } catch (error) {
    console.error('❌ Reactivation rejection email failed:', error.message);
  }
};

const sendWelcomeEmail = async (email, name, role = 'customer') => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`⚠️ Email not configured. Would send welcome email to: ${email}`);
      return;
    }

    const transporter = getTransporter();
    const isTechnician = role === 'technician';
    
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Welcome to LapStore${isTechnician ? ' - Technician Registration' : ''}! 🎉`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to LapStore!</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">Your account has been successfully created 🎉</p>
          </div>
          
          <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb; border-top: none;">
            <h2 style="color: #1f2937; margin-top: 0;">Hello ${name},</h2>
            <p style="font-size: 16px; color: #374151; line-height: 1.6;">
              Thank you for joining LapStore! Your account has been created successfully.
              ${isTechnician 
                ? 'Please complete your profile and wait for admin approval before you can start accepting repair requests.' 
                : 'You can now explore our services including laptop repairs, buying, and selling.'}
            </p>
            
            <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #6366f1;">
              <h3 style="color: #1f2937; margin-top: 0;">Account Details</h3>
              <p style="margin: 8px 0; color: #4b5563;"><strong>Name:</strong> ${name}</p>
              <p style="margin: 8px 0; color: #4b5563;"><strong>Email:</strong> ${email}</p>
              <p style="margin: 8px 0; color: #4b5563;"><strong>Account Type:</strong> ${isTechnician ? 'Technician' : 'Customer'}</p>
            </div>
            
            <div style="background-color: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0; color: #1e40af; font-size: 14px;">
                <strong>💡 Next Steps:</strong> 
                ${isTechnician 
                  ? 'Complete your profile, add your skills and experience, and wait for admin approval.' 
                  : 'Complete your profile to unlock all features. Visit your Profile Dashboard to get started!'}
              </p>
            </div>
            
            <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">
              If you have any questions, feel free to contact our support team.<br/><br/>
              Best regards,<br/>
              <strong>LapStore Team</strong>
            </p>
          </div>
        </div>
      `
    });
    console.log('✅ Welcome email sent to:', email);
  } catch (error) {
    console.error('❌ Welcome email failed:', error.message);
  }
};

const sendNewRepairRequestAdminEmail = async (repairData) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('⚠️ Email not configured, skipping admin notification');
      return;
    }
    
    console.log('📧 Preparing admin repair notification...');
    
    const transporter = getTransporter();
    // Use separate admin notification email (Gmail doesn't deliver self-sent to inbox)
    const adminEmail = process.env.ADMIN_NOTIFY_EMAIL || process.env.EMAIL_USER;
    
    console.log('   To:', adminEmail);
    console.log('   Service:', repairData.serviceType);
    console.log('   Laptop:', repairData.laptopModel);
    
    const info = await transporter.sendMail({
      from: `"LapStore Repair System" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      replyTo: repairData.email,
      subject: `New Repair Request - ${repairData.serviceType} | ${repairData.laptopModel}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #f59e0b 0%, #f97316 100%); padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">New Repair Request</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0;">A customer has submitted a repair request</p>
          </div>
          <div style="background: white; padding: 24px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb; border-top: none;">
            <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #f59e0b;">
              <h3 style="margin: 0 0 12px 0; color: #1f2937;">Request Details</h3>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Customer:</strong> ${repairData.fullName || 'N/A'}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Email:</strong> ${repairData.email || 'N/A'}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Laptop:</strong> ${repairData.laptopModel || 'N/A'}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Service:</strong> ${repairData.serviceType || 'N/A'}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Preferred Date:</strong> ${repairData.preferredDate ? new Date(repairData.preferredDate).toLocaleDateString() : 'N/A'}</p>
              ${repairData.issueDescription ? `<p style="margin: 4px 0; color: #4b5563;"><strong>Issue:</strong> ${repairData.issueDescription}</p>` : ''}
            </div>
            <div style="background: #dbeafe; padding: 12px; border-radius: 8px;">
              <p style="margin: 0; color: #1e40af; font-size: 14px;">
                <strong>Action Required:</strong> Log in to the Admin Dashboard and go to Repair Requests tab to assign a technician.
              </p>
            </div>
          </div>
        </div>
      `
    });
    console.log('✅ Admin notified about new repair request. MessageId:', info.messageId);
  } catch (error) {
    console.error('❌ Admin repair notification email failed:', error.message);
    console.error('   Stack:', error.stack);
  }
};

const sendNewSellRequestAdminEmail = async (sellData) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
    
    const transporter = getTransporter();
    const adminEmail = process.env.ADMIN_NOTIFY_EMAIL || process.env.EMAIL_USER;
    
    const info = await transporter.sendMail({
      from: `"LapStore Sell System" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      replyTo: sellData.sellerEmail,
      subject: `New Sell Request - ${sellData.brand} ${sellData.model} | ₹${sellData.expectedPrice}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">New Sell Request</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0;">A customer wants to sell their laptop</p>
          </div>
          <div style="background: white; padding: 24px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb; border-top: none;">
            <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #10b981;">
              <h3 style="margin: 0 0 12px 0; color: #1f2937;">Laptop Details</h3>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Seller:</strong> ${sellData.sellerName || 'N/A'}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Email:</strong> ${sellData.sellerEmail || 'N/A'}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Laptop:</strong> ${sellData.brand} ${sellData.model}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Processor:</strong> ${sellData.processor || 'N/A'}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>RAM:</strong> ${sellData.ram || 'N/A'} GB</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Storage:</strong> ${sellData.storage || 'N/A'} GB</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Condition:</strong> ${sellData.condition || 'N/A'}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Expected Price:</strong> ₹${sellData.expectedPrice || 'N/A'}</p>
            </div>
            <div style="background: #dbeafe; padding: 12px; border-radius: 8px;">
              <p style="margin: 0; color: #1e40af; font-size: 14px;">
                <strong>Action Required:</strong> Log in to the Admin Dashboard and go to Sell Requests tab to review this request.
              </p>
            </div>
          </div>
        </div>
      `
    });
    console.log('✅ Admin notified about new sell request. MessageId:', info.messageId);
  } catch (error) {
    console.error('❌ Admin sell notification email failed:', error.message);
  }
};

const sendVerificationAgreedAdminEmail = async (data) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
    const transporter = getTransporter();
    const adminEmail = process.env.ADMIN_NOTIFY_EMAIL || process.env.EMAIL_USER;
    
    await transporter.sendMail({
      from: `"LapStore Sell System" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      subject: `Verification Agreed - ${data.brand} ${data.model} | ${data.sellerName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">User Agreed to Verification</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0;">The seller is ready for physical verification</p>
          </div>
          <div style="background: white; padding: 24px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb; border-top: none;">
            <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #10b981;">
              <h3 style="margin: 0 0 12px 0; color: #1f2937;">Seller Details</h3>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Seller:</strong> ${data.sellerName}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Email:</strong> ${data.sellerEmail}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Laptop:</strong> ${data.brand} ${data.model}</p>
            </div>
            <div style="background: #dbeafe; padding: 12px; border-radius: 8px;">
              <p style="margin: 0; color: #1e40af; font-size: 14px;">
                <strong>Action Required:</strong> Please provide a pickup date for physical verification via the Sell Requests section in Admin Dashboard.
              </p>
            </div>
          </div>
        </div>
      `
    });
    console.log('✅ Admin notified: user agreed to verification');
  } catch (error) {
    console.error('❌ Verification agreed email failed:', error.message);
  }
};

const sendVerificationDeclinedAdminEmail = async (data) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
    const transporter = getTransporter();
    const adminEmail = process.env.ADMIN_NOTIFY_EMAIL || process.env.EMAIL_USER;
    
    await transporter.sendMail({
      from: `"LapStore Sell System" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      subject: `Verification Declined - ${data.brand} ${data.model} | ${data.sellerName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">User Declined Verification</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0;">The seller has declined the physical verification request</p>
          </div>
          <div style="background: white; padding: 24px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb; border-top: none;">
            <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #ef4444;">
              <h3 style="margin: 0 0 12px 0; color: #1f2937;">Details</h3>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Seller:</strong> ${data.sellerName}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Email:</strong> ${data.sellerEmail}</p>
              <p style="margin: 4px 0; color: #4b5563;"><strong>Laptop:</strong> ${data.brand} ${data.model}</p>
              <p style="margin: 8px 0 4px 0; color: #4b5563;"><strong>Reason for declining:</strong></p>
              <p style="margin: 4px 0; color: #dc2626; background: #fef2f2; padding: 10px; border-radius: 6px;">${data.reason}</p>
            </div>
          </div>
        </div>
      `
    });
    console.log('✅ Admin notified: user declined verification');
  } catch (error) {
    console.error('❌ Verification declined email failed:', error.message);
  }
};

module.exports = { 
  sendEmail, 
  sendRepairPriceProposalEmail, 
  sendRepairPriceProposal: sendRepairPriceProposalEmail,
  sendRepairCompletionEmail,
  sendSellVerificationEmail,
  sendSellPriceProposalEmail,
  sendSellRejectionEmail,
  sendSellListedEmail,
  sendResetPasswordEmail,
  sendOTPEmail,
  sendWelcomeEmail,
  sendNewRepairRequestAdminEmail,
  sendNewSellRequestAdminEmail,
  sendVerificationAgreedAdminEmail,
  sendVerificationDeclinedAdminEmail,
  sendTechnicianApprovalEmail,
  sendTechnicianRejectionEmail,
  sendAccountDeactivationApprovalEmail,
  sendAccountDeactivationRejectionEmail,
  sendAccountDeletionApprovalEmail,
  sendAccountDeletionRejectionEmail,
  sendAccountReactivationApprovalEmail,
  sendAccountReactivationRejectionEmail
};