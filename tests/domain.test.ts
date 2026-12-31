import test from "node:test";
import assert from "node:assert/strict";
import { seedWorkspace } from "../lib/seed";
import { canTransition, matches, quantityError, unitPrice } from "../lib/domain";
import { createHmac } from "node:crypto";
import { verifyCheckoutSignature, verifyWebhookSignature } from "../lib/payments/razorpay";

test("search supports aliases and category terms",()=>{
  const p=seedWorkspace().products.find(p=>p.name==="Potato")!;
  assert.equal(matches(p,"aloo"),true);
  assert.equal(matches(p,"root potato"),true);
  assert.equal(matches(p,"apple"),false);
});
test("quantity validation and tier boundaries",()=>{
  const p=seedWorkspace().products.find(p=>p.name==="Potato")!;
  assert.equal(quantityError(p,100),null);
  for(const q of [-1,0,9,10.5,851,NaN])assert.ok(quantityError(p,q));
  assert.equal(unitPrice(p,49),2800);
  assert.equal(unitPrice(p,50),2600);
  assert.equal(unitPrice(p,100),2400);
  assert.ok(quantityError({...p,available:false},10));
  assert.ok(quantityError({...p,step:5},12));
});
test("order state machine only accepts valid progression",()=>{
  assert.equal(canTransition("Order placed","Order confirmed"),true);
  assert.equal(canTransition("Order placed","Delivered"),false);
  assert.equal(canTransition("Dispatched","Cancelled"),false);
  assert.equal(canTransition("Being prepared","Cancelled"),true);
  assert.equal(canTransition("Cancelled","Order placed"),false);
});
test("payment signatures require the server order ID and raw webhook bytes",()=>{
  const sign=(s:string)=>createHmac("sha256","secret").update(s).digest("hex");
  assert.equal(verifyCheckoutSignature("order_123","pay_456",sign("order_123|pay_456"),"secret"),true);
  assert.equal(verifyCheckoutSignature("order_999","pay_456",sign("order_123|pay_456"),"secret"),false);
  const body='{"event":"payment.captured"}';
  assert.equal(verifyWebhookSignature(Buffer.from(body),sign(body),"secret"),true);
  assert.equal(verifyWebhookSignature(Buffer.from(body+" "),sign(body),"secret"),false);
  assert.equal(verifyWebhookSignature(Buffer.from(body),"bad","secret"),false);
});
