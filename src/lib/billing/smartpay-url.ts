/** Redirect only to SmartPay's HTTPS checkout. */
export function isSmartPayUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      ['smartpay.tj', 'www.smartpay.tj', 'sandbox.smartpay.tj', 'ecomm.smartpay.tj'].includes(
        url.hostname,
      )
    );
  } catch {
    return false;
  }
}
