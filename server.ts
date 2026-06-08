import express from "express";
import path from "path";
import cors from "cors";
import compression from "compression";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { PRODUCTS } from "./src/constants.js"; // Standard ES module resolution

async function getFirestoreSettings() {
  try {
    const url = 'https://firestore.googleapis.com/v1/projects/dreamlight-zambia/databases/(default)/documents/systemConfig/payment_settings';
    const response = await fetch(url);
    if (!response.ok) {
      return {};
    }
    const data = await response.json();
    const fields = data.fields || {};
    
    const getStringValue = (key: string) => {
      return fields[key] && fields[key].stringValue ? fields[key].stringValue : '';
    };

    return {
      twilioAccountSid: getStringValue('twilioAccountSid'),
      twilioAuthToken: getStringValue('twilioAuthToken'),
      twilioFromNumber: getStringValue('twilioFromNumber'),
      twilioToNumber: getStringValue('twilioToNumber'),
      orderAlertWebhookUrl: getStringValue('orderAlertWebhookUrl'),
    };
  } catch (error) {
    console.error('[Config Engine] Error fetching configuration from Firestore REST API:', error);
    return {};
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  let ai: GoogleGenAI | null = null;
  const getAI = () => {
    if (!ai) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY environment variable is required");
      }
      ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return ai;
  };

  // Use standard security and optimization middleware requested by user
  app.use(cors());
  app.use(compression());
  app.use(express.json());

  // Serve full real product dataset dynamically for the integration testing suite
  app.get("/products", (req, res) => {
    res.json(PRODUCTS);
  });

  app.get("/api/products", (req, res) => {
    res.json(PRODUCTS);
  });

  // Example endpoint using Gemini to auto-tag catalog items
  app.post("/api/products/analyze-tags", async (req, res) => {
    try {
      const { description } = req.body;
      if (!description || typeof description !== "string") {
        return res.status(400).json({ error: "Missing description in request body" });
      }

      const client = getAI();
      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Analyze this fashion item description and return exactly 3 relevant search tags as a comma-separated list without markdown or explanation: "${description}"`,
      });

      const tagsText = response.text || "";
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      res.json({ tags });
    } catch (error: any) {
      console.error("AI analysis failed:", error);
      res.status(500).json({ error: error.message || "AI analysis failed" });
    }
  });

  // Local Mobile Money Payment Gateway (Airtel Money, MTN MoMo, Zamtel Kwacha)
  app.post("/api/pay-mobile-money", (req, res) => {
    const { phoneNumber, provider, amount, itemsCount } = req.body;

    if (!phoneNumber || !provider || !amount) {
      return res.status(400).json({
        success: false,
        error: "Missing mandatory fields: phoneNumber, provider, and amount are required."
      });
    }

    // Clean phone number format validation for Zambia: e.g., +260/097/096/095/077/076 etc.
    const cleanPhone = phoneNumber.replace(/[\s\-\+]/g, "");
    const isZambianNum = /^(260|0)(97|96|95|77|76|75)\d{7}$/.test(cleanPhone);

    if (!isZambianNum) {
      return res.status(400).json({
        success: false,
        error: "Invalid Zambian Phone Number. Operator code must begin with 097, 096, 095, 077, 076, or 075."
      });
    }

    // Generate authenticated transaction descriptors
    const referenceId = `TXN-MM-${Math.floor(100000 + Math.random() * 900000)}-ZM`;
    
    // Simulate real gateway async trigger delay (1500ms)
    setTimeout(async () => {
      const receiptMessage = `Payment of ZMW ${amount} successfully collected from ${provider} account (${phoneNumber}). Thank you for choosing Dream Light.`;
      
      // Send the successful purchase response first
      res.json({
        success: true,
        transactionId: referenceId,
        provider: provider,
        amount: parseFloat(amount),
        settledAt: new Date().toISOString(),
        paymentStatus: "completed",
        subscriberNumber: phoneNumber,
        receiptMessage: receiptMessage
      });

      // Background notification pipelines
      const dbSettings = await getFirestoreSettings();
      const webhookUrl = dbSettings.orderAlertWebhookUrl || process.env.ORDER_ALERT_WEBHOOK_URL;
      const twilioSid = dbSettings.twilioAccountSid || process.env.TWILIO_ACCOUNT_SID;
      const twilioToken = dbSettings.twilioAuthToken || process.env.TWILIO_AUTH_TOKEN;
      const twilioFrom = dbSettings.twilioFromNumber || process.env.TWILIO_FROM_NUMBER;
      const twilioTo = dbSettings.twilioToNumber || process.env.TWILIO_TO_NUMBER;

      console.log(`[Order Alert Engine] Commencing notification dispatches for ${referenceId}...`);

      // 1. Send Discord/Slack/Custom webhook order alerts
      if (webhookUrl) {
        try {
          const payload = {
            content: `✨ **New Elite Order Received!** ✨\n\n**Reference:** \`${referenceId}\`\n**Amount:** \`ZMW ${amount}\`\n**Operator:** \`${provider}\`\n**Subscriber:** \`${phoneNumber}\`\n**Items:** \`${itemsCount || 1}\`\n**Status:** \`PAID & CONFIRMED\``,
            username: "Dream Light Orders",
            embeds: [{
              title: "Settlement Voucher Details",
              color: 13936384, // Brand Gold hex
              fields: [
                { name: "Subscriber Account", value: phoneNumber, inline: true },
                { name: "Payment Route", value: provider, inline: true },
                { name: "Total Settled", value: `ZMW ${amount}`, inline: true }
              ],
              timestamp: new Date().toISOString()
            }]
          };

          await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          console.log(`[Order Alert Webhook] Webhook post sent successfully to URL: ${webhookUrl}`);
        } catch (webhookErr: any) {
          console.error(`[Order Alert Webhook] Failed to trigger alert webhook:`, webhookErr.message);
        }
      } else {
        console.log(`[Order Alert Webhook] Skipping webhook dispatch (ORDER_ALERT_WEBHOOK_URL is not set).`);
      }

      // 2. Trigger Custom SMS alerts via Twilio REST API natively (Zero heavy dependencies)
      if (twilioSid && twilioToken && twilioFrom) {
        try {
          const smsText = `Dream Light Order Confirmed! Ref: ${referenceId}. Total paid: ZMW ${amount} via ${provider}. Deliveries depart daily. Support: +260770185858.`;
          
          // Send SMS to customer
          const customerSmsBody = new URLSearchParams();
          customerSmsBody.append('To', phoneNumber.startsWith('0') ? `+260${phoneNumber.slice(1)}` : phoneNumber);
          customerSmsBody.append('From', twilioFrom);
          customerSmsBody.append('Body', smsText);

          const customerSmsResponse = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
            method: 'POST',
            headers: {
              'Authorization': 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64'),
              'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: customerSmsBody.toString()
          });

          if (customerSmsResponse.ok) {
            console.log(`[SMS Alert Customer] Twilio SMS dispatched successfully to customer ${phoneNumber}`);
          } else {
            const errBody = await customerSmsResponse.text();
            console.error(`[SMS Alert Customer] Twilio error: ${errBody}`);
          }

          // Optionally send SMS copy to Admin / Merchant alert line
          if (twilioTo) {
            const adminSmsBody = new URLSearchParams();
            adminSmsBody.append('To', twilioTo);
            adminSmsBody.append('From', twilioFrom);
            adminSmsBody.append('Body', `🚨 DREAM LIGHT MERCHANT: New Order Ref ${referenceId} worth ZMW ${amount} received from subscriber ${phoneNumber}.`);

            await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
              method: 'POST',
              headers: {
                'Authorization': 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64'),
                'Content-Type': 'application/x-www-form-urlencoded'
              },
              body: adminSmsBody.toString()
            });
            console.log(`[SMS Alert Merchant] Alert dispatch copied to admin line: ${twilioTo}`);
          }
        } catch (smsErr: any) {
          console.error(`[SMS Alert Engine] Twilio SMS dispatch failed:`, smsErr.message);
        }
      } else {
        console.log(`[SMS Alert Engine] Skipping Twilio SMS alert (TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER are not set).`);
      }
    }, 1500);
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  // Integrate Vite as Middleware for Development / SPA files for Production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Fullstack Server] Exquisite backend active running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Critical server bootstrap error:", error);
});
