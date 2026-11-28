# 首台验证机：WIKO Hi 畅享 60 5G（GAR-AN00）

## 1. 已确认的信息

用户提供的关于手机照片显示：

| 项目 | 内容 |
| --- | --- |
| 设备名称 | Hi 畅享 60 5G |
| 型号 | GAR-AN00 |
| 固件版本号 | 12.0.1.130(C12E9R3P1) |
| 界面所示版本 | 12.0.1 |
| 处理器 | 天玑 700 |
| 屏幕分辨率 | 1600 × 720 |
| 内核版本 | 4.14.186+ |
| 照片中的安全补丁标签 | 2023 年 5 月 1 日 |

**不在项目中保存用户照片、IMEI、MEID 或其他唯一设备标识。** 后续截图应遮挡这些字段。

### 用户补充的本机配置

以下为用户通过其他方式获取并提供的配置，用于设计适配；本项目的 ADB 工具尚未独立读取验证，不将其当作管理策略已生效的证据。

| 项目 | 用户提供值 |
| --- | --- |
| Android / SDK | Android 11 / API 30 |
| 系统界面 | EmotionUI 12.0.1 |
| 固件字符串 | `GRA-AN00 12.0.1.130(C12E9R3P1)` |
| 处理器 | MT6833V/ZA，8 核，6 核 2.0 GHz + 2 核约 2.2 GHz |
| CPU 架构 | ARM64，兼容 32 位 ARM |
| 系统识别内存 | 约 7.5 GiB |
| 用户存储分区 | 约 109 GiB |
| 屏幕 | 720 × 1600，60 Hz |
| 内核 | 4.14.186+ |
| 系统上报补丁日期 | 2020-11-01 |
| 安全状态 | Bootloader 锁定、启动校验正常、数据已加密（用户提供） |

当前可用内存、存储、电量和温度属于瞬时状态，不作为权限可用性的依据。

**保留两项来源差异，不擅自改值：**

- 型号照片和用户型号字段均为 `GAR-AN00`，补充固件字符串前缀为 `GRA-AN00`，需后续核对。当前不据此更改目标机型。
- 关于手机照片中的补丁标签为 2023-05-01，补充系统上报值为 2020-11-01。两者暂分别记录；不将任一值直接视为安全更新完整性的证明，也不据此断言固件真假。

### 品牌与系统底座核查

