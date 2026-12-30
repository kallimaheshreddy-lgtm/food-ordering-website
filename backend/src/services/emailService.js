const { Resend } = require('resend');
const { config } = require('../config/env');
const { AppError } = require('../middleware/errorHandler');

let resendClient = null;
function getResendClient() {
  if (!config.resend.apiKey) return null;
  if (!resendClient) {
    resendClient = new Resend(config.resend.apiKey);
  }
  return resendClient;
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildOtpHtml({ customerName, otp, expiresMinutes, orderTotal }) {
  const formattedTotal = orderTotal
    ? `₹${Number(orderTotal).toFixed(0)}`
    : null;

  return `
    <div style="background:#f5f5f4;padding:32px 16px;font-family:'Segoe UI',Arial,sans-serif;color:#141414;">
      <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e7e5e4;">
        <div style="background:#0d0d0d;padding:24px 28px;text-align:center;">
          <div style="font-family:Georgia,serif;font-size:26px;font-weight:800;color:#ffffff;letter-spacing:0.5px;">
            FOODIE <span style="color:#f97316;">HUB</span>
          </div>
          <div style="font-size:11px;color:#a8a29e;text-transform:uppercase;letter-spacing:2px;margin-top:4px;">
            Order Verification Code
          </div>
        </div>
        <div style="padding:32px 28px;">
          <h2 style="margin:0 0 12px;font-family:Georgia,serif;font-size:22px;color:#0d0d0d;">
            Verify Your Order, ${escapeHtml(customerName)}
          </h2>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#57534e;">
            Use the one-time password (OTP) below to confirm and place your order${formattedTotal ? ` worth <strong>${formattedTotal}</strong>` : ''}.
          </p>
          <div style="background:#fff7ed;border:2px dashed #ea580c;border-radius:14px;padding:20px;text-align:center;margin:24px 0;">
            <span style="font-family:'Courier New',monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#c2410c;">
              ${escapeHtml(otp)}
            </span>
          </div>
          <p style="margin:0 0 8px;font-size:13px;color:#57534e;">
            This OTP expires in <strong>${expiresMinutes} minutes</strong>. Never share this code with anyone.
          </p>
          <p style="margin:0;font-size:12px;color:#a8a29e;">
            If you did not request this order verification, you can safely ignore this email.
          </p>
        </div>
        <div style="background:#fafaf9;border-top:1px solid #e7e5e4;padding:16px 28px;text-align:center;font-size:11px;color:#78716c;">
          © ${new Date().getFullYear()} FOODIE HUB • Freshly Crafted, Delivered Hot
        </div>
      </div>
    </div>
  `;
}

function buildOrderConfirmationHtml(order) {
  const itemsHtml = (order.items || [])
    .map(
      (item) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #f5f5f4;font-size:13px;color:#141414;">
            <strong>${Number(item.quantity)}×</strong> ${escapeHtml(item.item_name)}
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #f5f5f4;text-align:right;font-size:13px;font-weight:700;color:#141414;">
            ₹${Number(item.line_total).toFixed(0)}
          </td>
        </tr>
      `
    )
    .join('');

  return `
    <div style="background:#f5f5f4;padding:32px 16px;font-family:'Segoe UI',Arial,sans-serif;color:#141414;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e7e5e4;">
        <div style="background:#0d0d0d;padding:24px 28px;text-align:center;">
          <div style="font-family:Georgia,serif;font-size:26px;font-weight:800;color:#ffffff;">
            FOODIE <span style="color:#f97316;">HUB</span>
          </div>
          <div style="display:inline-block;margin-top:10px;background:#ea580c;color:#fff;font-size:11px;font-weight:700;padding:4px 12px;border-radius:999px;text-transform:uppercase;letter-spacing:1px;">
            Order Confirmed
          </div>
        </div>
        <div style="padding:28px;">
          <h2 style="margin:0 0 8px;font-family:Georgia,serif;font-size:22px;">
            Thank you, ${escapeHtml(order.customer_name)}!
          </h2>
          <p style="margin:0 0 18px;font-size:14px;color:#57534e;">
            Order ID: <strong style="font-family:monospace;color:#ea580c;">${escapeHtml(order.order_number)}</strong>
          </p>
          <table style="width:100%;border-collapse:collapse;">
            ${itemsHtml}
          </table>
          <div style="margin-top:16px;padding-top:14px;border-top:2px solid #141414;display:flex;justify-content:space-between;font-size:16px;font-weight:800;">
            <span>Grand Total (${escapeHtml(order.payment_method)})</span>
            <span style="color:#ea580c;">₹${Number(order.grand_total).toFixed(0)}</span>
          </div>
          <div style="margin-top:20px;background:#fff7ed;border-radius:12px;padding:14px;font-size:12px;color:#7c2d12;">
            <strong>Delivering to:</strong> ${escapeHtml(order.delivery_address)}, ${escapeHtml(order.city)} - ${escapeHtml(order.pincode)}
          </div>
        </div>
        <div style="background:#fafaf9;border-top:1px solid #e7e5e4;padding:14px 28px;text-align:center;font-size:11px;color:#78716c;">
          FOODIE HUB • Crafted Kitchen • Track your order anytime with ${escapeHtml(order.order_number)}
        </div>
      </div>
    </div>
  `;
}

async function sendOrderOtpEmail({ to, customerName, otp, expiresMinutes, orderTotal }) {
  const client = getResendClient();
  if (!client) {
    throw new AppError('Email OTP service is not configured. Add RESEND_API_KEY in backend/.env.', 503);
  }

  const { data, error } = await client.emails.send({
    from: config.resend.fromEmail,
    to: [to],
    subject: `${otp} is your FOODIE HUB Order Verification OTP`,
    html: buildOtpHtml({ customerName, otp, expiresMinutes, orderTotal }),
  });

  if (error) {
    const msg = error.message || 'Failed to deliver OTP email via Resend.';
    if (/verify a domain|testing emails|only send testing/i.test(msg)) {
      throw new AppError(
        `Resend sandbox restriction: Until you verify a custom domain in Resend, OTP emails can only be sent to your Resend account email address. (${msg})`,
        400
      );
    }
    throw new AppError(`Could not send OTP email: ${msg}`, 502);
  }

  return data;
}

async function sendOrderConfirmationEmail({ to, order }) {
  const client = getResendClient();
  if (!client || !to) return null;

  try {
    const { data, error } = await client.emails.send({
      from: config.resend.fromEmail,
      to: [to],
      subject: `Order Confirmed: ${order.order_number} — FOODIE HUB`,
      html: buildOrderConfirmationHtml(order),
    });
    if (error) {
      console.warn('[Resend] Order confirmation email skipped:', error.message);
      return null;
    }
    return data;
  } catch (err) {
    console.warn('[Resend] Order confirmation email error:', err.message);
    return null;
  }
}

module.exports = {
  sendOrderOtpEmail,
  sendOrderConfirmationEmail,
  buildOtpHtml,
  buildOrderConfirmationHtml,
};
