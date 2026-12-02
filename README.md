# Payment JS SDK 示例

在 SGate 沙箱试用支付组件，并查看可复制的商户接入代码。

| 支付方式 | 示例 | `paymentType` |
| --- | --- | --- |
| 银行卡 | [card-payment.html](card-payment.html) | `cardpay` |
| Apple Pay | [apple-pay.html](apple-pay.html) | `applepay` |
| STC Pay | [stc-pay.html](stc-pay.html) | `stcpay` |
| Tabby | [tabby.html](tabby.html) | `tabby` |
| Tamara | [tamara.html](tamara.html) | `tamara` |

## 准备订单

商户服务端调用 [在线支付下单]，在 `POST /pay/merchant/createOrder` 请求中传入 `orderType: "online_payin"`、`cashierIsSdk: "1"` 和商户结果页的 `frontRedirectUrl`。确认商户及订单支持要测试的支付方式，将响应中的 `data.orderId` 填入首页。沙箱卡片和账户见 [测试卡与测试账户]。

## 运行和复制示例

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

访问 [本地首页](http://127.0.0.1:8080/) 并选择支付方式，也可直接打开 `card-payment.html?orderId=YOUR_ORDER_ID`。左侧支付区显示订单号、交易币种和交易金额，币种和金额在 SDK 初始化成功后填入。中间 **HTML** 和 **JavaScript** 标签分别提供支付节点与接入代码。右侧接入文档说明如何引入 SDK。

商户接入说明见 [Payment JS SDK 商户文档]。Apple Pay 测试需使用 HTTPS 和具备 Apple Pay 能力的设备及浏览器，正式接入前需完成收银台域名配置。

## 支付组件与结果

- 用 `new PaymentSDK(orderId, paymentType, "online_payin", iframe3DSFlag, contentLanguage)` 创建实例。第四个参数默认 `true`，用于银行卡 3DS 和 STC Pay 收银台的内嵌设置，部分 3DS 路由会整页打开。第五个参数支持 `en-US` 和 `ar-SA`，默认 `en-US`。
- 在调用 `init(options)` 前注册 `paymentSuccess` 和 `paymentError`。处理抛出的异常以及初始化未返回结果的情况。初始化成功后，由商户按钮调用 `submit()`。Apple Pay 通过 SDK 渲染的按钮触发。
- 银行卡的邮箱字段可选。银行卡和 STC Pay 开启内嵌验证时，提供独立的外层 `container`。Tabby 和 Tamara 需要邮箱和手机号，提交后在当前页面打开分期渠道。STC Pay、Tabby 和 Tamara 输入以 `5` 开头的 9 位沙特本地手机号。
- `paymentSuccess` 用于更新当前页面。跳转流程通过下单时的 `frontRedirectUrl` 回到商户结果页。商户应通过 [交易结果查询] 或验签后的 [异步通知] 确认最终状态。结果未确认时先查单，再决定是否继续支付。
- `paymentError` 的回执可能多次触发，且文案可能位于 `message` 或 `error`。示例优先展示已有文案，并对重复提示去重。

## 账户保存与样式

银行卡、STC Pay、Tabby 和 Tamara 示例显式传入 `saveAccount: false`。支持该配置的 SDK 默认开启账户信息保存与回填，设为 `false` 会关闭当前实例的保存与回填，并保留已有缓存。支付仍需要浏览器存储可用。

使用页面 CSS 定制外层容器和布局，通过 `init()` 的字段配置传入 `placeholder` 和 `styles` 定制 iframe 内部输入框。样式属性使用 `font-size` 等 CSS 写法，占位符颜色使用 `placeholderColor`。外层支付容器应留出足够空间展示内嵌验证页。

[在线支付下单]: https://docs.sgate.sa/zh/v2/payinApi/payment/paymentCashier.html
[测试卡与测试账户]: https://docs.sgate.sa/zh/v2/payinApi/appendix/appendix.html
[Payment JS SDK 商户文档]: https://docs.sgate.sa/zh/v2/payinApi/payment/cashierSDK.html
[交易结果查询]: https://docs.sgate.sa/zh/v2/payinApi/tradeResult/transactionQuery.html
[异步通知]: https://docs.sgate.sa/zh/v2/payinApi/tradeResult/tradeCallBack.html
