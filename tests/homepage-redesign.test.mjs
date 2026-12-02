import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { getPaymentEnvironment } from "../shared/environment.js";
import { createPaymentSnippets, initializePayment } from "../shared/payment-example.js";

const homepage = await readFile(new URL("../index.html", import.meta.url), "utf8");
const styles = await readFile(new URL("../shared/payment.css", import.meta.url), "utf8");
const demoPages = await Promise.all(["card-payment.html", "apple-pay.html", "stc-pay.html", "tabby.html", "tamara.html"].map((page) => readFile(new URL(`../${page}`, import.meta.url), "utf8")));
const demoUiScript = await readFile(new URL("../shared/demo-ui.js", import.meta.url), "utf8");
const paymentTypes = ["cardpay", "applepay", "stcpay", "tabby", "tamara"];
const paymentEnvironment = getPaymentEnvironment("");

test("homepage uses a compact SDK demo console structure", () => {
  assert.match(homepage, /<body class="sdk-home">/);
  assert.match(homepage, /class="sdk-home__header"/);
  assert.match(homepage, />Payment JS SDK<\/span>/);
  assert.doesNotMatch(homepage, /sdk-home__console-badge|Demo Console/);
  assert.match(homepage, /class="sdk-home__launcher"/);
  assert.match(homepage, /class="sdk-home__methods"/);
  assert.match(homepage, /class="sdk-home__flow"/);
  assert.match(homepage, /<label for="orderIdInput">平台订单号<\/label>/);
  assert.doesNotMatch(homepage, /sdk-home__hero|sdk-home__benefits|快速接入，/);
});

test("homepage payment cards retain all routes without emoji icons", () => {
  for (const page of ["card-payment.html", "apple-pay.html", "stc-pay.html", "tabby.html", "tamara.html"]) {
    assert.match(homepage, new RegExp(`href="${page}" data-page="${page}"`));
  }

  assert.match(homepage, /<svg[^>]*aria-hidden="true"/);
  assert.doesNotMatch(homepage, /[💳📱🛍️🛒]/);
});

test("homepage uses the provided payment brand assets while keeping the bank card inline icon", () => {
  assert.match(homepage, /src="shared\/icons\/sgate\.png"[^>]*width="30"[^>]*height="30"/);
  assert.match(homepage, />Payment JS SDK<\/span>/);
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
  assert.match(homepage, /订单号将作为 URL 参数传入所选示例页面/);
  assert.doesNotMatch(homepage, /使用 SGate 沙箱订单|查看测试卡|test-info-link/);
});

test("homepage payment cards use the compact launcher layout", () => {
  assert.match(styles, /--sdk-primary: #f26522;/);
  assert.match(styles, /\.sdk-home \.index-grid \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/s);
  assert.match(styles, /\.sdk-home \.demo-card \{[^}]*min-height: 112px;/s);
  assert.match(styles, /\.sdk-home \.card-icon \{[^}]*width: 52px;[^}]*height: 52px;/s);
  assert.match(styles, /\.sdk-home \.card-icon svg,[\s\S]*?\.sdk-home \.card-icon img \{[^}]*width: 38px;[^}]*height: 38px;/s);
});

