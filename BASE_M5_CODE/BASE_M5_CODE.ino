#include <M5Unified.h>          // board init (power, screen, buttons, speaker)
#include <WiFi.h>               // native ESP32 WiFi
#include <WebServer.h>          // ESP32 Web Server (Replaces WiFiServer)
#include <SPIFFS.h>             // Internal File System for the audio file
#include "time.h"               // NTP time via configTime()
#include <Wire.h>               // I2C
#include <MFRC522_I2C.h>        // M5Stack fork
#include <FastLED.h>            // WS2812 LED strip

//*******************************
//CHANGELOG
//*******************************
// * This merged file now merges Oscar, Jevon's and Haris' code.
// * Swapped WiFiServer for WebServer to handle HTTP POST file uploads.
// * Added SPIFFS to store custom /prompt.wav audio files.
// * playAudioMessage() now dynamically loads the WAV from SPIFFS into RAM.
// * Basically it can upload the audio files from the app to the device
//*******************************

//*******************************
//TODO
//*******************************
// * Fix the lagginess especially of the LEDs
// * Add arjan's BLE code
//*******************************

//*******************************
// DEFINE WIFI DETAILS HERE
//*******************************
char ssid[] = "iphonejevon";
char pass[] = "jevonpassword";
//*******************************

//*******************************
// TIME ZONE (UTC+1 BST). Use 0 for UTC.
//*******************************
const long GMT_OFFSET_SEC = 3600;
const int  DAYLIGHT_SEC   = 0;
//*******************************

//*******************************
// PIN DEFINITIONS (HAT2 bus - clear of RFID on Grove G9/G10)
//*******************************
#define LED_PIN      7    // G7 on M5StickS3
#define TRIG_PIN     5    // G5 on M5StickS3
#define ECHO_PIN     6    // G6 on M5StickS3
//*******************************

//*******************************
// LED SETTINGS
//*******************************
#define NUM_LEDS     144
#define BRIGHTNESS   80
#define LED_TYPE     WS2812B
#define COLOR_ORDER  GRB
CRGB leds[NUM_LEDS];
//*******************************

//*******************************
// LED ANIMATION STATE MACHINE (non-blocking)
//*******************************
enum LedState { LED_IDLE, LED_ON_ANIM, LED_OFF_ANIM };
LedState ledState = LED_IDLE;
int ledIndex = 0;
unsigned long lastLedStepMs = 0;
const unsigned long LED_STEP_MS = 8;   // time between LED steps (was delay(8))
//*******************************

//*******************************
// SENSOR SETTINGS
//*******************************
const float detectionRange     = 200.0;    // cm
const float movementThreshold  = 15.0;     // cm
const unsigned long lightDuration = 5000;  // LEDs stay on for 5 seconds
const unsigned long cooldown      = 10000; // 10 second cooldown

float previousDistance = 0;
float currentDistance  = 0;
unsigned long lastTrigger    = 0;
unsigned long lastDistanceMs = 0;
bool lightsOn        = false;
bool movementDetected = false;
//*******************************

MFRC522_I2C rfid(0x28, -1);
WebServer server(80); // Replaced raw WiFiServer

String currentUID = "";
bool tagWasPresent = false;
byte failedChecks = 0;
const byte MAX_FAILED_CHECKS = 3;

// Dashboard state
M5Canvas canvas(&M5.Display);   // off-screen sprite for flicker-free drawing
bool wifiOK = false;
String lastChangeTime = "--:--:--";   // time of the last place/remove event
unsigned long lastDrawMs = 0;

//*******************************
// getCurrentTime - HH:MM:SS from local (NTP-synced) clock
//*******************************
String getCurrentTime() {
  struct tm t;
  if (!getLocalTime(&t)) return "--:--:--";
  char buffer[9];
  snprintf(buffer, sizeof(buffer), "%02d:%02d:%02d",
           t.tm_hour, t.tm_min, t.tm_sec);
  return String(buffer);
}

