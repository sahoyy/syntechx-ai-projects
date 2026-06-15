"""
╔══════════════════════════════════════════════════════════╗
║   SYNTECXHUB AI INTERNSHIP — WEEK 3 PROJECT 2           ║
║   Hand Gesture Recognition using MediaPipe              ║
╚══════════════════════════════════════════════════════════╝

INSTALL:
    pip install mediapipe opencv-python numpy

RUN:
    python hand_gesture_app.py

GESTURES SUPPORTED:
    ✋ Open Palm     → PAUSE / STOP
    ✊ Fist          → PLAY / START
    👍 Thumbs Up    → VOLUME UP
    👎 Thumbs Down  → VOLUME DOWN
    ☝️  One Finger   → NEXT TRACK
    ✌️  Two Fingers  → PREVIOUS TRACK
    🤙 Call Me      → SHUFFLE

CONTROLS:
    Q — Quit
    S — Screenshot
"""

import cv2
import mediapipe as mp
import numpy as np
from datetime import datetime
import os

# ─── MEDIAPIPE SETUP ──────────────────────────────────────────────────────────
mp_hands   = mp.solutions.hands
mp_drawing = mp.solutions.drawing_utils
mp_styles  = mp.solutions.drawing_styles

hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=2,
    min_detection_confidence=0.7,
    min_tracking_confidence=0.6
)

# ─── GESTURE DEFINITIONS ─────────────────────────────────────────────────────
# Finger tip IDs in MediaPipe hand landmarks
FINGER_TIPS = [4, 8, 12, 16, 20]   # thumb, index, middle, ring, pinky
FINGER_PIP  = [3, 6, 10, 14, 18]   # second joint

GESTURE_ACTIONS = {
    "Open Palm":    ("⏸  PAUSE / STOP",      (0, 200, 100)),
    "Fist":         ("▶  PLAY / START",       (0, 150, 255)),
    "Thumbs Up":    ("🔊  VOLUME UP",          (0, 220, 50)),
    "Thumbs Down":  ("🔉  VOLUME DOWN",        (0, 100, 220)),
    "One Finger":   ("⏭  NEXT TRACK",         (200, 150, 0)),
    "Two Fingers":  ("⏮  PREV TRACK",         (200, 50, 150)),
    "Call Me":      ("🔀  SHUFFLE",            (150, 0, 200)),
    "Unknown":      ("❓  GESTURE UNKNOWN",    (80, 80, 80)),
}

def get_finger_states(landmarks, handedness):
    """Return list of booleans: True = finger is up."""
    fingers = []
    lm = landmarks.landmark

    # Thumb — compare x for left/right hand
    if handedness == "Right":
        fingers.append(lm[4].x < lm[3].x)
    else:
        fingers.append(lm[4].x > lm[3].x)

    # Other 4 fingers — compare y (tip vs PIP joint)
    for tip, pip in zip(FINGER_TIPS[1:], FINGER_PIP[1:]):
        fingers.append(lm[tip].y < lm[pip].y)

    return fingers  # [thumb, index, middle, ring, pinky]

def classify_gesture(fingers):
    """Classify gesture based on finger states."""
    thumb, index, middle, ring, pinky = fingers
    up_count = sum(fingers)

    if up_count == 5:
        return "Open Palm"
    if up_count == 0:
        return "Fist"
    if thumb and not index and not middle and not ring and not pinky:
        return "Thumbs Up"
    if not thumb and not index and not middle and not ring and not pinky:
        # All down but thumb also down — re-check
        return "Fist"
    if not thumb and index and not middle and not ring and not pinky:
        return "One Finger"
    if not thumb and index and middle and not ring and not pinky:
        return "Two Fingers"
    if thumb and not index and not middle and not ring and pinky:
        return "Call Me"

    # Thumbs down — thumb down, others somewhat down
    if not thumb and not index and not middle and not ring and not pinky:
        return "Thumbs Down"

    return "Unknown"

