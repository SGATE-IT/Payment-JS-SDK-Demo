export async function initializePayment(orderId, paymentType, sdkUrl) {
  const paymentForm = document.getElementById("container");
  const submitButton = document.getElementById("submit");
  const status = document.getElementById("paymentStatus");

  const showStatus = (state, message) => {
    if (status.dataset.state === state && status.textContent === message) return;
    status.dataset.state = state;
    status.textContent = message;
  };

  if (!orderId) {
    showStatus("error", "请传入服务端下单返回的 orderId，再运行支付示例。");
    return;
  }

  const isApplePay = paymentType === "applepay";
  const embeddedVerification = paymentType === "cardpay" || paymentType === "stcpay";

  try {
    if (isApplePay && location.protocol !== "https:") {
      showStatus("notice", "当前支付页使用 HTTP。请通过 HTTPS 打开支付页以使用 Apple Pay。");
      return;
    }
    if (isApplePay && !window.ApplePaySession?.canMakePayments?.()) {
      showStatus("notice", "当前设备或浏览器无法使用 Apple Pay。请在兼容设备上用 Safari 重新打开。");
      return;
    }

    showStatus("notice", "正在加载支付组件…");
    if (typeof window.PaymentSDK !== "function") {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = sdkUrl;
        script.onload = resolve;
        script.onerror = () => reject(new Error("SDK 脚本加载失败，请检查网络连接。"));
        document.head.appendChild(script);
      });
    }
    if (typeof window.PaymentSDK !== "function") {
      throw new Error("SDK 脚本未提供 PaymentSDK。");
    }

    // 第四个参数仅用于卡支付 3DS 和 STC Pay 收银台的内嵌配置。
    const payment = embeddedVerification
      ? new window.PaymentSDK(orderId, paymentType, "online_payin", true)
      : new window.PaymentSDK(orderId, paymentType, "online_payin");

    let initializing = true;
    let initError = "";
    payment.on("paymentSuccess", () => {
      if (submitButton) submitButton.disabled = true;
      showStatus("success", "已收到支付成功回执，请由服务端确认订单状态。");
    });
    payment.on("paymentError", (data) => {
      const detail = data?.message || data?.error;
      const message = typeof detail === "string" || typeof detail === "number" ? String(detail) : "";
      if (initializing) {
        if (message && !initError) initError = message;
        return;
      }
      if (message) {
        showStatus("error", message);
        return;
      }
      // 部分渠道先发送不含文案的回执，随后才提供具体原因。
      Promise.resolve().then(() => {
        if (status.dataset.state !== "error" && status.dataset.state !== "success") {
          showStatus("error", "请先核对订单状态，再决定是否继续支付。");
        }
      });
    });

    const options = Object.fromEntries(
      Array.from(paymentForm.querySelectorAll("[data-sdk-field]"), (element) => [
        element.dataset.sdkField, { container: element },
      ]),
    );
    if (embeddedVerification) options.container = paymentForm;
    if (!isApplePay) options.saveAccount = false;

    const result = await payment.init(options);
    initializing = false;
    if (!result || initError) {
      const message = initError || "请核对订单号、测试环境和该订单支持的支付方式。";
      showStatus("error", "支付组件初始化失败。 " + message);
      return;
    }

    showStatus("", "");
    if (submitButton) {
      submitButton.addEventListener("click", () => payment.submit());
      submitButton.disabled = false;
    }
    return result;
  } catch (error) {
    showStatus("error", "支付组件初始化失败。 " + (error?.message || ""));
  }
}

export function createPaymentSnippets(paymentType, fields) {
  const isApplePay = paymentType === "applepay";
  const embeddedVerification = paymentType === "cardpay" || paymentType === "stcpay";
  const nodes = Array.from(fields, ({ id, dataset }) => dataset.sdkField === "submit"
    ? `<button id="${id}" type="button" disabled>立即支付</button>`
    : `<div id="${id}"></div>`,
  );
  const paymentNodes = embeddedVerification
    ? `<div id="container">\n${nodes.map((node) => `  ${node}`).join("\n")}\n</div>`
    : nodes.join("\n");
  const html = `${paymentNodes}\n<div id="paymentStatus" role="status"></div>`;

  const options = Array.from(fields, ({ id, dataset }) =>
    `    ${dataset.sdkField}: field(${JSON.stringify(id)}),`,
  );
  if (!isApplePay) options.unshift("    saveAccount: false,");
  if (embeddedVerification) options.unshift('    container: document.getElementById("container"),');

  const checkDevice = isApplePay ? `  if (location.protocol !== "https:") throw new Error("请通过 HTTPS 打开支付页。");
  if (!window.ApplePaySession?.canMakePayments?.()) {
    throw new Error("当前设备或浏览器无法使用 Apple Pay。");
  }
` : "";
  const bindSubmit = isApplePay ? "" : `
  const submit = document.getElementById("submit");
  submit.onclick = () => payment.submit();
  submit.disabled = false;
`;
  const constructorArgs = `${JSON.stringify(paymentType)}, "online_payin"${embeddedVerification ? ", true" : ""}`;

  const javascript = `const orderId = new URLSearchParams(location.search).get("orderId")?.trim();
const status = document.getElementById("paymentStatus");
const field = (id) => ({ container: document.getElementById(id) });

async function initPayment() {
  if (!orderId) throw new Error("缺少服务端下单返回的 orderId。");
${checkDevice}  const payment = new PaymentSDK(orderId, ${constructorArgs});
  payment.on("paymentSuccess", () => {
    status.textContent = "已收到支付成功回执，请由服务端确认订单状态。";
  });
  payment.on("paymentError", (data) => {
    status.textContent = data?.message || data?.error || status.textContent || "请先确认订单状态。";
  });

  const ready = await payment.init({
${options.join("\n")}
  });
  if (!ready) throw new Error(status.textContent || "支付组件初始化失败。");
${bindSubmit}}

initPayment().catch((error) => { status.textContent = error.message; });`;
  return { html, javascript };
}
