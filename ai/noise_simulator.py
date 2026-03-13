"""
AI Noise Monitor System - Enhanced AI Processing Pipeline
=========================================================
This module acts as the AI "brain" — it simulates sensor input,
applies AI logic (classification, anomaly detection, trend analysis,
prediction), and sends the full AI-enriched payload to the backend API.
"""

import requests
import time
import random
import math
import json
from datetime import datetime

API_URL = "http://localhost:5000/api/noise"
AI_ANALYZE_URL = "http://localhost:5000/api/ai/analyze"

# ─────────────────────────────────────────────
# STEP 1: Sensor Input Simulation
# ─────────────────────────────────────────────

def generate_noise_level():
   
    rand = random.random()
    if rand > 0.85:
        return round(random.uniform(75, 100), 2)   # High noise spike
    elif rand > 0.55:
        return round(random.uniform(50, 75), 2)    # Medium noise
    else:
        return round(random.uniform(20, 50), 2)    # Low noise / quiet


# ─────────────────────────────────────────────
# STEP 2: AI Classification Logic
# ─────────────────────────────────────────────

def classify_noise(level):
    """
    Rule-based AI classifier using threshold bands.
    Returns label + confidence score.
    """
    if level < 50:
        label = "Low"
        confidence = round(1.0 - (level / 100), 4)
    elif level < 70:
        label = "Medium"
        confidence = round(0.6 + ((level - 50) / 100), 4)
    else:
        label = "High"
        confidence = round(0.7 + ((level - 70) / 100), 4)

    confidence = min(confidence, 0.99)
    return label, confidence


# ─────────────────────────────────────────────
# STEP 3: Anomaly Detection
# ─────────────────────────────────────────────

class AnomalyDetector:
    """
    Lightweight statistical anomaly detector using a rolling
    mean + standard deviation window (Z-score method).
    Raises an alert if the reading deviates > 2σ from recent history.
    """
    def __init__(self, window_size=10):
        self.history = []
        self.window_size = window_size

    def detect(self, level):
        if len(self.history) < 3:
            self.history.append(level)
            return False, 0.0

        mean   = sum(self.history) / len(self.history)
        variance = sum((x - mean) ** 2 for x in self.history) / len(self.history)
        std    = math.sqrt(variance) if variance > 0 else 1.0
        z_score = abs(level - mean) / std

        self.history.append(level)
        if len(self.history) > self.window_size:
            self.history.pop(0)

        is_anomaly = z_score > 2.0
        return is_anomaly, round(z_score, 4)


# ─────────────────────────────────────────────
# STEP 4: Trend Analysis
# ─────────────────────────────────────────────

class TrendAnalyzer:
    """
    Computes simple linear trend (slope) over recent readings.
    Positive slope → noise is increasing; negative → decreasing.
    """
    def __init__(self, window_size=5):
        self.history = []
        self.window_size = window_size

    def analyze(self, level):
        self.history.append(level)
        if len(self.history) > self.window_size:
            self.history.pop(0)

        n = len(self.history)
        if n < 2:
            return "stable", 0.0

        # Simple linear regression slope
        x_mean = (n - 1) / 2
        y_mean = sum(self.history) / n
        numerator   = sum((i - x_mean) * (v - y_mean) for i, v in enumerate(self.history))
        denominator = sum((i - x_mean) ** 2 for i in range(n))
        slope = numerator / denominator if denominator != 0 else 0.0

        if slope > 1.5:
            trend = "increasing"
        elif slope < -1.5:
            trend = "decreasing"
        else:
            trend = "stable"

        return trend, round(slope, 4)


# ─────────────────────────────────────────────
# STEP 5: Predictive Next-Value Estimate
# ─────────────────────────────────────────────

def predict_next(history, slope):
    """
    Projects the next noise level using last value + slope.
    Clamps between 0–100 dB.
    """
    if not history:
        return None
    predicted = history[-1] + slope
    return round(max(0, min(100, predicted)), 2)


# ─────────────────────────────────────────────
# STEP 6: Alert / Recommendation Engine
# ─────────────────────────────────────────────