//*******************************
// getDistance - HC-SR04 style ultrasonic read (cm)
//*******************************
float getDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  if (duration == 0) {
    return previousDistance;               // timeout - keep last reading
  }
  return duration * 0.0343 / 2.0;
}

//*******************************
// startTurnOnAnimation - kick off the white wipe (non-blocking)
//*******************************
void startTurnOnAnimation() {
  FastLED.clear();
  ledIndex = 0;
  lastLedStepMs = millis();
  ledState = LED_ON_ANIM;
}

//*******************************
// startTurnOffAnimation - kick off the reverse wipe (non-blocking)
//*******************************
void startTurnOffAnimation() {
  ledIndex = NUM_LEDS - 1;
  lastLedStepMs = millis();
  ledState = LED_OFF_ANIM;
}

//*******************************
// updateLeds - advance the LED animation one step per LED_STEP_MS.
// Call this every loop(); it returns immediately when idle or not yet due.
//*******************************
void updateLeds() {
  if (ledState == LED_IDLE) return;
  if (millis() - lastLedStepMs < LED_STEP_MS) return;
  lastLedStepMs = millis();

  if (ledState == LED_ON_ANIM) {
    fadeToBlackBy(leds, NUM_LEDS, 35);     // fade the trailing tail
    leds[ledIndex] = CRGB::White;
    FastLED.show();
    ledIndex++;

    if (ledIndex >= NUM_LEDS) {
      fill_solid(leds, NUM_LEDS, CRGB::White);   // settle to solid white
      FastLED.show();
      ledState = LED_IDLE;
    }
  }
  else if (ledState == LED_OFF_ANIM) {
    leds[ledIndex] = CRGB::Black;
    FastLED.show();
    ledIndex--;

    if (ledIndex < 0) {
      FastLED.clear();
      FastLED.show();
      ledState = LED_IDLE;
    }
  }
}

//*******************************
// playAudioMessage - Streams the uploaded WAV file from SPIFFS memory
//*******************************
void playAudioMessage() {
  M5.Speaker.stop();

  if (SPIFFS.exists("/prompt.wav")) {
    Serial.println("Playing custom prompt from SPIFFS...");
    File f = SPIFFS.open("/prompt.wav", "r");
    
    if (f) {
      size_t fileSize = f.size();
      uint8_t *audioBuffer = (uint8_t*)malloc(fileSize);
      
      if (audioBuffer) {
        f.read(audioBuffer, fileSize);
        f.close();
        
        M5.Speaker.playWav(audioBuffer, fileSize);
        
        while (M5.Speaker.isPlaying()) {
          M5.update();
          updateLeds(); 
          delay(5);
        }
        
        free(audioBuffer);
        return; 
      }
      f.close();
    }
  }

  // Fallback if no custom audio has been uploaded yet (A nice doorbell chime!)
  Serial.println("No custom audio found, playing fallback chime.");
  M5.Speaker.tone(880, 150); // First note
  delay(200);
  M5.Speaker.tone(1174, 300); // Second note
}

//*******************************
// HTTP File Upload Handler
//*******************************
void handleFileUpload() {
  HTTPUpload& upload = server.upload();
  static File fsUploadFile;

  if (upload.status == UPLOAD_FILE_START) {
    Serial.printf("Receiving audio file: %s\n", upload.filename.c_str());
    fsUploadFile = SPIFFS.open("/prompt.wav", FILE_WRITE);
  } 
  else if (upload.status == UPLOAD_FILE_WRITE) {
    if (fsUploadFile) {
      fsUploadFile.write(upload.buf, upload.currentSize);
    }
  } 
  else if (upload.status == UPLOAD_FILE_END) {
    if (fsUploadFile) {
      fsUploadFile.close();
      Serial.printf("Upload complete. Size: %u bytes\n", upload.totalSize);
    }
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.send(200, "text/plain", "Audio updated successfully");
  }
}

