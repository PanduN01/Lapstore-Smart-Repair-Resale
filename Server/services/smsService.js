// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const axios = require("axios"); // Standard top-level require, not lazy loading

const sendSMS = async (phone, message) => {
  try {
    console.log("SMS Service initialized - Header Auth");

    // If API key not set just log message
    if (!process.env.FAST2SMS_API_KEY) {
      console.log("⚠️ FAST2SMS_API_KEY not configured");
      console.log(`SMS to ${phone}: ${message}`);
      return;
    }

    await axios.post(
      "https://www.fast2sms.com/dev/bulkV2",
      {
        route: "q",
        message: message,
        language: "english",
        numbers: phone
      },
      {
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("SMS sent successfully");
  } catch (error) {
    console.error("SMS sending failed:", error.message);
  }
};

const sendOTP = (phone, otp) => sendSMS(phone, `Your LapStore OTP is: ${otp}. Valid for 5 minutes.`);

module.exports = { sendSMS, sendOTP };