# VillageVital- AI

VillageVital- AI is a specialized health agent designed for community health volunteers (CHVs) and district health officials in rural areas. It simplifies diagnostics, tracks patient health, and provides real-time outbreak alerts using AI.

## Key Features

- **AI-Powered Diagnostics:** CHVs can record symptoms and get immediate diagnostic suggestions for common illnesses like Malaria and Pneumonia.
- **Malnutrition Detection:** Uses computer vision to assess malnutrition (MAM/SAM) in children under 5 using the device camera.
- **Real-time Outbreak Alerts:** Automatically triggers alerts to district officials when potential outbreaks are detected in specific villages.
- **Patient Registry:** A secure, easy-to-use registry for tracking patient health history in rural communities.
- **Role-Based Access:** Tailored dashboards for both field workers (CHVs) and administrative officials.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, Framer Motion
- **Backend:** Firebase (Authentication, Firestore)
- **AI Engine:** Google Gemini 3 Flash (via `@google/genai`)
- **Icons:** Lucide React

## Getting Started

1. **Login:** Use Google Authentication to sign in.
2. **Register Patient:** Add patients to your local registry with flexible age input (e.g., "5 years", "6 months").
3. **Start Diagnosis:** Select a patient and record symptoms to get AI-driven health insights.
4. **Malnutrition Scan:** Use the camera to perform visual assessments for malnutrition.

## Security

The application uses Firebase Security Rules to ensure that:
- CHVs can only access and manage patients they have registered.
- District officials can view outbreak alerts and high-level health trends for their assigned districts.
- Patient PII is protected and only accessible to authorized health workers.

---
*VillageVital- AI: Empowering Rural Health with Intelligence.*