- [WIKO 官方规格](https://www.wiko.com/phones/hi_changxiang_60_5g_specs)将该机系统描述为“基于开源代码开发的操作系统，具备鸿蒙分布式能力，并获得了 HarmonyOS Connect 认证”。
- [IT之家发布报道](https://www.ithome.com/0/688/579.htm)明确给出型号 GAR-AN00，并注明发布时系统为 Android 11。
- `HarmonyOS Connect` 是互联生态认证，不能当成运行 HarmonyOS 5/6 原生系统的证明。
- 照片上的 `12.0.1` 是厂商版本标识，不能直接等同 Android 12 或鸿蒙原生 API Level。

**当前决策**：按用户提供的 Android 11 / API 30 确定首版 APK 适配基线，优先验证标准 Android 设备管理接口，不按 HarmonyOS 原生 ArkTS/MDM 工程直接开发。后续可通过安装只读体检 APK 在手机本地核对 SDK 和管理状态，不把 USB 调试连接作为继续设计的前提。厂商裁剪、Owner 激活条件与真实策略效果仍未验证。

此前关于华为原生 MDM 的企业证书限制，仍适用于相应平台，但不能直接拿来判定本机 Android Device Owner 路线不可行。

## 2. 固定用户约束

- 使用当前这台手机，不建议换机来回避问题。
- 不设置儿童桌面，不替换系统 Launcher。
- 不把恢复出厂、刷机作为本轮需要防御的绕过场景。
- 知道儿童手机锁屏密码，不应自动获得家长管理权限。
- 家长必须有独立、安全、可恢复的正常解除流程。

注意：“不防恢复出厂绕过”与“首次激活管理是否需要初始化”是两个问题。本轮检测不重置设备、不删账号；如激活条件要求这些操作，必须明确告知、备份并另获确认，不能默默执行。

## 3. 本机优先验证路线

```text
保持原来的手机桌面
        ↓
Android APK（家长管理、孩子查看、愿望提醒）
        ↓
自研 DPC，检查是否可合法激活为 Device Owner
        ↓
DevicePolicyManager 的系统策略
```

Device Owner 是设备管理身份，不是桌面应用，不要求替换 Launcher。不需要因为界面体验而强加儿童桌面。

候选能力（均不是当前已生效状态）：

| 需求 | 标准 Android 线索 | 本机状态 |
| --- | --- | --- |
| 防卸载 | `DevicePolicyManager.setUninstallBlocked` | 待验证 |
| 防强停、防清数据 | `setUserControlDisabledPackages`，API 30+ | 用户提供的 SDK 满足接口版本要求；Owner 权限与真实效果未验证 |
| 游戏安装限制 | Device Owner 对应安装/用户限制策略，按安装来源测试 | 待验证 |
| 已安装游戏限制 | `setPackagesSuspended` 等系统策略，核对不能暂停的系统包与返回结果 | 待验证 |
| 家长独立认证 | 管理组件验证口令/授权，不信任儿童锁屏凭据 | 未实现 |
| 愿望全屏提醒 | APK 内提醒页；自动启动事件与前台呈现路径另验 | 当前仅网页模拟 |

参考：[Android DevicePolicyManager 官方文档](https://developer.android.com/reference/android/app/admin/DevicePolicyManager)。

仅存在 DeviceAdminReceiver 或 Android API，不等于已经获得 Device Owner。普通设备管理员可被用户撤销，不能当成强保护完成。

### 激活条件是第一道关

需验证该固件保留完整 Device Policy 管理能力、是否已有其他管理者、账号/用户与初始化状态是否允许激活。开发调试方式的成功，也不能自动证明未来面向所有家庭用户的部署方式和商用发行都成立。

不能把 Google 的企业云管理 API 当作不需准入的通用家庭服务；本次先验证本机 Android 平台接口，不引入 Google EMM/Android Management API。

如 Owner 无法激活，或强停/清数据/撤销管理存在正常设置内的绕过，不得悄悄换成无障碍遮挡设置并标记为“已保护”。应记录失败项，再与用户决定是否接受较弱范围。

## 4. 只读体检：ADB 是可选渠道

已增加电脑端工具：`tools/inspect_device.py`。目前尚未建立 ADB 调试连接，不再让硬件参数收集阻塞后续 APK 设计。另一个后续待开发渠道是手机本地的体检 APK，用于读取 SDK、`FEATURE_DEVICE_ADMIN`、当前应用是否为 Owner 等，不需要先连通 ADB。

**本包尚不包含该体检 APK。** 体检应用可以发现和报告状态，但不能自行把普通应用升级为 Device Owner。

需要电脑安装 Android SDK Platform-Tools，手机通过 USB 连接并允许这台电脑调试。**调试用于首次检查与开发，不是正式运行必须长期开启的条件。** 强保护方案还需要验证调试设置能否被孩子重新打开并用于撤销管理。

```bash
python3 tools/inspect_device.py
# 如 adb 不在 PATH：
python3 tools/inspect_device.py --adb /你的/platform-tools/adb
# 多设备时：
python3 tools/inspect_device.py --adb /你的/platform-tools/adb --serial 目标序列号
```

工具只查询：

- 厂商、型号、固件、Android release / SDK、安全补丁。
- `android.software.device_admin` 系统特性。
- 初始化状态。
- Device Policy 服务是否报告已有 Device Owner；只输出保守状态，不保存原始服务转储。

不安装 APK、不激活/撤销管理员、不更换桌面、不修改设置、不重置、不删除账号，也不读取应用列表或收集 IMEI、MEID、设备序列号。

若报告 SDK >= 30，只能说明标准接口版本条件达到，不代表策略可调用或本机可以激活 Owner。`device_owner_activation` 和 `protection_effectiveness` 始终保持 `not_verified`，直到单独完成真机验证。

## 5. 下一里程碑：防护最小闭环

1. 按用户提供的 API 30 继续设计；用手机本地体检 APK 或可用的 ADB 核对设备管理特性与 Owner 状态，不再重复收集 CPU、内存等硬件参数。
2. 创建 Android APK 验证工程，不改桌面；首版适配基线为 API 30，targetSdk 按实际开发/发行要求确定，不故意降级以绕过系统限制。先显示真实能力状态，不伪造绿色“已生效”。
3. 向家长解释激活及退出后果，单独确认后才尝试 Owner 激活；操作前核实前置条件，不自动删账号或重置。
4. 有 Owner 后验证禁止卸载与禁止用户控制策略，读回结果并逐项实际尝试。
5. 错误家长凭据无法撤销；正确家长凭据能正常解除并卸载，不留无法恢复的设备。
6. 再增加游戏时段与愿望提醒。提醒页与真正系统拦截分开验证。

照片与补充配置已足以确定首版 APK 的 Android 11 / API 30 适配基线，但**没有完成 Owner 激活或防护验收**。Bootloader 锁定、数据加密和 SDK 达标都不能代替管理权限。
