"""
╔══════════════════════════════════════════════════════════╗
║   SYNTECXHUB AI INTERNSHIP — WEEK 3 PROJECT 1           ║
║   Face Detection & Recognition using OpenCV             ║
╚══════════════════════════════════════════════════════════╝

INSTALL:
    pip install opencv-python opencv-contrib-python numpy

RUN:
    python face_recognition_app.py

CONTROLS:
    R  — Register new face (enter name when prompted)
    Q  — Quit
    S  — Save screenshot
"""

import cv2
import numpy as np
import os
import json
from datetime import datetime

# ─── CONFIG ───────────────────────────────────────────────────────────────────
FACES_DIR = "registered_faces"
LOG_FILE   = "recognition_log.json"
os.makedirs(FACES_DIR, exist_ok=True)

# ─── LOAD HAAR CASCADE ────────────────────────────────────────────────────────
face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

# ─── LBPH FACE RECOGNIZER ─────────────────────────────────────────────────────
recognizer   = cv2.face.LBPHFaceRecognizer_create()
label_map    = {}   # id → name
is_trained   = False
log_entries  = []

def load_registered_faces():
    """Load all registered face images and train the recognizer."""
    global is_trained, label_map
    faces, labels = [], []
    label_map = {}
    label_id = 0

    for person_name in os.listdir(FACES_DIR):
        person_dir = os.path.join(FACES_DIR, person_name)
        if not os.path.isdir(person_dir):
            continue
        label_map[label_id] = person_name
        for img_file in os.listdir(person_dir):
            img_path = os.path.join(person_dir, img_file)
            img      = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
            if img is not None:
                faces.append(img)
                labels.append(label_id)
        label_id += 1

    if faces:
        recognizer.train(faces, np.array(labels))
        is_trained = True
        print(f"[INFO] Trained on {len(faces)} face(s) for {len(label_map)} person(s).")
    else:
        print("[INFO] No registered faces found. Press R to register.")

def register_face(frame, name):
    """Capture and save face samples for a new person."""
    person_dir = os.path.join(FACES_DIR, name)
    os.makedirs(person_dir, exist_ok=True)

    gray  = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)

    if len(faces) == 0:
        return False, "No face detected! Make sure your face is visible."

    count = len(os.listdir(person_dir))
    for (x, y, w, h) in faces[:1]:  # Register first face only
        face_roi = cv2.resize(gray[y:y+h, x:x+w], (100, 100))
        filename = os.path.join(person_dir, f"face_{count+1}.jpg")
        cv2.imwrite(filename, face_roi)
        count += 1

    load_registered_faces()
    return True, f"Registered {count} sample(s) for '{name}'"

def detect_and_recognize(frame):
    """Detect faces and recognize known ones."""
    gray  = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.2, minNeighbors=6, minSize=(60, 60))
    results = []

    for (x, y, w, h) in faces:
        face_roi = cv2.resize(gray[y:y+h, x:x+w], (100, 100))
        name       = "Unknown"
        confidence = 0

        if is_trained:
            label, conf = recognizer.predict(face_roi)
            confidence  = round(100 - conf, 1)  # Convert distance to confidence %
            if conf < 80:  # Threshold — lower = stricter
                name = label_map.get(label, "Unknown")
            else:
                name = "Unknown"

        results.append((x, y, w, h, name, confidence))

    return results

def draw_results(frame, results, status_msg=""):
    """Draw bounding boxes, labels, and UI on the frame."""
    overlay = frame.copy()

    for (x, y, w, h, name, conf) in results:
        # Color: green = known, red = unknown
        color = (0, 220, 100) if name != "Unknown" else (0, 60, 220)

        # Bounding box
        cv2.rectangle(frame, (x, y), (x+w, y+h), color, 2)

        # Corner accents
        t = 15
        for (px, py, dx, dy) in [(x, y, 1, 1), (x+w, y, -1, 1), (x, y+h, 1, -1), (x+w, y+h, -1, -1)]:
            cv2.line(frame, (px, py), (px + dx*t, py), color, 3)
            cv2.line(frame, (px, py), (px, py + dy*t), color, 3)

        # Label background
        label = f"{name}" + (f"  {conf}%" if name != "Unknown" else "")
        (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 1)
        cv2.rectangle(frame, (x, y - th - 12), (x + tw + 10, y), color, -1)
        cv2.putText(frame, label, (x + 5, y - 5),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 1)

    # ── HUD ──
    h_fr, w_fr = frame.shape[:2]
    cv2.rectangle(frame, (0, 0), (w_fr, 38), (10, 10, 25), -1)
    cv2.putText(frame, "SYNTECXHUB  |  Face Recognition  |  Week 3 P1",
                (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (100, 180, 255), 1)

    # Controls hint
    hints = "[R] Register  [S] Screenshot  [Q] Quit"
    cv2.putText(frame, hints, (10, h_fr - 10),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, (80, 80, 120), 1)

    # Face count
    count_txt = f"Faces: {len(results)}  |  Registered: {len(label_map)}"
    cv2.putText(frame, count_txt, (w_fr - 250, h_fr - 10),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, (80, 120, 80), 1)

    # Status message
    if status_msg:
        cv2.rectangle(frame, (0, 38), (w_fr, 68), (20, 40, 20), -1)
        cv2.putText(frame, status_msg, (10, 60),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 120), 1)

    return frame

def save_log(results):
    """Log recognition events."""
    for (_, _, _, _, name, conf) in results:
        if name != "Unknown":
            log_entries.append({
                "time": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "name": name,
                "confidence": conf
            })
    if log_entries:
        with open(LOG_FILE, "w") as f:
            json.dump(log_entries[-50:], f, indent=2)

# ─── MAIN ─────────────────────────────────────────────────────────────────────
def main():
    print("=" * 55)
    print("  SYNTECXHUB — Face Detection & Recognition")
    print("  Week 3 · Project 1")
    print("=" * 55)

    load_registered_faces()

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("[ERROR] Cannot open webcam!")
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 800)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 600)

    status_msg    = "Ready! Press R to register your face."
    register_mode = False
    pending_name  = ""
    frame_count   = 0

    print("\nControls:")
    print("  R — Register new face")
    print("  S — Save screenshot")
    print("  Q — Quit\n")

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame = cv2.flip(frame, 1)  # Mirror
        frame_count += 1

        # Detect & recognize every frame
        results = detect_and_recognize(frame)

        # Log every 30 frames
        if frame_count % 30 == 0:
            save_log(results)

        frame = draw_results(frame, results, status_msg)
        cv2.imshow("SyntecxHub — Face Recognition", frame)

        key = cv2.waitKey(1) & 0xFF

        if key == ord('q'):
            print("[INFO] Quitting...")
            break

        elif key == ord('r'):
            # Ask for name in terminal
            cv2.destroyAllWindows()
            name = input("\nEnter person name to register: ").strip()
            if name:
                ret2, frame2 = cap.read()
                if ret2:
                    frame2 = cv2.flip(frame2, 1)
                    success, msg = register_face(frame2, name)
                    status_msg = msg
                    print(f"[INFO] {msg}")
            cv2.namedWindow("SyntecxHub — Face Recognition")

        elif key == ord('s'):
            filename = f"screenshot_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
            cv2.imwrite(filename, frame)
            status_msg = f"Screenshot saved: {filename}"
            print(f"[INFO] {status_msg}")

    cap.release()
    cv2.destroyAllWindows()
    print(f"\n[INFO] Session ended. Log saved to {LOG_FILE}")

if __name__ == "__main__":
    main()
