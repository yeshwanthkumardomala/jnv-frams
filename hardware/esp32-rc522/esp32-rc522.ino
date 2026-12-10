// ESP32 + RC522 RFID reader: prints each card UID as one line of hex over USB serial (115200 baud).
// Open the RFID attendance page in Chrome/Edge and press "Connect ESP32 reader (USB)".
// Library: "MFRC522" by GithubCommunity (Arduino Library Manager).
#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN 5
#define RST_PIN 22
MFRC522 rfid(SS_PIN, RST_PIN);
String lastUid = "";
unsigned long lastAt = 0;

void setup() {
  Serial.begin(115200);
  SPI.begin(18, 19, 23, SS_PIN);  // SCK, MISO, MOSI, SS
  rfid.PCD_Init();
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  if (uid != lastUid || millis() - lastAt > 1500) {
    Serial.println(uid);
    lastUid = uid;
    lastAt = millis();
  }
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}