test("payment demo pages share the developer workspace contract", () => {
  for (const [index, page] of demoPages.entries()) {
    assert.match(page, /<a class="back-link" href="index\.html">返回首页<\/a>/);
    assert.doesNotMatch(page, />←/);
    assert.match(page, /class="page-header"/);
    assert.match(page, /class="runtime-status" id="environmentLabel">环境/);
    assert.match(page, /class="demo-layout"/);
    assert.match(page, /class="demo-panel"/);
    assert.match(page, /class="demo-context"/);
    assert.match(page, /data-order-id/);
    assert.match(page, /交易币种<\/dt>\s*<dd><code data-order-currency>—<\/code>/);
    assert.match(page, /交易金额<\/dt>\s*<dd><code data-order-amount>—<\/code>/);
    assert.match(page, /class="payment-card"/);
    assert.match(page, /class="demo-layout">\s*<div class="demo-panel">[\s\S]*?<div class="code-panel">[\s\S]*?<section class="integration-panel"/);
    assert.match(page, /data-sdk-script/);
    assert.match(page, /服务端下单[\s\S]*引入并初始化 SDK[\s\S]*发起支付[\s\S]*确认支付结果/);
    assert.match(page, /<details class="integration-help">/);
    assert.match(page, /aria-controls="pane-html">HTML<\/button>/);
    assert.match(page, /data-copy-code/);
    assert.match(page, /highlight\.js\/11\.9\.0\/styles\/github\.min\.css/);
    assert.match(page, /type="module" src="shared\/demo-ui\.js"/);
    assert.match(page, new RegExp(`data-payment-type="${paymentTypes[index]}"`));
    assert.match(page, /id="paymentStatus" role="status"/);
  }

  assert.match(styles, /\.page-header \{[^}]*background: rgba\(255, 255, 255, 0\.97\);/s);
  assert.match(styles, /\.demo-layout \{[^}]*grid-template-columns: minmax\([^)]*\) minmax\([^)]*\) minmax\([^)]*\);/);
  assert.match(styles, /\.demo-panel \{[^}]*background: var\(--sdk-canvas\);/s);
  assert.match(styles, /\.payment-card \{[^}]*border: 1px solid var\(--sdk-border\);/s);
  assert.match(styles, /--sdk-code: #ffffff;/);
  assert.match(styles, /\.code-panel \{[^}]*background: var\(--sdk-code\);/s);
  assert.match(styles, /\.code-tab\.active \{[^}]*border-bottom-color: var\(--sdk-primary\);/s);
  assert.match(styles, /@media \(max-width: 960px\)/);

  assert.match(demoUiScript, /navigator\.clipboard/);
  assert.match(demoUiScript, /data-order-id/);
  assert.match(demoUiScript, /aria-selected/);
});

test("the original environment keys select their SDK and unknown keys fall back to SGate sandbox", () => {
  assert.deepEqual(paymentEnvironment, {
    label: "SGate 沙箱环境",
    sdkUrl: "https://h5-dev.gccpay.cn/jssdk/gccpay.payment.sdk.1.0.0.js",
    override: null,
  });
  const labels = {
    local: "本地开发",
    sg_sandbox: "SGate 沙箱环境",
    sg_prod: "SGate 生产环境",
    sd_sandbox: "SaudiPays 沙箱环境",
    sd_prod: "SaudiPays 生产环境",
  };
  for (const [key, label] of Object.entries(labels)) {
    const environment = getPaymentEnvironment(`?_env=${key}`);
    assert.equal(environment.override, key);
    assert.equal(environment.label, label);
    assert.match(environment.sdkUrl, /\.payment\.sdk\.1\.0\.0\.js$/);
  }
  assert.deepEqual(getPaymentEnvironment("?_env=unknown"), paymentEnvironment);
  assert.deepEqual(getPaymentEnvironment("?_env=constructor"), paymentEnvironment);
  assert.doesNotMatch(homepage, /environmentSelect/);
});

test("navigation forwards the environment override to payment pages and back to the homepage", () => {
  assert.match(homepage, /getPaymentEnvironment\(window\.location\.search\)/);
  assert.match(homepage, /&_env=\$\{encodeURIComponent\(override\)\}/);
  assert.match(homepage, /encodeURIComponent\(orderId\)\}\$\{environmentQuery\}/);
  assert.match(demoUiScript, /index\.html\?_env=\$\{encodeURIComponent\(override\)\}/);
});

test("the code tabs show the channel snippets and SDK loading is documented separately", () => {
  assert.match(demoUiScript, /createPaymentSnippets\(paymentType, fields\)/);
  assert.match(demoUiScript, /getElementById\("code-html"\)\.textContent = html/);
  assert.match(demoUiScript, /getElementById\("code-js"\)\.textContent = javascript/);
  assert.match(demoUiScript, /querySelector\("\[data-sdk-script\]"\)\.textContent = `<script src=\$\{JSON\.stringify\(sdkUrl\)\}><\/script>`/);
  assert.doesNotMatch(demoUiScript, /<!doctype html>|initializePayment\.toString/);
});