//*******************************
// drawDashboard - render the whole UI to the sprite, then push once
//*******************************
void drawDashboard() {
  int w = canvas.width();
  int h = canvas.height();

  canvas.fillScreen(TFT_BLACK);

  // ---- Title bar ----
  canvas.fillRect(0, 0, w, 24, TFT_NAVY);
  canvas.setTextColor(TFT_WHITE, TFT_NAVY);
  canvas.setTextDatum(middle_left);
  canvas.setFont(&fonts::Font2);
  canvas.drawString("ReTrayCe", 6, 12);

  // WiFi indicator
  canvas.setTextDatum(middle_right);
  canvas.setTextColor(wifiOK ? TFT_GREEN : TFT_RED, TFT_NAVY);
  canvas.drawString("WiFi", w - 20, 12);
  canvas.fillCircle(w - 9, 12, 4, wifiOK ? TFT_GREEN : TFT_RED);

  // ---- Big status ----
  canvas.setTextDatum(middle_center);
  canvas.setFont(&fonts::Font4);
  canvas.setTextColor(tagWasPresent ? TFT_GREEN : TFT_ORANGE, TFT_BLACK);
  canvas.drawString(tagWasPresent ? "PLACED" : "REMOVED", w / 2, 44);

  // ---- UID line ----
  canvas.setFont(&fonts::Font2);
  canvas.setTextColor(TFT_CYAN, TFT_BLACK);
  canvas.drawString("UID: " + (currentUID.length() ? currentUID : String("----")), w / 2, 66);

  // ---- Distance line ----
  canvas.setTextColor(TFT_WHITE, TFT_BLACK);
  canvas.drawString("Dist: " + String(currentDistance, 1) + " cm", w / 2, 84);

  // ---- Movement / status line ----
  if (movementDetected) {
    canvas.setTextColor(TFT_GREEN, TFT_BLACK);
    canvas.drawString("MOVEMENT DETECTED", w / 2, 102);
  } else {
    canvas.setTextColor(TFT_DARKGREY, TFT_BLACK);
    canvas.drawString("Last event: " + lastChangeTime, w / 2, 102);
  }

  // ---- Bottom bar ----
  canvas.setTextDatum(middle_left);
  canvas.setTextColor(wifiOK ? TFT_LIGHTGREY : TFT_DARKGREY, TFT_BLACK);
  canvas.drawString(wifiOK ? WiFi.localIP().toString() : String("No IP"), 6, h - 10);

  canvas.setTextDatum(middle_right);
  canvas.setTextColor(TFT_WHITE, TFT_BLACK);
  canvas.drawString(getCurrentTime(), w - 6, h - 10);

  canvas.pushSprite(0, 0);          
}

