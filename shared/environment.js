(function (window, document) {
  "use strict";

  const environments = {
    local: {
      label: "本地开发",
      sdkUrl: "http://localhost:9000/jssdk/gccpay.payment.sdk.1.0.0.js",
    },
    sandbox: {
      label: "沙箱环境",
      sdkUrl: "https://h5-dev.gccpay.cn/jssdk/gccpay.payment.sdk.1.0.0.js",
    },
    saudipays: {
      label: "SaudiPays 沙箱环境",
      sdkUrl: "https://cashier-uat.saudipays.cn/jssdk/saudipays.payment.sdk.1.0.0.js",
    },
  };
  const restrictedHosts = new Set(["localhost", "www.jssdk.loc"]);
  const canUseRestrictedEnvironments = restrictedHosts.has(window.location.hostname);
  const queryEnvironment = new URLSearchParams(window.location.search).get("env");
  const savedEnvironment = window.localStorage.getItem("demo_environment");
  const requestedEnvironment = queryEnvironment || savedEnvironment || "sandbox";
  const activeEnvironment = canUseRestrictedEnvironments && environments[requestedEnvironment]
    ? requestedEnvironment
    : "sandbox";

  window.PAYMENT_ENVIRONMENTS = environments;
  window.PAYMENT_ENV = activeEnvironment;
  window.PAYMENT_ENV_CONFIG = environments[activeEnvironment];

  window.getAvailablePaymentEnvironments = function () {
    return canUseRestrictedEnvironments ? Object.keys(environments) : ["sandbox"];
  };

  window.setPaymentEnvironment = function (environment) {
    const nextEnvironment = window.getAvailablePaymentEnvironments().includes(environment)
      ? environment
      : "sandbox";
    window.localStorage.setItem("demo_environment", nextEnvironment);
    return nextEnvironment;
  };

  window.loadPaymentSdk = function () {
    if (window.PaymentSDK) return Promise.resolve(window.PaymentSDK);
    if (window.__paymentSdkReady) return window.__paymentSdkReady;

    window.__paymentSdkReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = window.PAYMENT_ENV_CONFIG.sdkUrl;
      script.async = true;
      script.dataset.paymentSdk = "true";
      script.onload = () => resolve(window.PaymentSDK);
      script.onerror = () => reject(new Error(`${window.PAYMENT_ENV_CONFIG.label} SDK 加载失败`));
      document.head.appendChild(script);
    });
    return window.__paymentSdkReady;
  };
})(window, document);
