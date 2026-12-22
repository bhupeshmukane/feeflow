import nodemailer from "nodemailer";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[char]);

export const sendPaymentReceiptEmail = async ({
  to,
  studentName,
  studentCode,
  amount,
  mode,
  receiptNumber,
  paidAt,
  instituteName
}) => {
  const receipt = {
    to,
    studentName,
    studentCode,
    amount,
    mode,
    receiptNumber,
    paidAt: new Date(paidAt).toISOString(),
    instituteName
  };
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_PORT } = process.env;

  if (process.env.NODE_ENV === "test" || !SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.log(JSON.stringify({ event: "payment_receipt_email_preview", ...receipt }));
    return { delivered: false, mode: "logged" };
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  const safe = Object.fromEntries(
    Object.entries(receipt).map(([key, value]) => [key, escapeHtml(value)])
  );
  const text = [
    `${receipt.instituteName} payment receipt`,
    `Student: ${receipt.studentName} (${receipt.studentCode})`,
    `Amount: ${receipt.amount}`,
    `Mode: ${receipt.mode}`,
    `Receipt: ${receipt.receiptNumber}`,
    `Paid at: ${receipt.paidAt}`
  ].join("\n");
  const html = `<h1>${safe.instituteName} payment receipt</h1>
    <p>Student: ${safe.studentName} (${safe.studentCode})</p>
    <p>Amount: ${safe.amount}</p>
    <p>Mode: ${safe.mode}</p>
    <p>Receipt: ${safe.receiptNumber}</p>
    <p>Paid at: ${safe.paidAt}</p>`;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || SMTP_USER,
    to,
    subject: `${receipt.instituteName} receipt ${receiptNumber}`,
    text,
    html
  });
  return { delivered: true, mode: "email" };
};
