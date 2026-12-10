# RFID reader (sample hardware)

Wiring, ESP32 to RC522: SDA to GPIO5, SCK to 18, MOSI to 23, MISO to 19, RST to 22, 3.3V to 3.3V, GND to GND. Power the RC522 from 3.3V only.

1. Flash `esp32-rc522/esp32-rc522.ino` with the Arduino IDE (install the MFRC522 library).
2. Plug the ESP32 into the computer, open the RFID attendance page in Chrome or Edge, press "Connect ESP32 reader (USB)".
3. Any USB reader that types the card number (keyboard type) also works: click the reader input box and tap.
4. Register real cards on the Cards tab. The seeded card numbers are samples.
