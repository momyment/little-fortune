#!/usr/bin/env python3
"""Unit tests for scripts/scrape_daily.py collection, wait, and off-air logic."""

from __future__ import annotations

import datetime as dt
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scrape_daily as s  # noqa: E402
import write_api as api  # noqa: E402


def dump(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


class FakeDateTime(dt.datetime):
    """dt.datetime subclass allowing deterministic KST 'now' in tests."""

    current_now: dt.datetime = dt.datetime(2026, 12, 31, 6, 35, tzinfo=s.KST)

    @classmethod
    def now(cls, tz=None):
        if tz is None:
            return cls.current_now.replace(tzinfo=None)
        return cls.current_now.astimezone(tz)


class ScrapeDailyTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        dump(self.root / "fortune-index.json", {"2026-12-29": "OLD"})
        (self.root / "fortunes").mkdir(parents=True, exist_ok=True)
        (self.root / "fortunes" / "2026-12-29.jpg").write_bytes(b"\xff\xd8\xff" + b"0" * 60000)
        dump(
            self.root / "horoscope-editions.json",
            [{"date": "2026-12-29", "entries": [{"rank": 1, "sign": "양자리", "summary": "ok", "lucky": "물"}]}],
        )
        dump(self.root / "scripts" / "glossary.json", {"lucky": {}})
        dump(self.root / "scripts" / "translate-cache.json", {})
        api.write_api(str(self.root), updated_at="2026-12-29T00:00:00Z")

    def tearDown(self):
        self.tmp.cleanup()

    def _seed_fortune(self, day: str, shortcode: str = "Dhk8Rv4D2qE") -> None:
        idx = json.loads((self.root / "fortune-index.json").read_text())
        idx[day] = shortcode
        dump(self.root / "fortune-index.json", idx)
        (self.root / "fortunes" / f"{day}.jpg").write_bytes(b"\xff\xd8\xff" + b"1" * 60000)

    def test_already_collected_does_not_rewrite_api_or_fetch(self):
        self._seed_fortune("2026-12-29", "OLD")
        before = (self.root / "api/v1/horoscope/editions.json").read_text()
        before_fortunes = (self.root / "api/v1/fortunes/index.json").read_text()
        with mock.patch.object(s, "fetch_instagram_post") as ig, mock.patch.object(
            s, "fetch_abc_feed"
        ) as abc:
            rc = s.main(["--date", "2026-12-29", "--wait-minutes", "0", "--root", str(self.root)])
        self.assertEqual(rc, 0)
        ig.assert_not_called()
        abc.assert_not_called()
        self.assertEqual((self.root / "api/v1/horoscope/editions.json").read_text(), before)
        self.assertEqual((self.root / "api/v1/fortunes/index.json").read_text(), before_fortunes)

    def test_fortune_only_update_keeps_horoscope_api_untouched(self):
        horoscope_before = (self.root / "api/v1/horoscope/editions.json").read_text()
        FakeDateTime.current_now = dt.datetime(2026, 12, 31, 10, 0, tzinfo=s.KST)
        with mock.patch.object(s.dt, "datetime", FakeDateTime), mock.patch.object(
            s, "fetch_instagram_post", return_value={"shortcode": "NEW123", "image_url": "https://x/a.jpg"}
        ), mock.patch.object(
            s, "http_get", return_value=b"\xff\xd8\xff" + b"2" * 60000
        ), mock.patch.object(
            s, "fetch_abc_feed", return_value=(dt.date(2026, 12, 29), None)
        ), mock.patch.object(
            s, "fetch_abc_scheduled_offair", return_value=False
        ):
            rc = s.main(["--date", "2026-12-31", "--wait-minutes", "0", "--root", str(self.root)])
        self.assertEqual(rc, 0)
        self.assertEqual((self.root / "api/v1/horoscope/editions.json").read_text(), horoscope_before)
        fortunes_api = json.loads((self.root / "api/v1/fortunes/index.json").read_text())
        self.assertIn("2026-12-31", fortunes_api["fortunes"])
        offair_api = json.loads((self.root / "api/v1/horoscope/offair.json").read_text())
        self.assertIn("2026-12-31", offair_api["dates"])

    def test_early_morning_wait0_returns_2_when_abc_not_published(self):
        self._seed_fortune("2026-12-31")
        FakeDateTime.current_now = dt.datetime(2026, 12, 31, 6, 35, tzinfo=s.KST)
        with mock.patch.object(s.dt, "datetime", FakeDateTime), mock.patch.object(
            s, "fetch_abc_feed", return_value=(dt.date(2026, 12, 29), None)
        ), mock.patch.object(
            s, "fetch_abc_scheduled_offair", return_value=False
        ):
            rc = s.main(["--date", "2026-12-31", "--wait-minutes", "0", "--root", str(self.root)])
        self.assertEqual(rc, 2)

    def test_scheduled_offair_exits_0_at_0635_without_waiting(self):
        self._seed_fortune("2026-12-31")
        FakeDateTime.current_now = dt.datetime(2026, 12, 31, 6, 35, tzinfo=s.KST)
        with mock.patch.object(s.dt, "datetime", FakeDateTime), mock.patch.object(
            s, "fetch_abc_feed", return_value=(dt.date(2026, 12, 29), None)
        ), mock.patch.object(
            s, "fetch_abc_scheduled_offair", return_value=True
        ), mock.patch("time.sleep") as sleep_mock:
            rc = s.main(["--date", "2026-12-31", "--wait-minutes", "105", "--root", str(self.root)])
        self.assertEqual(rc, 0)
        sleep_mock.assert_not_called()
        offair_api = json.loads((self.root / "api/v1/horoscope/offair.json").read_text())
        self.assertEqual(offair_api["dates"], ["2026-12-31"])

    def test_after_cutoff_offair_exits_0_without_sleeping(self):
        self._seed_fortune("2026-12-31")
        FakeDateTime.current_now = dt.datetime(2026, 12, 31, 11, 30, tzinfo=s.KST)
        with mock.patch.object(s.dt, "datetime", FakeDateTime), mock.patch.object(
            s, "fetch_abc_feed", return_value=(dt.date(2026, 12, 29), None)
        ) as abc, mock.patch.object(
            s, "fetch_abc_scheduled_offair", return_value=False
        ), mock.patch("time.sleep") as sleep_mock:
            rc = s.main(["--date", "2026-12-31", "--wait-minutes", "105", "--root", str(self.root)])
        self.assertEqual(rc, 0)
        self.assertEqual(abc.call_count, 1)
        sleep_mock.assert_not_called()

    def test_wait_until_cutoff_caps_sleep_and_succeeds_offair(self):
        self._seed_fortune("2026-12-31")
        FakeDateTime.current_now = dt.datetime(2026, 12, 31, 8, 55, tzinfo=s.KST)
        sleeps: list[float] = []

        def fake_sleep(secs: float) -> None:
            sleeps.append(secs)
            FakeDateTime.current_now += dt.timedelta(seconds=secs)

        with mock.patch.object(s.dt, "datetime", FakeDateTime), mock.patch.object(
            s, "fetch_abc_feed", return_value=(dt.date(2026, 12, 29), None)
        ) as abc, mock.patch.object(
            s, "fetch_abc_scheduled_offair", return_value=False
        ), mock.patch("time.sleep", side_effect=fake_sleep):
            rc = s.main([
                "--date", "2026-12-31",
                "--wait-minutes", "105",
                "--poll-seconds", "600",
                "--root", str(self.root),
            ])
        self.assertEqual(rc, 0)
        self.assertEqual(sleeps, [300.0])
        self.assertEqual(abc.call_count, 2)

    def test_stale_abc_over_10_days_fails(self):
        self._seed_fortune("2026-12-31")
        FakeDateTime.current_now = dt.datetime(2026, 12, 31, 11, 30, tzinfo=s.KST)
        with mock.patch.object(s.dt, "datetime", FakeDateTime), mock.patch.object(
            s, "fetch_abc_feed", return_value=(dt.date(2026, 12, 15), None)
        ), mock.patch.object(
            s, "fetch_abc_scheduled_offair", return_value=False
        ):
            rc = s.main(["--date", "2026-12-31", "--wait-minutes", "0", "--root", str(self.root)])
        self.assertEqual(rc, 2)

    def test_abc_error_fails_even_after_cutoff(self):
        self._seed_fortune("2026-12-31")
        FakeDateTime.current_now = dt.datetime(2026, 12, 31, 11, 30, tzinfo=s.KST)
        with mock.patch.object(s.dt, "datetime", FakeDateTime), mock.patch.object(
            s, "fetch_abc_feed", side_effect=RuntimeError("ABC schema changed")
        ):
            rc = s.main(["--date", "2026-12-31", "--wait-minutes", "0", "--root", str(self.root)])
        self.assertEqual(rc, 2)

    def test_missing_fortune_fails_even_if_abc_offair(self):
        FakeDateTime.current_now = dt.datetime(2026, 12, 31, 11, 30, tzinfo=s.KST)
        with mock.patch.object(s.dt, "datetime", FakeDateTime), mock.patch.object(
            s, "fetch_instagram_post", side_effect=LookupError("not found")
        ), mock.patch.object(
            s, "fetch_abc_feed", return_value=(dt.date(2026, 12, 29), None)
        ), mock.patch.object(
            s, "fetch_abc_scheduled_offair", return_value=False
        ):
            rc = s.main(["--date", "2026-12-31", "--wait-minutes", "0", "--root", str(self.root)])
        self.assertEqual(rc, 2)

    def test_instagram_year_boundary_matching(self):
        embed = (
            '{"shortcode":"NEWYEAR","is_video":false,'
            '"display_url":"https://scontent.cdninstagram.com/a.jpg",'
            '"text":"1월 1일 오늘의 띠별 운세입니다.",'
            '"taken_at_timestamp":1798728900}'  # 2026-12-31 23:55 KST
        )
        with mock.patch.object(s, "http_get", return_value=embed.encode("utf-8")):
            # Should match 2027-01-01 (1 day away), NOT 2026-01-01 (1 year away).
            post = s.fetch_instagram_post(dt.date(2027, 1, 1), None)
            self.assertEqual(post["shortcode"], "NEWYEAR")
            with self.assertRaises(LookupError):
                s.fetch_instagram_post(dt.date(2026, 1, 1), None)


if __name__ == "__main__":
    unittest.main()
