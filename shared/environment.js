(function (window, document) {
  "use strict";

  const encodedEnvironments = "eyJsb2NhbCI6eyJsYWJlbCI6IuacrOWcsOW8gOWPkSIsInNka1VybCI6Imh0dHA6Ly9sb2NhbGhvc3Q6OTAwMC9qc3Nkay9nY2NwYXkucGF5bWVudC5zZGsuMS4wLjAuanMifSwic2dfc2FuZGJveCI6eyJsYWJlbCI6IlNHYXRlIOaymeeuseeOr+WigyIsInNka1VybCI6Imh0dHBzOi8vaDUtZGV2LmdjY3BheS5jbi9qc3Nkay9nY2NwYXkucGF5bWVudC5zZGsuMS4wLjAuanMifSwic2dfcHJvZCI6eyJsYWJlbCI6IlNHYXRlIOeUn+S6p+eOr+WigyIsInNka1VybCI6Imh0dHBzOi8vY2FzaGllci5zZ2F0ZS5zYS9qc3Nkay9nY2NwYXkucGF5bWVudC5zZGsuMS4wLjAuanMifSwic2Rfc2FuZGJveCI6eyJsYWJlbCI6IlNhdWRpUGF5cyDmspnnrrHnjq/looMiLCJzZGtVcmwiOiJodHRwczovL2Nhc2hpZXItdWF0LnNhdWRpcGF5cy5jbi9qc3Nkay9zYXVkaXBheXMucGF5bWVudC5zZGsuMS4wLjAuanMifSwic2RfcHJvZCI6eyJsYWJlbCI6IlNhdWRpUGF5cyDnlJ/kuqfnjq/looMiLCJzZGtVcmwiOiJodHRwczovL2Nhc2hpZXIuc2F1ZGlwYXlzLmNvbS9qc3Nkay9zYXVkaXBheXMucGF5bWVudC5zZGsuMS4wLjAuanMifX0=";
  const environmentBytes = Uint8Array.from(atob(encodedEnvironments), (character) => character.charCodeAt(0));
  const environments = JSON.parse(new TextDecoder().decode(environmentBytes));
  const defaultEnvironment = "sg_sandbox";
  const requestedEnvironment = new URLSearchParams(window.location.search).get("_env");
  const activeEnvironment = requestedEnvironment && environments[requestedEnvironment]
    ? requestedEnvironment
    : defaultEnvironment;

  window.PAYMENT_ENVIRONMENTS = environments;
  window.PAYMENT_ENV = activeEnvironment;
  window.PAYMENT_ENV_CONFIG = environments[activeEnvironment];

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

  if (requestedEnvironment && environments[requestedEnvironment]) {
    document.addEventListener("DOMContentLoaded", () => {
      document.querySelectorAll('a.back-link[href="index.html"]').forEach((link) => {
        link.href = `index.html?_env=${encodeURIComponent(activeEnvironment)}`;
      });
    });
  }
})(window, document);
