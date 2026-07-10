import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const homepage = await readFile(new URL("../index.html", import.meta.url), "utf8");
const styles = await readFile(new URL("../shared/payment.css", import.meta.url), "utf8");
const demoPages = await Promise.all(["card-payment.html", "apple-pay.html", "stc-pay.html", "tabby.html", "tamara.html"].map((page) => readFile(new URL(`../${page}`, import.meta.url), "utf8")));
const environmentScript = await readFile(new URL("../shared/environment.js", import.meta.url), "utf8").catch(() => "");

test("homepage uses the enterprise SDK portal structure", () => {
  assert.match(homepage, /<body class="sdk-home">/);
  assert.match(homepage, /class="sdk-home__header"/);
  assert.match(homepage, /class="sdk-home__hero"/);
  assert.match(homepage, /class="sdk-home__order-card"/);
  assert.match(homepage, /class="sdk-home__methods"/);
  assert.match(homepage, /<label for="orderIdInput">平台订单号<\/label>/);
});

test("homepage payment cards retain all routes without emoji icons", () => {
  for (const page of ["card-payment.html", "apple-pay.html", "stc-pay.html", "tabby.html", "tamara.html"]) {
    assert.match(homepage, new RegExp(`href="${page}" data-page="${page}"`));
  }

  assert.match(homepage, /<svg[^>]*aria-hidden="true"/);
  assert.doesNotMatch(homepage, /[💳📱🛍️🛒]/);
});

test("homepage uses the provided payment brand assets while keeping the bank card inline icon", () => {
  for (const asset of ["applepay", "stcpay", "tabby", "tamara"]) {
    assert.match(homepage, new RegExp(`src="shared/icons/${asset}\\.svg"`));
  }

  assert.match(homepage, /card-icon--card[\s\S]*?<svg/);
});

test("homepage preserves order ID persistence, validation, and URL encoding", () => {
  assert.match(homepage, /localStorage\.getItem\("demo_orderId"\)/);
  assert.match(homepage, /localStorage\.setItem\("demo_orderId"/);
  assert.match(homepage, /showError\(\)/);
  assert.match(homepage, /encodeURIComponent\(orderId\)/);
});

test("homepage keeps the navigation focused on payment testing", () => {
  assert.doesNotMatch(homepage, /集成文档/);
  assert.doesNotMatch(homepage, /查看接入说明/);
  assert.doesNotMatch(homepage, /href="README\.md"/);
});

test("homepage payment icons have a larger visual footprint", () => {
  assert.match(styles, /\.sdk-home \.card-icon \{[^}]*width: 52px;[^}]*height: 52px;/s);
  assert.match(styles, /\.sdk-home \.card-icon svg, \.sdk-home \.card-icon img \{[^}]*width: 40px;[^}]*height: 40px;/s);
});

test("payment demo pages share the enterprise layout contract", () => {
  for (const page of demoPages) {
    assert.match(page, /class="page-header"/);
    assert.match(page, /class="demo-layout"/);
    assert.match(page, /class="demo-panel"/);
    assert.match(page, /class="payment-card"/);
    assert.match(page, /class="code-panel"/);
  }

  assert.match(styles, /\.page-header \{[^}]*background: var\(--sdk-navy-deep\);/s);
  assert.match(styles, /\.demo-panel \{[^}]*background: var\(--sdk-canvas\);/s);
  assert.match(styles, /\.payment-card \{[^}]*border: 1px solid var\(--sdk-border\);/s);
  assert.match(styles, /\.code-panel \{[^}]*background: var\(--sdk-navy-deep\);/s);
  assert.match(styles, /@media \(max-width: 900px\)/);
});

test("environment switching exposes the three SDK endpoints and host restrictions", () => {
  assert.match(environmentScript, /http:\/\/localhost:9000\/jssdk\/gccpay\.payment\.sdk\.1\.0\.0\.js/);
  assert.match(environmentScript, /https:\/\/h5-dev\.gccpay\.cn\/jssdk\/gccpay\.payment\.sdk\.1\.0\.0\.js/);
  assert.match(environmentScript, /https:\/\/cashier-uat\.saudipays\.cn\/jssdk\/saudipays\.payment\.sdk\.1\.0\.0\.js/);
  assert.match(environmentScript, /localhost.*www\.jssdk\.loc/s);
  assert.match(environmentScript, /sandbox/);
});

test("all demo pages load the selected SDK dynamically", () => {
  assert.match(homepage, /id="environmentSelect"/);
  assert.match(homepage, /PAYMENT_ENV = setPaymentEnvironment/);
  for (const page of demoPages) {
    assert.match(page, /src="shared\/environment\.js"/);
    assert.doesNotMatch(page, /src="https:\/\/h5-dev\.gccpay\.cn\/jssdk\//);
    assert.match(page, /await loadPaymentSdk\(\)/);
  }
});

test("environment selector omits the visible label and keeps the arrow inset", () => {
  assert.doesNotMatch(homepage, /class="sdk-home__environment-select"/);
  assert.match(styles, /\.sdk-home__nav select \{[^}]*appearance: none;[^}]*background-position: right 12px center;/s);
});
