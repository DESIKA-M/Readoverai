from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import tempfile, os, sqlite3, uuid, json, subprocess
from datetime import datetime
from groq import Groq
from pathlib import Path
from pydantic import BaseModel
import shutil

app = FastAPI(title="LectureNotes AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = Groq(api_key="REDACTED_GROQ_API_KEY")

DB_PATH = "sessions.db"
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

def init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            filename TEXT,
            transcript TEXT,
            summary TEXT,
            keywords TEXT,
            quiz TEXT,
            created_at TEXT
        )
    """)
    conn.commit()
    conn.close()

init_db()


def save_session(session_id, filename, transcript, summary, keywords, quiz):
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        "INSERT OR REPLACE INTO sessions VALUES (?,?,?,?,?,?,?)",
        (session_id, filename, transcript, summary,
         json.dumps(keywords), json.dumps(quiz), datetime.now().isoformat())
    )
    conn.commit()
    conn.close()


def get_session(session_id):
    conn = sqlite3.connect(DB_PATH)
    row = conn.execute("SELECT * FROM sessions WHERE id=?", (session_id,)).fetchone()
    conn.close()
    if not row:
        return None
    return {
        "id": row[0], "filename": row[1], "transcript": row[2],
        "summary": row[3], "keywords": json.loads(row[4]),
        "quiz": json.loads(row[5]), "created_at": row[6]
    }


def get_all_sessions():
    conn = sqlite3.connect(DB_PATH)
    rows = conn.execute("SELECT id, filename, created_at FROM sessions ORDER BY created_at DESC").fetchall()
    conn.close()
    return [{"id": r[0], "filename": r[1], "created_at": r[2]} for r in rows]


async def process_audio(audio_path, filename):
    with open(audio_path, "rb") as audio:
        transcription = client.audio.transcriptions.create(
            file=(filename, audio),
            model="whisper-large-v3",
            response_format="verbose_json",
            language="en"
        )
    transcript = transcription.text

    summary_resp = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": "You are an expert academic note-taker. Given a lecture transcript, produce clear structured study notes. Format: start with a one-paragraph overview, then use sections with headers (##) for each major topic. Be concise but thorough."},
            {"role": "user", "content": f"Transcript:\n{transcript}"}
        ],
        max_tokens=1500, temperature=0.3
    )
    summary = summary_resp.choices[0].message.content

    kw_resp = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": "Extract the 8-12 most important technical keywords or concepts from this lecture. Return ONLY a JSON array of strings. Example: [\"photosynthesis\", \"chlorophyll\"]"},
            {"role": "user", "content": transcript}
        ],
        max_tokens=200, temperature=0.1
    )
    try:
        kw_text = kw_resp.choices[0].message.content.strip().replace("```json","").replace("```","").strip()
        keywords = json.loads(kw_text)
    except:
        keywords = []

    quiz_resp = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": "Generate exactly 5 multiple-choice quiz questions from this lecture transcript. Return ONLY valid JSON array. Each item: {\"question\": str, \"options\": [str,str,str,str], \"answer\": int (0-indexed), \"explanation\": str}"},
            {"role": "user", "content": transcript}
        ],
        max_tokens=1500, temperature=0.4
    )
    try:
        quiz_text = quiz_resp.choices[0].message.content.strip().replace("```json","").replace("```","").strip()
        quiz = json.loads(quiz_text)
    except:
        quiz = []

    return transcript, summary, keywords, quiz


@app.get("/")
def root():
    return {"status": "LectureNotes AI backend running"}


@app.post("/api/transcribe")
async def transcribe(file: UploadFile = File(...)):
    allowed = [".mp3", ".wav", ".m4a", ".mp4", ".webm", ".ogg"]
    ext = Path(file.filename).suffix.lower()
    if ext not in allowed:
        raise HTTPException(400, f"Unsupported format. Allowed: {allowed}")

    session_id = str(uuid.uuid4())
    save_path = UPLOAD_DIR / f"{session_id}{ext}"

    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        transcript, summary, keywords, quiz = await process_audio(save_path, file.filename)
        save_session(session_id, file.filename, transcript, summary, keywords, quiz)
        return {
            "session_id": session_id, "filename": file.filename,
            "transcript": transcript, "summary": summary,
            "keywords": keywords, "quiz": quiz
        }
    except Exception as e:
        raise HTTPException(500, str(e))
    finally:
        if save_path.exists():
            save_path.unlink()


class YouTubeRequest(BaseModel):
    url: str
    format: str = "mp3"


@app.get("/api/youtube/info")
async def youtube_info(url: str):
    try:
        result = subprocess.run(
            ["yt-dlp", "--dump-json", "--no-playlist", url],
            capture_output=True, text=True, timeout=30
        )
        if result.returncode != 0:
            raise HTTPException(400, "Could not fetch video info")
        info = json.loads(result.stdout)
        duration = info.get("duration", 0)
        return {
            "title": info.get("title", "Unknown"),
            "duration": duration,
            "duration_str": f"{duration // 60}:{duration % 60:02d}",
            "thumbnail": info.get("thumbnail", ""),
            "uploader": info.get("uploader", ""),
            "too_long": duration > 1800
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(400, str(e))


@app.post("/api/youtube")
async def process_youtube(req: YouTubeRequest):
    if "youtube.com" not in req.url and "youtu.be" not in req.url:
        raise HTTPException(400, "Only YouTube URLs are supported")

    session_id = str(uuid.uuid4())
    tmp_dir = UPLOAD_DIR / session_id
    tmp_dir.mkdir(exist_ok=True)

    try:
        output_template = str(tmp_dir / "audio.%(ext)s")

        # Try with audio conversion first
        cmd = ["yt-dlp", "-x", "--audio-format", req.format if req.format in ["mp3","wav","m4a"] else "mp3",
               "--audio-quality", "0", "-o", output_template, "--no-playlist", "--max-filesize", "25m", req.url]

        result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)

        # If ffmpeg missing, fallback to raw download (webm/opus)
        if result.returncode != 0 and "ffmpeg" in result.stderr.lower():
            cmd_fallback = ["yt-dlp", "-f", "bestaudio", "-o", output_template,
                           "--no-playlist", "--max-filesize", "25m", req.url]
            result = subprocess.run(cmd_fallback, capture_output=True, text=True, timeout=120)

        if result.returncode != 0:
            raise HTTPException(500, f"Download failed: {result.stderr[-400:]}")

        downloaded = list(tmp_dir.glob("audio.*"))
        if not downloaded:
            raise HTTPException(500, "Download completed but file not found")

        audio_path = downloaded[0]
        filename = f"youtube_{session_id[:8]}{audio_path.suffix}"

        size_mb = audio_path.stat().st_size / (1024 * 1024)
        if size_mb > 24:
            raise HTTPException(400, f"File too large ({size_mb:.1f}MB). Try a shorter video (under 30 mins).")

        transcript, summary, keywords, quiz = await process_audio(audio_path, filename)
        save_session(session_id, filename, transcript, summary, keywords, quiz)

        return {
            "session_id": session_id, "filename": filename,
            "transcript": transcript, "summary": summary,
            "keywords": keywords, "quiz": quiz,
            "source": "youtube", "original_url": req.url
        }

    except HTTPException:
        raise
    except subprocess.TimeoutExpired:
        raise HTTPException(500, "Download timed out. Try a shorter video.")
    except Exception as e:
        raise HTTPException(500, str(e))
    finally:
        if tmp_dir.exists():
            shutil.rmtree(tmp_dir, ignore_errors=True)


@app.get("/api/sessions")
def list_sessions():
    return get_all_sessions()


@app.get("/api/sessions/{session_id}")
def get_session_route(session_id: str):
    session = get_session(session_id)
    if not session:
        raise HTTPException(404, "Session not found")
    return session

class AgentRequest(BaseModel):
    message: str
    transcript: str
    summary: str
    keywords: list
    history: list = []


@app.post("/api/agent")
async def agent(req: AgentRequest):
    """Context-aware AI agent that knows the lecture content"""

    # Build conversation history for multi-turn chat
    history_messages = []
    for msg in req.history:
        if msg.get('role') in ['user', 'assistant']:
            history_messages.append({
                "role": msg['role'],
                "content": msg['content']
            })

    system_prompt = f"""You are an expert academic tutor assistant. You have just analyzed a lecture and have full knowledge of its content.

LECTURE SUMMARY:
{req.summary}

KEY CONCEPTS: {', '.join(req.keywords)}

FULL TRANSCRIPT (for detailed reference):
{req.transcript[:3000]}  

Your job is to help the student understand this lecture deeply. You can:
- Explain any concept from the lecture in simpler terms
- Generate additional quiz questions
- Identify the most exam-important topics
- Create flashcards
- Clarify confusing parts
- Connect concepts to real-world examples
- Suggest what to study next

Be conversational, encouraging, and concise. Use **bold** for key terms.
Always ground your answers in the actual lecture content above."""

    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history_messages)
    messages.append({"role": "user", "content": req.message})

    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=messages,
            max_tokens=800,
            temperature=0.7
        )
        return {"response": response.choices[0].message.content}
    except Exception as e:
        raise HTTPException(500, str(e))

@app.delete("/api/sessions/{session_id}")
def delete_session(session_id: str):
    conn = sqlite3.connect(DB_PATH)
    conn.execute("DELETE FROM sessions WHERE id=?", (session_id,))
    conn.commit()
    conn.close()
    return {"deleted": session_id}
