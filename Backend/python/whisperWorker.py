import sys
import json
from faster_whisper import WhisperModel

print("Loading Whisper model...", file=sys.stderr)

model = WhisperModel(
    "small",          # baad me env se karenge
    device="cpu",
    compute_type="int8"
)

print("Worker Ready", file=sys.stderr)

# Notify node process
print(json.dumps({"ready": True}))
sys.stdout.flush()


def transcribe(audio_path):

    segments, info = model.transcribe(
    audio_path,

    task="translate",          # Hindi -> English

    language=None,

    beam_size=1,
    best_of=1,

    vad_filter=True,

    condition_on_previous_text=False,

    word_timestamps=False,

    temperature=0,

    compression_ratio_threshold=2.4,
    log_prob_threshold=-1.0,
    no_speech_threshold=0.6,
    )

    transcript = []
    full_text = ""

    for segment in segments:

        text = segment.text.strip()

        transcript.append({
            "start": segment.start,
            "end": segment.end,
            "text": text
        })

        full_text += text + " "

    return {

        "success": True,

        "provider": "local-whisper",

        "language": info.language,

        "languageProbability": info.language_probability,

        "text": full_text.strip(),

        "segments": transcript

    }


while True:

    line = sys.stdin.readline()

    if not line:
        break

    try:

        request = json.loads(line)

        audio_path = request["audioPath"]

        response = transcribe(audio_path)

        response["id"] = request["id"]

        print(json.dumps(response))

        sys.stdout.flush()

    except Exception as e:

        print(json.dumps({

            "id": request.get("id") if "request" in locals() else None,

            "success": False,

            "error": str(e)

        }))

        sys.stdout.flush()