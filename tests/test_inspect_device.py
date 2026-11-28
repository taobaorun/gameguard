"""Offline tests for the read-only probe. No adb or connected phone required."""
import importlib.util
from pathlib import Path
import unittest

SPEC = importlib.util.spec_from_file_location("inspect_device", Path(__file__).parents[1] / "tools/inspect_device.py")
probe = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(probe)


class InspectDeviceTests(unittest.TestCase):
    def test_single_authorized_device(self):
        self.assertEqual(probe.select_device("List of devices attached\nexample device\n"), "example")

    def test_unauthorized_and_missing_and_multiple(self):
        for output in ["List of devices attached\n", "example unauthorized", "one device\ntwo device"]:
            with self.subTest(output=output), self.assertRaises(probe.InspectionError):
                probe.select_device(output)

    def test_explicit_device_selection(self):
        self.assertEqual(probe.select_device("one device\ntwo device", "two"), "two")

    def test_owner_dump_is_conservative(self):
        self.assertEqual(probe.owner_status("Device Policy Manager state:\n Device Owner:\n admin=ComponentInfo{example}"), "present")
        self.assertEqual(probe.owner_status("Device Policy Manager state:\n"), "not_reported")
        self.assertEqual(probe.owner_status("permission denied"), "unknown")

    def report_for_sdk(self, sdk):
        commands = []
        def query(command):
            commands.append(command)
            if command == ["shell", "getprop", "ro.build.version.sdk"]:
                return sdk
            if command == ["shell", "dumpsys", "device_policy"]:
                return "Device Policy Manager state:\n"
            return "test"
        return probe.build_report(query), commands

    def test_api30_is_not_a_claim_of_activation(self):
        report, _ = self.report_for_sdk("30")
        self.assertTrue(report["user_control_disabled_api_available_by_sdk"])
        self.assertEqual(report["device_owner_activation"], "not_verified")
        self.assertEqual(report["protection_effectiveness"], "not_verified")

    def test_older_or_unknown_sdk(self):
        self.assertFalse(self.report_for_sdk("29")[0]["user_control_disabled_api_available_by_sdk"])
        self.assertIsNone(self.report_for_sdk("")[0]["user_control_disabled_api_available_by_sdk"])

    def test_only_allowlisted_read_queries_are_used(self):
        _, commands = self.report_for_sdk("30")
        for command in commands:
            self.assertEqual(command[0], "shell")
            self.assertTrue(
                command[1] == "getprop" and len(command) == 3
                or command == ["shell", "pm", "has-feature", "android.software.device_admin"]
                or command == ["shell", "settings", "get", "global", "device_provisioned"]
                or command == ["shell", "settings", "get", "secure", "user_setup_complete"]
                or command == ["shell", "dumpsys", "device_policy"]
            )
        self.assertNotIn("serial", str(commands).lower())
        self.assertNotIn("account", str(commands).lower())

    def test_optional_query_failure_does_not_claim_support(self):
        def query(command):
            if command[1] == "getprop":
                return "30" if command[-1] == "ro.build.version.sdk" else "test"
            raise probe.InspectionError("unsupported")
        report = probe.build_report(query)
        self.assertEqual(report["device_admin_feature"], "unknown")
        self.assertEqual(report["device_owner"], "unknown")


if __name__ == "__main__":
    unittest.main()
