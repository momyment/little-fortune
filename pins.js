// 운세 날짜(한국 시간)마다 고정글 앞뒤가 보이는 화면을 한 장 고른다.
// 2020-01-01 이 1번이고, 하루가 지날 때마다 다음 번호로 넘어 100번 다음은 1번이다.
var SLACK_PIN_COUNT = 100;
var SLACK_PIN_EPOCH = Date.parse("2020-01-01T00:00:00+09:00");

function pinNumber(isoDate, count) {
  var total = count || SLACK_PIN_COUNT;
  var day = Date.parse(isoDate + "T00:00:00+09:00");
  if (!isFinite(day)) return 1;
  var days = Math.round((day - SLACK_PIN_EPOCH) / 86400000);
  return ((days % total) + total) % total + 1;
}

function pinAt(isoDate, offset, count) {
  var total = count || SLACK_PIN_COUNT;
  var base = pinNumber(isoDate, total);
  var shifted = base - 1 + (offset || 0);
  return ((shifted % total) + total) % total + 1;
}

function pinFile(n) {
  var s = String(n);
  while (s.length < 3) s = "0" + s;
  return "/little-fortune/pins/pin" + s + ".png";
}

function mountSlackPins() {
  if (document.getElementById("slack-pin")) return;

  var offset = 0;
  var lockedDate = "";
  var card = null;
  var img = null;
  var countEl = null;

  function selectedDate() {
    var input = document.querySelector('input[aria-label="운세 날짜 선택"]');
    if (input && /^\d{4}-\d{2}-\d{2}$/.test(input.value)) return input.value;
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul",
      }).format(new Date());
    } catch (e) {
      return "2020-01-01";
    }
  }

  function ensureCss() {
    if (document.getElementById("slack-pin-css")) return;
    var link = document.createElement("link");
    link.id = "slack-pin-css";
    link.rel = "stylesheet";
    link.href = "/little-fortune/pins.css";
    document.head.appendChild(link);
  }

  function render() {
    if (!card) return;
    var date = selectedDate();
    if (date !== lockedDate) {
      lockedDate = date;
      offset = 0;
    }
    var n = pinAt(date, offset, SLACK_PIN_COUNT);
    var src = pinFile(n);
    var label = n + " / " + SLACK_PIN_COUNT;
    if (img.getAttribute("src") !== src) img.src = src;
    if (img.alt !== "오늘의 한 장 " + n) img.alt = "오늘의 한 장 " + n;
    if (countEl.textContent !== label) countEl.textContent = label;
    img.removeAttribute("data-broken");
  }

  function build() {
    var section = document.createElement("section");
    section.id = "slack-pin";
    section.className = "slack-pin";
    section.setAttribute("aria-label", "오늘의 한 장");
    section.innerHTML =
      '<div class="slack-pin-bar">' +
      '<p class="slack-pin-kicker">오늘의 한 장</p>' +
      '<p class="slack-pin-count" aria-live="polite"></p>' +
      "</div>" +
      '<div class="slack-pin-nav">' +
      '<button type="button" data-dir="-1">이전</button>' +
      '<button type="button" data-dir="1">다음</button>' +
      "</div>" +
      '<div class="slack-pin-shot"><img alt="" /></div>' +
      '<p class="slack-pin-error" hidden>이미지를 불러오지 못했어요.</p>';

    img = section.querySelector("img");
    countEl = section.querySelector(".slack-pin-count");
    var errorEl = section.querySelector(".slack-pin-error");
    img.addEventListener("error", function () {
      img.setAttribute("data-broken", "1");
      errorEl.hidden = false;
    });
    img.addEventListener("load", function () {
      errorEl.hidden = true;
    });
    var buttons = section.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function (event) {
        event.stopPropagation();
        offset += Number(this.getAttribute("data-dir")) || 0;
        render();
      });
    }
    return section;
  }

  function ensureTarotTab() {
    var nav = document.querySelector('nav.fortune-nav[aria-label="운세 종류"]');
    if (!nav || nav.querySelector('a[href$="/tarot/"]')) return;
    var link = document.createElement("a");
    link.href = "/little-fortune/tarot/";
    link.textContent = "타로 운세";
    nav.appendChild(link);
  }

  function place() {
    ensureTarotTab();
    var reader = document.querySelector("section.reader");
    if (!reader || !reader.parentNode) return;
    if (!card) card = build();
    if (reader.nextElementSibling !== card) {
      reader.parentNode.insertBefore(card, reader.nextSibling);
    }
    render();
  }

  ensureCss();
  place();

  var queued = false;
  var observer = new MutationObserver(function () {
    if (queued) return;
    queued = true;
    queueMicrotask(function () {
      queued = false;
      ensureCss();
      place();
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });

  document.addEventListener("change", function (event) {
    var target = event.target;
    if (!target || target.getAttribute("aria-label") !== "운세 날짜 선택") return;
    queueMicrotask(render);
  });

  setInterval(render, 400);
}

function bootSlackPins() {
  if (typeof window === "undefined") return;
  if (window.__slackPinBooted) return;
  window.__slackPinBooted = true;
  if (document.readyState === "complete") mountSlackPins();
  else window.addEventListener("load", mountSlackPins);
}

bootSlackPins();

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    pinNumber: pinNumber,
    pinAt: pinAt,
    pinFile: pinFile,
  };
}
