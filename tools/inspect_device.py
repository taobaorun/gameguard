#!/usr/bin/env python3
"""Read-only Android capability inspection; never installs or changes device policy.

Does not collect IMEI, MEID, serial numbers in the report, accounts or app lists.
An Android API being present does not prove Device Owner provisioning is possible.
"""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys


class InspectionError(Exception):
    pass


def find_adb(explicit=None):
    candidates = [explicit, shutil.which("adb")]
    for variable in ("ANDROID_HOME", "ANDROID_SDK_ROOT"):
        if os.environ.get(variable):
            candidates.append(str(Path(os.environ[variable]) / "platform-tools/adb"))
    candidates.extend([
        str(Path.home() / "Library/Android/sdk/platform-tools/adb"),
        str(Path.home() / "Android/Sdk/platform-tools/adb"),
    ])
    for candidate in candidates:
        if candidate and Path(candidate).is_file() and os.access(candidate, os.X_OK):
            return str(candidate)
    raise InspectionError("未找到 adb。请安装 Android SDK Platform-Tools，或通过 --adb 指定 adb 路径。")


def run_command(command):
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=15)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise InspectionError("ADB 查询无法执行或超时；未修改设备数据或管理策略。") from error
    if result.returncode != 0:
        # Do not put raw stderr into the report: it can contain device identifiers.
        raise InspectionError("ADB 查询失败。请检查 USB 连接、手机授权及命令是否受系统支持。")
    return result.stdout.strip()


def select_device(output, selected_serial=None):
    devices = []
    for line in output.splitlines():
        parts = line.split()
        if len(parts) >= 2 and parts[1] in ("device", "unauthorized", "offline", "recovery", "sideload"):
            devices.append((parts[0], parts[1]))
    if selected_serial:
        devices = [device for device in devices if device[0] == selected_serial]
    if not devices:
        raise InspectionError("未检测到目标手机。请用数据线连接并在手机上允许 USB 调试。")
    if len(devices) > 1:
        raise InspectionError("检测到多台设备，请通过 --serial 指定目标；报告不会记录设备序列号。")
    serial, status = devices[0]
    if status == "unauthorized":
        raise InspectionError("手机尚未授权调试，请在手机上确认此电脑的 RSA 授权提示。")
    if status != "device":
        raise InspectionError("目标设备不在正常在线状态，请先正常开机并检查连接。")
    return serial


def owner_status(raw):
    if re.search(r"^\s*Device Owner:\s*$", raw, re.MULTILINE):
        return "present"
    if "Device Policy Manager state:" in raw:
        return "not_reported"  # Not proof of successful future provisioning.
    return "unknown"


def build_report(query):
    properties = {
        "manufacturer": "ro.product.manufacturer",
        "model": "ro.product.model",
        "firmware_build": "ro.build.display.id",
        "android_release": "ro.build.version.release",
        "android_sdk": "ro.build.version.sdk",
        "security_patch": "ro.build.version.security_patch",
    }
    report = {key: query(["shell", "getprop", prop]) or None for key, prop in properties.items()}
    sdk = report["android_sdk"]
    report["android_sdk"] = int(sdk) if sdk and sdk.isdecimal() else None
    optional_queries = {
        "device_admin_feature": ["shell", "pm", "has-feature", "android.software.device_admin"],
        "device_provisioned": ["shell", "settings", "get", "global", "device_provisioned"],
        "user_setup_complete": ["shell", "settings", "get", "secure", "user_setup_complete"],
    }
    for key, command in optional_queries.items():
        try:
            report[key] = query(command) or "unknown"
        except InspectionError:
            report[key] = "unknown"
    try:
        # Parse locally; never persist the raw service dump or its admin details.
        report["device_owner"] = owner_status(query(["shell", "dumpsys", "device_policy"]))
    except InspectionError:
        report["device_owner"] = "unknown"
    report["user_control_disabled_api_available_by_sdk"] = (
        report["android_sdk"] >= 30 if report["android_sdk"] is not None else None
    )
    report["device_owner_activation"] = "not_verified"
    report["protection_effectiveness"] = "not_verified"
    report["notes"] = [
        "仅查询系统版本、设备管理特性与设置完成状态；未安装应用、修改桌面或改变管理策略。",
        "API 30+ 只说明存在相关标准接口，不证明本机允许激活 Device Owner 或策略已经生效。",
        "not_reported 表示此查询未报告 Device Owner，不能据此认定可以直接激活。",
        "本报告不包含 IMEI、MEID、设备序列号、账号或已安装应用列表。",
    ]
    return report


def main(argv=None):
    parser = argparse.ArgumentParser(description="读取当前手机的 Android 管理能力基线，不修改手机")
    parser.add_argument("--adb", help="adb 可执行文件路径")
    parser.add_argument("--serial", help="多设备时指定目标；序列号不写入报告")
    args = parser.parse_args(argv)
    try:
        adb = find_adb(args.adb)
        serial = select_device(run_command([adb, "devices"]), args.serial)
        report = build_report(lambda command: run_command([adb, "-s", serial, *command]))
    except InspectionError as error:
        print(json.dumps({"status": "blocked", "reason": str(error)}, ensure_ascii=False, indent=2), file=sys.stderr)
        return 2
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
