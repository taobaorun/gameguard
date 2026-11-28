# 鸿蒙平台能力：已知线索与待验证项

## 结论先行

**最新决策见 [防卸载与防关停技术确认](anti-tamper-decision.md)。本次已经读取华为商用文档：防卸载、防关停有正式接口，但企业 MDM 明确仅限企业场景，不能直接作为普通家庭应用的发行方案。**

1. 应用自己设置一个管理员密码，**不能**获得系统设备管理权限。
2. 不能把 Android 的 Device Owner、AccessibilityService 或 APK 方案直接套到 HarmonyOS 5/6 原生系统。
3. OpenHarmony 存在企业设备管理相关接口，但 **OpenHarmony ≠ 华为商用 HarmonyOS 的可用权限和授权政策**。
4. “公开 API”不代表任何应用都能调用。管理员身份、受限权限、系统能力、签名/证书、设备版本与部署资格都可能是前提。
5. 当前项目尚未拿到华为授权、目标机或 SDK，**所有真实系统管控能力均未验证**。

## 参考资料与检索边界

本次补充核查已通过浏览器读取华为商用文档正文：

- [华为 MDM Kit 开发指南](https://developer.huawei.com/consumer/cn/doc/harmonyos-guides/mdm-kit-guide)
- [华为应用管理](https://developer.huawei.com/consumer/cn/doc/harmonyos-references/js-apis-enterprise-applicationmanager)：不可关停应用名单在手机上标注 API 22+。
- [华为包管理](https://developer.huawei.com/consumer/cn/doc/harmonyos-references/js-apis-enterprise-bundlemanager)：禁止卸载名单在手机上标注 API 12+。
- [华为管理员管理](https://developer.huawei.com/consumer/cn/doc/harmonyos-references/js-apis-enterprise-adminmanager)：解除自身激活的角色/权限有版本差异。
- [企业 MDM 证书与 Profile 申请](https://developer.huawei.com/consumer/cn/doc/doccenter-getting-started/agc-help-enterprise-mdm-cert-0000002283256801)：明确企业场景、HEM 纳管、受邀证书与发行限制。

早期设计还读取了 OpenHarmony 官方组织维护的 SDK 类型声明。以下 master 链接仅作补充线索，落地必须使用目标 SDK 对应版本，不能把 master 最新版本当作设备已支持。

- [applicationManager 类型声明](https://github.com/openharmony/interface_sdk-js/blob/master/api/%40ohos.enterprise.applicationManager.d.ts)
- [bundleManager 类型声明](https://github.com/openharmony/interface_sdk-js/blob/master/api/%40ohos.enterprise.bundleManager.d.ts)
- [adminManager 类型声明](https://github.com/openharmony/interface_sdk-js/blob/master/api/%40ohos.enterprise.adminManager.d.ts)
- [usageStatistics 类型声明](https://github.com/openharmony/interface_sdk-js/blob/master/api/%40ohos.resourceschedule.usageStatistics.d.ts)
- [华为开发者文档入口](https://developer.huawei.com/consumer/cn/doc/)

早期请求部分华为地址返回 HTTP 403；本次改用正确的 `js-apis-enterprise-*` 地址并通过浏览器读取动态正文，已核实上述商用接口和准入限制。**文档支持不等于目标机已授权或已实测；家庭场景也不能自动适用企业准入。**

## 候选接口核查表

| 需求 | OpenHarmony 候选线索 | 声明中的条件/语义 | 尚需核实 |
| --- | --- | --- | --- |
| 禁止游戏运行 | `enterprise.applicationManager.addDisallowedRunningBundlesSync` | 声明标注 since 12；`ENTERPRISE_MANAGE_APPLICATION`；已激活管理员及 EDM 系统能力。声明描述：加入禁用列表后，正在运行的应用会被终止 | 目标 HarmonyOS 是否开放；权限来源；机型表现；切换策略延迟；厂商是否允许家庭用途 |
| 安装白名单 | `enterprise.bundleManager.addAllowedInstallBundlesSync` | 受企业安装策略权限保护；名单针对应用身份 | 具体安装入口、存量应用、更新、恢复、应用商店、账号空间覆盖；名单依赖与容量 |
| 禁止指定应用安装 | `enterprise.bundleManager.addDisallowedInstallBundlesSync` | `ENTERPRISE_SET_BUNDLE_INSTALL_POLICY`，管理员与系统能力前提 | 对变体和未知应用无天然覆盖；不用于宣称自动识别所有游戏 |
| 禁止卸载设备端 | `enterprise.bundleManager.addDisallowedUninstallBundlesSync` | 声明标注 since 12；`ENTERPRISE_SET_BUNDLE_INSTALL_POLICY`；按当前/指定用户作用 | 是否允许保护管理员自身；系统设置/其他卸载路径；取消策略后能否正常卸载 |
| 激活管理员 | `enterprise.adminManager.enableAdmin` | 本次所读声明标注 `@systemapi`，权限 `MANAGE_ENTERPRISE_DEVICE_ADMIN`；普通第三方自行调用不能视为合法激活路线 | 厂商批准的开通、绑定、发行及解除路径；是否只限企业用途；不得以开发调试激活替代生产能力 |
| 读取第三方前台事件 | `resourceschedule.usageStatistics.queryBundleEvents` 等 | 所读声明要求 `BUNDLE_ACTIVE_INFO`，相关查询带系统 API 标记/权限前提 | 华为对应 SDK 是否有可获准的替代接口；能否实时获得可靠前后台事件，不只是延迟统计 |
| 防划掉/强停/停用 | 华为 `applicationManager.addUserNonStopApps`，手机 API 22+ | `ENTERPRISE_MANAGE_APPLICATION`；官方明确任务中心不可上滑关闭、强停灰置、停用无效 | 目标机、受管权限与每个用户/分身实例；不代表系统永不回收 |
| 后台冻结豁免 | `applicationManager.addFreezeExemptedApps`，API 22+ | 管理权限前提，独立于防卸载和防关停 | 不把冻结豁免等同无限后台执行或永驻 |
| 防清数据/撤销管理 | 尚未确认完整保护链 | 不能由禁止卸载/不可关停接口推导；系统解除管理是独立入口 | 孩子仅有锁屏密码能否清数据、重设家长口令或解绑；任一路可绕过就不满足硬要求 |
| 永驻与定时阻断 | 不能由 EDM 接口的存在推出 | 后台执行须遵守平台机制 | 额度到点、时段开始/结束、重启后的调度机制及可靠性 |

### 应用身份注意事项

本次读取的运行/安装策略接口文档中，部分参数虽然命名为 `appIds`，并不是任意包名字符串：较旧 API 接收 appId，较新 API 支持 appIdentifier，部分较新接口推荐后者。具体行为必须查目标 SDK。

数据层同时记录 bundleName、签名身份和平台规定的策略 ID，并通过 SDK 解析后提交；不直接把 UI 的应用名称或网页原型的 `space` 等演示 ID 传给系统。

### 启动监控不等于启动拦截

- 应用启动回调、使用统计、运行禁止策略是三个不同的能力。
- 能读累计时长，不代表能在打开瞬间检测；能收到事件，也不代表可以关闭其他进程。
- 需要证明“可靠计时来源 + 经许可的后台触发 + 系统执行 + 生效校验”整条链路。
- 没有启动来源时，仍可能按明确时段预置禁止运行策略，但不能因此声称精确按累计时长拦截。
- 没有系统允许的界面唤起路径时，不设计“每次游戏启动都自动覆盖自定义锁屏页”。

## 前置验证实验（必须记录证据）

每份记录至少包含：机型、系统完整版本、SDK/API、签名与权限配置、部署方式、调用入参摘要、返回码、策略读回、实际用户行为结果、重启后结果。不得记录口令/密钥。

### G0：合法部署

- 官方企业 MDM 证书规则已明确仅企业场景，手机需 HEM 纳管且不能在华为应用市场公开/非公开发布。家庭产品必须另获明确适用的合作/授权路线，不能默认可用。
- 确认激活是否要求重置设备、组织登记、特定系统配置或合作资质。
- 用正式可部署的配置验证，而不是只在模拟器、系统签名测试机或 ADB 调试场景验证。
- 不通过：强管控版停止；如改做提醒工具，重新告知需求缺口。

### G1：运行与计时

- 选择无关紧要的测试应用验证加入/移除运行禁用列表，包含已经前台运行时的行为。
- 测试开屏、锁屏、分屏、后台、断网、杀进程、重启，确认用时来源和调度仍满足要求。
- 记录达到额度与真实禁止运行之间的延迟分布，而不是只测一次成功。
- 不通过：不能宣称实时限时；只能做已证实的静态/时段策略。

### G2：安装控制

- 分别验证应用商店、文件来源、分享/恢复、更新与可用其他安装路径。
- 确认白名单、黑名单互斥/冲突规则，不在未知状态叠加策略。
- 验证学习工具及必要更新未被误阻断，原已安装游戏使用运行策略处理。

### G3：防绕过

- 独立测试：系统卸载、设置强行停止、清数据、撤销管理员、收回权限、改变后台电池设置、重启。
- 测试应用分身、第二用户/访客、系统时间/时区改变、系统升级。
- 只要任一路可轻易停用，就记录边界并降级，不能用绿色“不可停用”开关掩盖。

### G4：合法退出与恢复

- 正确家长凭据可以解除本应用拥有的策略并退出管理；错误凭据不能。
- 测试中断后重试，不留无法使用/无法卸载的半管理状态。
- 明确忘记密码、家长更换设备、出售手机的恢复与退出路径。
- Recovery、刷机、厂商特权行为仅记录产品边界，不承诺全面阻止。

## 建议的能力返回结构（设计伪代码）

```text
Capability {
  id: runPolicy | installPolicy | uninstallPolicy | preventForceStop | preventClearData | protectEnrollment | usageEvents | scheduler
  availability: unknown | unsupported | permissionRequired | available
  evidence: SDK版本 / 授权 / 最近实测结果
  verifiedAt
  reason
}
```

`available` 仍不等于某条具体策略当前已执行成功；策略另有 `desired/applied/verified/error` 状态。网页原型只模拟这两类状态，不能成为平台可行性的证明。
