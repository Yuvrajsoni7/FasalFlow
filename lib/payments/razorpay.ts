import { createHmac, timingSafeEqual } from "node:crypto";

function verifyHmac(message:Buffer|string, signature:string, secret:string):boolean {
  if(!secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected=createHmac("sha256",secret).update(message).digest();
  return timingSafeEqual(expected,Buffer.from(signature,"hex"));
}
// The order ID must come from the server's stored gateway order.
export function verifyCheckoutSignature(storedOrderId:string,paymentId:string,signature:string,secret:string) {
  if(!/^order_[A-Za-z0-9]+$/.test(storedOrderId)||!/^pay_[A-Za-z0-9]+$/.test(paymentId))return false;
  return verifyHmac(storedOrderId+"|"+paymentId,signature,secret);
}
// Verify the raw request bytes before parsing the webhook body.
export function verifyWebhookSignature(raw:Buffer,signature:string,secret:string) {
  return verifyHmac(raw,signature,secret);
}