async function runExample({ paymentType = "cardpay", orderId = "TEST_ORDER", init, load = "ready", applePay = true, protocol = "https:", snippet = false } = {}) {
  const page = demoPages[paymentTypes.indexOf(paymentType)];
  const fields = Array.from(page.matchAll(/id="([^"]+)"[^>]* data-sdk-field="([^"]+)"/g), ([, id, field]) => ({ id, dataset: { sdkField: field } }));
  const paymentForm = { querySelectorAll: () => fields };
  const status = { dataset: {}, textContent: "" };
  const submitButton = fields.find(({ id }) => id === "submit");
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.addEventListener = (event, handler) => { submitButton[`on${event}`] = handler; };
    submitButton.click = () => submitButton.onclick?.();
  }
  const listeners = {};
  const calls = { sdkLoads: 0, submits: 0 };
  class PaymentSDK {
    constructor(...args) { calls.constructorArgs = args; }
    on(event, handler) { listeners[event] = handler; }
    async init(options) {
      calls.options = options;
      return init ? init(listeners) : { tgtCurrency: "SAR", tgtTradeAmt: "0.10" };
    }
    submit() { calls.submits++; }
  }
  const window = { ApplePaySession: applePay === null ? undefined : { canMakePayments: () => applePay } };
  const document = {
    getElementById: (id) => ({ container: paymentForm, paymentStatus: status })[id] ?? fields.find((field) => field.id === id),
    createElement: () => ({}),
    head: { appendChild(script) {
      calls.sdkLoads++;
      assert.equal(script.src, paymentEnvironment.sdkUrl);
      if (load === "network-error") return script.onerror();
      if (load === "ready") window.PaymentSDK = PaymentSDK;
      script.onload();
    } },
  };
  const location = { protocol, search: orderId ? `?orderId=${encodeURIComponent(orderId)}` : "" };
  const context = { window, document, location, URLSearchParams };
  const { html, javascript: source } = createPaymentSnippets(paymentType, fields);
  let result;
  if (snippet) {
    await vm.runInNewContext(source, { ...context, PaymentSDK });
  } else {
    const example = vm.runInNewContext(`(${initializePayment.toString()})`, context);
    result = await example(orderId, paymentType, paymentEnvironment.sdkUrl);
  }
  return { calls, listeners, paymentForm, html, source, status, submitButton, result };
}

test("all channels initialize the documented fields and bind the correct payment action", async () => {
  const expected = {
    cardpay: ["payerEmail", "cardHolderName", "cardNumber", "expiryDate", "cvv", "submit", "container", "saveAccount"],
    applepay: ["applepay"],
    stcpay: ["mobileNumber", "submit", "container", "saveAccount"],
    tabby: ["payerEmail", "mobileNumber", "submit", "saveAccount"],
    tamara: ["payerEmail", "mobileNumber", "submit", "saveAccount"],
  };
  for (const paymentType of paymentTypes) {
    const { calls, paymentForm, status, submitButton, result } = await runExample({ paymentType });
    assert.deepEqual(Object.keys(calls.options), expected[paymentType]);
    assert.deepEqual(calls.constructorArgs.slice(0, 3), ["TEST_ORDER", paymentType, "online_payin"]);
    if (paymentType === "cardpay" || paymentType === "stcpay") {
      assert.equal(calls.constructorArgs[3], true);
      assert.equal(calls.options.container, paymentForm);
    } else {
      assert.equal(calls.constructorArgs.length, 3);
    }
    assert.equal(status.textContent, "");
    assert.deepEqual(result, { tgtCurrency: "SAR", tgtTradeAmt: "0.10" });
    if (submitButton) {
      assert.equal(calls.options.saveAccount, false);
      assert.equal(submitButton.disabled, false);
      submitButton.click();
      assert.equal(calls.submits, 1);
    }
  }
});