def generate_alert(classification, is_anomaly, trend):
    """Generates human-readable alert and recommended action."""
    if is_anomaly and classification == "High":
        return "🚨 CRITICAL ANOMALY", "Immediate investigation required. Check for emergency events."
    elif is_anomaly:
        return "⚠️  ANOMALY DETECTED", "Unusual reading detected. Monitor closely."
    elif classification == "High":
        return "🔴 HIGH NOISE", "Noise exceeds safe levels. Consider noise mitigation."
    elif classification == "Medium" and trend == "increasing":
        return "🟡 RISING NOISE", "Noise is trending upward. Preventive action recommended."
    elif classification == "Low":
        return "🟢 NORMAL", "Noise levels are within safe parameters."
    else:
        return "🔵 MONITORING", "Noise levels stable. Continue monitoring."


# ─────────────────────────────────────────────
# MAIN PIPELINE LOOP
# ─────────────────────────────────────────────

def main():
    print("=" * 60)
    print("  AI NOISE MONITOR — COMPLETE AI PROCESSING PIPELINE")
    print("=" * 60)
    print(f"  Backend API : {API_URL}")
    print(f"  AI Endpoint : {AI_ANALYZE_URL}")
    print("  Running...  Press Ctrl+C to stop.\n")

    detector = AnomalyDetector(window_size=10)
    analyzer = TrendAnalyzer(window_size=5)
    reading_count = 0

    while True:
        reading_count += 1
        timestamp = datetime.utcnow().isoformat() + "Z"

        # ── STEP 1: Sensor Input ─────────────────────
        level = generate_noise_level()

        # ── STEP 2: Classify ──────────────────────────
        classification, confidence = classify_noise(level)

        # ── STEP 3: Anomaly Detection ─────────────────
        is_anomaly, z_score = detector.detect(level)

        # ── STEP 4: Trend Analysis ─────────────────────
        trend, slope = analyzer.analyze(level)

        # ── STEP 5: Prediction ─────────────────────────
        predicted_next = predict_next(analyzer.history, slope)

        # ── STEP 6: Alert ────────────────────────────—─
        alert_type, recommendation = generate_alert(classification, is_anomaly, trend)

        # ── Build full AI payload ──────────────────────
        ai_payload = {
            "reading_id": reading_count,
            "timestamp": timestamp,
            "sensor": {
                "raw_level_db": level,
                "location": "Sensor Node 1"
            },
            "ai_results": {
                "classification": classification,
                "confidence": confidence,
                "anomaly": {
                    "detected": is_anomaly,
                    "z_score": z_score
                },
                "trend": {
                    "direction": trend,
                    "slope": slope
                },
                "prediction": {
                    "next_reading_db": predicted_next
                },
                "alert": {
                    "type": alert_type,
                    "recommendation": recommendation
                }
            }
        }

        # ── PRINT Pipeline Summary ─────────────────────
        print(f"\n{'─' * 55}")
        print(f"  Reading #{reading_count:04d}  |  {timestamp}")
        print(f"{'─' * 55}")
        print(f"  [1] Sensor Input    : {level} dB")
        print(f"  [2] Classification  : {classification}  (confidence: {confidence})")
        print(f"  [3] Anomaly         : {'YES ⚠️ ' if is_anomaly else 'No'}  (z-score: {z_score})")
        print(f"  [4] Trend           : {trend}  (slope: {slope})")
        print(f"  [5] Predicted Next  : {predicted_next} dB")
        print(f"  [6] Alert           : {alert_type}")
        print(f"       → {recommendation}")

        # ── STEP 7: Send to Backend API ────────────────
        try:
            # Send basic noise reading to existing endpoint
            r1 = requests.post(API_URL, json={
                "level": level,
                "classification": classification,
                "location": "Sensor Node 1"
            }, timeout=3)

            # Send full AI-enriched payload to new AI endpoint
            r2 = requests.post(AI_ANALYZE_URL, json=ai_payload, timeout=3)

            status1 = f"✅ {r1.status_code}" if r1.status_code in (200, 201) else f"❌ {r1.status_code}"
            status2 = f"✅ {r2.status_code}" if r2.status_code in (200, 201) else f"❌ {r2.status_code}"
            print(f"  [7] API POST /noise : {status1}")
            print(f"      API POST /ai    : {status2}")

        except requests.exceptions.ConnectionError:
            print("  [7] ❌ Could not connect to backend. Is the server running?")
        except Exception as e:
            print(f"  [7] ❌ Error: {e}")

        time.sleep(2)


if __name__ == "__main__":
    main()
