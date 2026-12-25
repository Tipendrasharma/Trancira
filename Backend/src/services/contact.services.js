// File: backend/src/services/contact.services.js

import { Resend } from "resend";
import ContactMessage from "../models/contact.model.js";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Inbox jahan contact messages aane chahiye
const getInbox = () => process.env.CONTACT_TO_EMAIL || process.env.SUPPORT_EMAIL || "";
// Resend me verified domain wala sender (jaise "Trancira <no-reply@trancira.com>")
const getFrom = () => process.env.EMAIL_FROM || "Trancira <onboarding@resend.dev>";

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Email header me newline inject na ho sake
const headerSafe = (s) => String(s).replace(/[\r\n]+/g, " ").trim();

export async function submitContactMessage({ name, email, message, ip, userAgent }) {
  // 1) Pehle DB me save: email fail ho to bhi message kabhi lost nahi hoga
  const doc = await ContactMessage.create({ name, email, message, ip, userAgent });
  const reference = doc._id.toString().slice(-6).toUpperCase();

  // 2) Support inbox ko email (Reply dabate hi seedha user ko jawab jaata hai)
  const inbox = getInbox();
  if (!resend || !inbox) {
    console.warn("[contact] RESEND_API_KEY ya CONTACT_TO_EMAIL set nahi hai. Message sirf DB me save hua.");
    return { reference };
  }

  try {
    const { error } = await resend.emails.send({
      from: getFrom(),
      to: [inbox],
      replyTo: email,
      subject: `[Contact #${reference}] ${headerSafe(name)}`,
      text: `From: ${name} <${email}>\nReference: #${reference}\n\n${message}`,
      html: `
        <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.6;color:#111">
          <p style="margin:0 0 4px"><strong>${escapeHtml(name)}</strong> &lt;${escapeHtml(email)}&gt;</p>
          <p style="margin:0 0 16px;color:#666">Reference #${reference}</p>
          <div style="white-space:pre-wrap;border-left:3px solid #ddd;padding-left:14px">${escapeHtml(message)}</div>
        </div>`,
    });

    if (error) throw new Error(error.message);

    doc.emailSent = true;
    await doc.save();
  } catch (err) {
    // User ko error mat dikhao: message DB me safe hai, tum dashboard/DB se dekh sakte ho
    console.error("[contact] Email send failed:", err.message);
  }

  return { reference };
}