test("each merchant snippet runs on its own and contains only its payment method", async () => {
  for (const paymentType of paymentTypes) {
    const demo = await runExample({ paymentType });
    const example = await runExample({ paymentType, snippet: true });
    const fieldIds = demo.paymentForm.querySelectorAll().map(({ id }) => id);
    const ids = [...example.html.matchAll(/id="([^"]+)"/g)].map(([, id]) => id);
    const outerContainers = paymentType === "cardpay" || paymentType === "stcpay" ? ["container"] : [];
    assert.deepEqual(ids, [...outerContainers, ...fieldIds, "paymentStatus"]);
    assert.doesNotMatch(example.html, /<!doctype|<html|<head|<body|<style|<script|data-sdk-field/i);
    assert.deepEqual(example.calls.constructorArgs, demo.calls.constructorArgs);
    assert.deepEqual(Object.keys(example.calls.options).sort(), Object.keys(demo.calls.options).sort());
    for (const otherType of paymentTypes.filter((type) => type !== paymentType)) {
      assert.doesNotMatch(example.source, new RegExp(`"${otherType}"`));
    }
    assert.doesNotMatch(example.source, /createElement|data-sdk-field|sdkUrl|showStatus/);
    if (paymentType === "applepay") {
      assert.match(example.source, /canMakePayments/);
      assert.doesNotMatch(example.source, /submit|saveAccount/);
    } else {
      assert.doesNotMatch(example.source, /Apple Pay|ApplePaySession/);
      assert.equal(example.calls.options.saveAccount, false);
      assert.equal(example.submitButton.disabled, false);
      example.submitButton.click();
      assert.equal(example.calls.submits, 1);
    }
  }
});

test("missing order and unsupported Apple Pay stop before loading the SDK and show the corresponding reason", async () => {
  const missing = await runExample({ orderId: null });
  assert.equal(missing.calls.sdkLoads, 0);
  assert.equal(missing.submitButton.disabled, true);
  assert.match(missing.status.textContent, /orderId/);

  const httpWallet = await runExample({ paymentType: "applepay", protocol: "http:" });
  assert.equal(httpWallet.calls.sdkLoads, 0);
  assert.match(httpWallet.status.textContent, /当前支付页使用 HTTP/);

  for (const applePay of [null, false]) {
    const wallet = await runExample({ paymentType: "applepay", applePay });
    assert.equal(wallet.calls.sdkLoads, 0);
    assert.match(wallet.status.textContent, /当前设备或浏览器无法使用 Apple Pay/);
  }

  assert.match(demoPages[1], /class="wallet-button-preview"[^>]*disabled/);
  assert.doesNotMatch(demoPages[1], /Apple 沙箱测试|apple-pay\/sandbox-testing/);
  assert.match(styles, /\.wallet-button-host:not\(:empty\) \+ \.wallet-button-preview\s*\{\s*display: none/);
});

test("script and initialization failures leave submit disabled", async () => {
  for (const load of ["network-error", "missing-constructor"]) {
    const result = await runExample({ load });
    assert.equal(result.submitButton.disabled, true);
    assert.match(result.status.textContent, /SDK 脚本/);
  }
  for (const init of [() => false, () => undefined, () => { throw new Error("initialization rejected"); }]) {
    const result = await runExample({ init });
    assert.equal(result.submitButton.disabled, true);
    assert.match(result.status.textContent, /初始化失败/);
  }

  const rejected = await runExample({ init(listeners) {
    listeners.paymentError({ message: "Order expired" });
    listeners.paymentError({ message: "Order info load failed" });
    return undefined;
  } });
  assert.match(rejected.status.textContent, /Order expired/);
});

test("payment feedback keeps the detailed error and shows success as provisional", async () => {
  const { listeners, status, submitButton } = await runExample({ paymentType: "tabby" });
  listeners.paymentError({ type: "submitPaymentCallback" });
  await Promise.resolve();
  assert.match(status.textContent, /核对订单状态/);
  listeners.paymentError({ error: "Payment declined" });
  listeners.paymentError({ type: "submitPaymentCallback" });
  await Promise.resolve();
  assert.equal(status.textContent, "Payment declined");
  listeners.paymentSuccess({});
  assert.equal(submitButton.disabled, true);
  assert.match(status.textContent, /服务端确认订单状态/);
});