void setup() {
  auto cfg = M5.config();
  M5.begin(cfg);                      
  Serial.begin(115200);

  // Mount internal file system for audio
  if (!SPIFFS.begin(true)) {
    Serial.println("Error formatting/mounting SPIFFS memory!");
  } else {
    Serial.println("SPIFFS memory mounted.");
  }

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  M5.Speaker.begin();
  M5.Speaker.setVolume(255);         

  FastLED.addLeds<LED_TYPE, LED_PIN, COLOR_ORDER>(leds, NUM_LEDS);
  FastLED.setBrightness(BRIGHTNESS);
  FastLED.clear();
  FastLED.show();

  M5.Display.setRotation(1);          
  M5.Display.fillScreen(TFT_BLACK);
  canvas.createSprite(M5.Display.width(), M5.Display.height());
  drawDashboard();                    

  Serial.println("Connecting to WiFi......");
  WiFi.begin(ssid, pass);

  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.println("...");
  }
  wifiOK = true;

  Serial.println("\nWiFi Connected!");
  Serial.print("YOUR M5STICK IP ADDRESS IS: ");
  Serial.println(WiFi.localIP());

  configTime(GMT_OFFSET_SEC, DAYLIGHT_SEC, "pool.ntp.org");
  struct tm t;
  Serial.println(getLocalTime(&t) ? "NTP sync successful" : "NTP sync failed");

  // ---- SETUP WEB ROUTES ----
  // Route 1: The React Polling Endpoint
  server.on("/", HTTP_GET, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    if (tagWasPresent) {
      server.send(200, "application/json", "{\"present\": true, \"uid\": \"" + currentUID + "\"}");
    } else {
      server.send(200, "application/json", "{\"present\": false, \"uid\": null}");
    }
  });

  // Route 2: The Audio Upload Endpoint
  server.on("/upload", HTTP_POST, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.send(200, "text/plain", "Upload finished");
  }, handleFileUpload);

  // Route 3: Clear the audio file so we go back to the default chime
  server.on("/clear", HTTP_GET, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    if (SPIFFS.exists("/prompt.wav")) {
      SPIFFS.remove("/prompt.wav");
    }
    server.send(200, "text/plain", "Audio cleared");
  });

  // Handle CORS Pre-flight checks for the React App
  server.on("/upload", HTTP_OPTIONS, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.sendHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
    server.send(204);
  });

  server.begin();

  Wire.begin(9, 10);
  rfid.PCD_Init();

  previousDistance = getDistance();
  lastTrigger = millis() - cooldown;

  Serial.println("RFID Ready. Waiting for React app to poll...");
  drawDashboard();                    
}

void loop() {
  M5.update();

  updateLeds();

  wifiOK = (WiFi.status() == WL_CONNECTED);

  // ==========================================
  // 1. READ THE RFID SENSOR
  // ==========================================
  bool tagDetected = rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial();

  if (tagDetected) {
    failedChecks = 0;

    if (!tagWasPresent) {
      tagWasPresent = true;
      currentUID = "";

      for (byte i = 0; i < rfid.uid.size; i++) {
        if (rfid.uid.uidByte[i] < 0x10) currentUID += "0";
        currentUID += String(rfid.uid.uidByte[i], HEX);
      }

      currentUID.toUpperCase();
      Serial.println("Tag Placed: " + currentUID);
      lastChangeTime = getCurrentTime();
      drawDashboard();
    }
  } else {
    if (failedChecks < MAX_FAILED_CHECKS) {
      failedChecks++;
    }
    if (failedChecks >= MAX_FAILED_CHECKS && tagWasPresent) {
      tagWasPresent = false;
      currentUID = "";
      Serial.println("Tag Removed.");
      lastChangeTime = getCurrentTime();
      drawDashboard();
    }
  }

  // ==========================================
  // 2. ULTRASONIC SAMPLING
  // ==========================================
  if (millis() - lastDistanceMs >= 100) {
    lastDistanceMs = millis();

    currentDistance = getDistance();
    float change = abs(currentDistance - previousDistance);

    if (currentDistance > 0 &&
        currentDistance < detectionRange &&
        change > movementThreshold &&
        millis() - lastTrigger > cooldown) {

      lastTrigger = millis();
      movementDetected = true;
      Serial.println("Movement Detected!");

      if (tagWasPresent) {
        Serial.println("Item still present - reminder");
        playAudioMessage();
      } else {
        Serial.println("Item already taken");
        playAudioMessage();
      }

      startTurnOnAnimation();         
      lightsOn = true;
      drawDashboard();
    }

    previousDistance = currentDistance;
  }

  if (lightsOn && millis() - lastTrigger > lightDuration) {
    startTurnOffAnimation();          
    lightsOn = false;
    movementDetected = false;
    drawDashboard();
  }

  if (millis() - lastDrawMs >= 1000) {
    lastDrawMs = millis();
    drawDashboard();
  }

  // ==========================================
  // 3. LISTEN FOR THE REACT APP
  // ==========================================
  server.handleClient(); // Elegantly replaces all the raw socket code!
}