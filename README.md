# 🎙️ LectureNotes AI

Upload lecture audio → Get transcript + structured notes + keywords + quiz. Instantly.

Built with: **FastAPI** · **Next.js 14** · **Groq API** (Whisper + LLaMA 3) · **SQLite**

---

## ⚡ Setup in 10 Minutes

### Step 1 — Get Your Free Groq API Key
1. Go to **https://console.groq.com**
2. Sign up (free, no credit card)
3. Click **API Keys** → **Create API Key**
4. Copy the key — you'll need it in Step 3

---

### Step 2 — Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# Mac/Linux:
source venv/bin/activate
# Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Step 3 — Set API Key & Run Backend

```bash
# Mac/Linux:
export GROQ_API_KEY=your_key_here
uvicorn main:app --reload --port 8000

# Windows CMD:
set GROQ_API_KEY=your_key_here
uvicorn main:app --reload --port 8000

# Windows PowerShell:
$env:GROQ_API_KEY="your_key_here"
uvicorn main:app --reload --port 8000
```

Backend is now running at: **http://localhost:8000**
You can test it at: **http://localhost:8000/docs** (auto-generated API docs)

---

### Step 4 — Frontend Setup

Open a **new terminal**:

```bash
cd frontend
npm install
npm run dev
```

Frontend is now running at: **http://localhost:3000**

---

## 🚀 Using the App

1. Open **http://localhost:3000**
2. Drag & drop any audio file (MP3, WAV, M4A, MP4, WebM)
3. Wait 30–90 seconds depending on audio length
4. Get:
   - 📝 **Structured study notes** (markdown formatted)
   - 🎯 **Raw transcript** (full text)
   - 🏷️ **Keywords** (8–12 key concepts)
   - ❓ **Quiz** (5 MCQ questions with explanations)
5. Past sessions are saved — click **History** to reload them

---

## 🏗️ Architecture

```
Browser (Next.js 14)
    │
    │  POST /api/transcribe (multipart audio)
    ▼
FastAPI Backend
    ├── Groq Whisper Large-v3  →  Raw transcript
    ├── Groq LLaMA 3 8B        →  Structured notes
    ├── Groq LLaMA 3 8B        →  Keywords (JSON)
    ├── Groq LLaMA 3 8B        →  Quiz questions (JSON)
    └── SQLite                 →  Session persistence
```

### Production Architecture (beyond this MVP)
For scale, this MVP's Groq API layer would be replaced with:
- **Apache Kafka** → audio stream ingestion
- **Apache Flink** → real-time audio chunking and VAD
- **Self-hosted Whisper on Triton** → GPU inference at scale  
- **Pinecone / Weaviate** → vector store for note search (RAG)
- **MLflow** → model versioning and monitoring
- **AWS EKS** → Kubernetes orchestration

---

## 📁 Project Structure

```
lecturenotes/
├── backend/
│   ├── main.py           # FastAPI app — all API routes
│   ├── requirements.txt  # Python dependencies
│   └── sessions.db       # SQLite (auto-created on first run)
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── page.tsx       # Main app page
    │   │   ├── layout.tsx     # Root layout
    │   │   └── globals.css    # Global styles
    │   ├── components/
    │   │   ├── UploadZone.tsx # Drag-and-drop audio upload
    │   │   ├── Processing.tsx # Processing animation with stages
    │   │   ├── Results.tsx    # Tabbed results viewer
    │   │   └── Quiz.tsx       # Interactive quiz with scoring
    │   └── lib/
    │       └── api.ts         # API client functions
    ├── next.config.js         # API proxy to backend
    └── tailwind.config.js     # Custom design tokens
```

---

## 🔧 Troubleshooting

**"GROQ_API_KEY not set" error**  
→ Make sure you exported the key in the same terminal where you run uvicorn

**"Upload failed" error**  
→ Check backend terminal for the full error message  
→ Groq free tier has rate limits — wait 60s and retry

**Audio file not accepted**  
→ Supported: MP3, WAV, M4A, MP4, WebM, OGG  
→ Max file size for Groq API: 25MB

**Frontend can't reach backend**  
→ Make sure backend is running on port 8000  
→ Check next.config.js proxy settings

**Quiz/keywords returned empty**  
→ Audio was too short or unclear  
→ LLM sometimes returns malformed JSON — retry with another file

---

## 💡 Demo Tips (For Your Presentation)

1. **Pre-process a good audio file** — download a 5-10 min YouTube lecture with `yt-dlp`:
   ```bash
   pip install yt-dlp
   yt-dlp -x --audio-format mp3 "https://youtube.com/watch?v=YOUR_ID" -o lecture.mp3
   ```

2. **Run it once before presenting** — warm up the API, ensure it works

3. **Screen record your demo** as a backup in case of live issues

4. **Show the architecture slide separately** — explain what Kafka/Flink/Pinecone would replace in production

---

## 📊 Evaluation Metrics to Mention

| Metric | Target | Tool |
|--------|--------|------|
| Word Error Rate (WER) | < 8% on clear audio | `jiwer` library |
| ROUGE-L (summary quality) | > 0.40 | `rouge-score` library |
| API response time | < 90s for 10min audio | Measured manually |
| Quiz factual accuracy | > 85% | Human evaluation |
