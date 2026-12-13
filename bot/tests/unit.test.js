const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const { verifyTelegramInitData } = require("../dist/base/main/telegramAuth");
const formattedName = require("../dist/data/process/nameFormatt").default;
const { ConvertToPrice, ConvertToPacket } = require("../dist/data/process/convertPaymentPerLesson");
const DateRecord = require("../dist/base/handlers/getTime").default;
const { DateHistory, Time } = require("../dist/base/handlers/getTime");

function signInitData(user, botToken, authDateSeconds) {
  const params = new URLSearchParams();
  params.set("user", JSON.stringify(user));
  params.set("auth_date", String(authDateSeconds));

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  params.set("hash", hash);
  return params.toString();
}

describe("verifyTelegramInitData", () => {
  const token = "123456:dehto_test_token";

  it("verifies a valid signed initData payload", () => {
    process.env.MAIN = token;
    const now = Math.floor(Date.now() / 1000);
    const initData = signInitData({ id: 777, first_name: "Yaroslav", last_name: "V", username: "kaemf" }, token, now);
    const identity = verifyTelegramInitData(initData);
    assert.deepEqual(identity, {
      id: 777,
      name: "Yaroslav V",
      username: "kaemf",
      photoUrl: undefined,
    });
  });

  it("throws on tampered hash", () => {
    process.env.MAIN = token;
    const now = Math.floor(Date.now() / 1000);
    const initData = signInitData({ id: 777 }, token, now);
    const bad = initData.replace(/hash=[0-9a-f]+/, "hash=" + "0".repeat(64));
    assert.throws(() => verifyTelegramInitData(bad));
  });

  it("throws on expired initData", () => {
    process.env.MAIN = token;
    const old = Math.floor(Date.now() / 1000) - 90000;
    const initData = signInitData({ id: 777 }, token, old);
    assert.throws(() => verifyTelegramInitData(initData));
  });
});

describe("nameFormatt", () => {
  it("capitalizes every word in a full name", () => {
    assert.equal(formattedName("yAROSLAV vOLKIVSKYI"), "Yaroslav Volkivskyi");
    assert.equal(formattedName("anna"), "Anna");
  });
});

describe("convertPaymentPerLesson", () => {
  it("returns expected UAH prices for known lesson packets", () => {
    assert.equal(ConvertToPrice("Разове заняття"), 300);
    assert.equal(ConvertToPrice("Пакет занять (280uah)"), 280);
    assert.equal(ConvertToPrice("Шпрах клуб"), 280);
    assert.equal(ConvertToPrice("Unknown"), 0);
  });

  it("normalizes compact packet identifier", () => {
    assert.equal(ConvertToPacket("РазовеЗаняття"), "Разове заняття");
    assert.equal(ConvertToPacket("Шпрах клуб"), "Шпрах клуб");
  });
});

describe("getTime formatters", () => {
  it("formats DateRecord, DateHistory, and Time", () => {
    assert.match(DateRecord(), /^\d{2}\.\d{2}\.\d{4}$/);
    assert.match(DateHistory(), /^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/);
    assert.match(Time(), /^\d{2}:\d{2}$/);
  });
});
