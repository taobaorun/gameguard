# 设计交付包说明 · v0.1

## 交付性质

本包是「青芽守护 / GameGuard」的产品技术设计、浏览器交互原型、规则测试和只读设备体检工具。

**不是 APK/HAP 安装包。没有实现真实手机的应用监控、防卸载、防强停或系统级全屏拦截。**

## 建议阅读顺序

1. 根目录 `README.md`：启动方式和当前路线。
2. `docs/device-gar-an00.md`：实际目标机型和下一步验证计划。
3. `docs/v0.1-design.md`：产品功能、架构、隐私、家长认证和验收。
4. `docs/wish-reminder.md`：全屏别墅愿望提醒。
5. `docs/anti-tamper-decision.md`、`docs/harmonyos-feasibility.md`：原生鸿蒙路线的能力证据与准入限制。

## 当前技术决策

- 最初按鸿蒙原生系统设计，后续照片确认首台验证机是 **WIKO Hi 畅享 60 5G / GAR-AN00**。
- 官方规格说明为 HarmonyOS Connect 生态设备，发布资料注明 Android 11 底座。因此本机优先验证 Android APK + Device Owner，而不是直接采用原生鸿蒙 MDM 工程。
- 保留当前手机和原桌面，不设置儿童桌面；本轮不要求防御恢复出厂或刷机。
- 用户已通过其他方式提供 **Android 11 / API 30、EmotionUI 12.0.1、ARM64** 等配置，首版 APK 按此基线适配；本项目尚未独立读取验证，Owner 激活条件仍未确认。
- 补充固件字符串中的 `GRA-AN00` 与型号 `GAR-AN00` 有差异；系统上报补丁日期 2020-11-01 与照片标签 2023-05-01 也有差异。详见本机文档，保留来源，不擅自覆盖。
- 已确认手机截图里的 USB 调试开关开启，但调试连接尚未建立。不再让 USB 调试阻塞设计，可后续开发手机本地体检 APK 核对状态；本包不含该 APK。**不能把配置达标写成设备已纳管、系统保护已生效。**
- 手机自保护、系统策略、真实应用启动事件与全屏呈现需分别验证，原型效果不等于平台能力证明。

## 运行网页原型

需要 Python 3，无第三方运行依赖。在解压目录执行：

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory prototype
```

浏览器打开 `http://localhost:8080`。直接预览愿望提醒：`http://localhost:8080/?demo=reminder`。

演示密码为 `246810`，仅用于原型。所有演示修改仅在内存中，刷新重置，不代表真实密码安全实现。

## 测试

规则模型测试需要 Node.js 18+：

```bash
npm test
```

只读设备体检工具的离线测试需要 Python 3：

```bash
python3 -m unittest discover -s tests -p 'test_*.py'
```

本次打包前通过 16 项规则测试及 8 项体检工具测试。这些测试不证明真实手机管控已经实现。

## 设备体检工具

`tools/inspect_device.py` 需要额外安装 Android SDK Platform-Tools，并连接已授权调试的 Android 手机。本包不内置 SDK 或 ADB。

```bash
python3 tools/inspect_device.py --adb /你的/platform-tools/adb
```

工具只查询版本与管理能力状态，不安装应用、不激活管理员、不改桌面、不重置设备，不输出 IMEI、MEID、设备序列号、账号或应用列表。

## 不包含的内容

- 用户提供的手机原始照片、IMEI、MEID、设备序列号。
- ADB 私钥、签名证书、账号凭据及真实家长密码。
- Android SDK、Platform-Tools、浏览器测试依赖、临时日志、缓存。
- 真机执行成功报告、原生应用二进制、正式设备管理授权。

`docs/preview.png` 与 `docs/reminder-preview.png` 是本项目虚构数据原型的界面截图，不是用户手机照片。
