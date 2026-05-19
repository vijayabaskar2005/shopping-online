/**
 * Payment Engine — Black Box
 * Simulates payment processing. In production, replace internals
 * with a real gateway (Stripe, Razorpay, etc.)
 */

const PAYMENT_METHODS = {
  card: "Credit / Debit Card",
  upi: "UPI",
  cod: "Cash on Delivery",
  wallet: "Wallet"
};

export function getPaymentMethods() {
  return PAYMENT_METHODS;
}

/**
 * Process a payment transaction.
 * @param {string} method  - Payment method key
 * @param {number} amount  - Amount in INR
 * @param {object} details - Method-specific details (card number, UPI id, etc.)
 * @returns {Promise<{success: boolean, transactionId: string, message: string}>}
 */
export async function processPayment(method, amount, details = {}) {
  // Simulate network delay
  await new Promise(r => setTimeout(r, 1200));

  // COD always succeeds
  if (method === "cod") {
    return {
      success: true,
      transactionId: "COD-" + Date.now(),
      message: "Order placed. Pay on delivery."
    };
  }

  // Simulate 95% success for other methods
  const success = Math.random() > 0.05;

  if (!success) {
    return {
      success: false,
      transactionId: null,
      message: "Payment declined. Please try another method."
    };
  }

  return {
    success: true,
    transactionId: _generateTxnId(method),
    message: `Payment of ₹${amount.toFixed(2)} successful via ${PAYMENT_METHODS[method]}.`
  };
}

function _generateTxnId(method) {
  const prefix = { card: "CRD", upi: "UPI", wallet: "WLT", cod: "COD" }[method] || "TXN";
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
}