def draw_hand_ui(frame, results_list, fps):
    """Draw skeleton, gesture labels, and HUD on frame."""
    h, w = frame.shape[:2]

    # ── HUD bar ──
    cv2.rectangle(frame, (0, 0), (w, 42), (8, 8, 20), -1)
    cv2.putText(frame, "SYNTECXHUB  |  Hand Gesture Recognition  |  Week 3 P2",
                (10, 27), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (100, 180, 255), 1)
    cv2.putText(frame, f"FPS: {fps:.0f}", (w - 80, 27),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (60, 200, 60), 1)

    # ── Bottom bar ──
    cv2.rectangle(frame, (0, h - 35), (w, h), (8, 8, 20), -1)
    cv2.putText(frame, "[Q] Quit  [S] Screenshot  |  Show gestures: Open Palm, Fist, Thumbs Up/Down, 1-2 Fingers, Call Me",
                (10, h - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (80, 80, 120), 1)

    # ── Per-hand results ──
    for i, (gesture, hand_label, landmark_data) in enumerate(results_list):
        action, color = GESTURE_ACTIONS.get(gesture, GESTURE_ACTIONS["Unknown"])

        # Draw landmarks
        mp_drawing.draw_landmarks(
            frame, landmark_data,
            mp_hands.HAND_CONNECTIONS,
            mp_styles.get_default_hand_landmarks_style(),
            mp_styles.get_default_hand_connections_style()
        )

        # Gesture panel per hand
        panel_y = 55 + i * 90
        cv2.rectangle(frame, (10, panel_y), (310, panel_y + 80), (15, 15, 35), -1)
        cv2.rectangle(frame, (10, panel_y), (310, panel_y + 80), color, 1)

        cv2.putText(frame, f"{hand_label} Hand", (20, panel_y + 20),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (150, 150, 200), 1)
        cv2.putText(frame, gesture, (20, panel_y + 45),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.75, color, 2)
        cv2.putText(frame, action, (20, panel_y + 68),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.42, (200, 200, 200), 1)

    # ── No hand detected ──
    if not results_list:
        cv2.putText(frame, "No hand detected — show your hand to the camera",
                    (10, 80), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (60, 60, 100), 1)

    return frame

def draw_finger_indicators(frame, fingers, x_offset, y_offset):
    """Draw finger up/down indicators."""
    labels = ["T", "I", "M", "R", "P"]
    for i, (label, state) in enumerate(zip(labels, fingers)):
        color  = (0, 220, 80) if state else (60, 60, 100)
        cx     = x_offset + i * 22
        cv2.circle(frame, (cx, y_offset), 9, color, -1)
        cv2.putText(frame, label, (cx - 5, y_offset + 4),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.3, (0, 0, 0), 1)

# ─── MAIN ─────────────────────────────────────────────────────────────────────
def main():
    print("=" * 55)
    print("  SYNTECXHUB — Hand Gesture Recognition")
    print("  Week 3 · Project 2")
    print("=" * 55)
    print("\nGestures:")
    for g, (a, _) in GESTURE_ACTIONS.items():
        if g != "Unknown":
            print(f"  {g:15} → {a}")
    print("\nPress Q to quit, S for screenshot\n")

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("[ERROR] Cannot open webcam!")
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 800)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 600)

    prev_time   = datetime.now()
    frame_count = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame = cv2.flip(frame, 1)
        frame_count += 1

        # FPS calc
        now      = datetime.now()
        fps      = 1 / max((now - prev_time).total_seconds(), 0.001)
        prev_time = now

        # Process every frame
        rgb     = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        result  = hands.process(rgb)

        results_list = []

        if result.multi_hand_landmarks:
            for hand_lm, hand_info in zip(
                result.multi_hand_landmarks,
                result.multi_handedness
            ):
                handedness  = hand_info.classification[0].label  # "Left" / "Right"
                fingers     = get_finger_states(hand_lm, handedness)
                gesture     = classify_gesture(fingers)
                results_list.append((gesture, handedness, hand_lm))

                # Draw finger indicators near wrist
                wrist = hand_lm.landmark[0]
                wx    = int(wrist.x * frame.shape[1])
                wy    = int(wrist.y * frame.shape[0]) + 30
                draw_finger_indicators(frame, fingers, wx - 44, wy)

        frame = draw_hand_ui(frame, results_list, fps)
        cv2.imshow("SyntecxHub — Hand Gesture Recognition", frame)

        key = cv2.waitKey(1) & 0xFF
        if key == ord('q'):
            print("[INFO] Quitting...")
            break
        elif key == ord('s'):
            filename = f"gesture_screenshot_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
            cv2.imwrite(filename, frame)
            print(f"[INFO] Screenshot saved: {filename}")

    cap.release()
    cv2.destroyAllWindows()
    hands.close()
    print("[INFO] Session ended.")

if __name__ == "__main__":
    main()
