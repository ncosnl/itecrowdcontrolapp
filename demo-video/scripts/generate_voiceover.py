import asyncio
import json
import re
import shutil
from pathlib import Path
import edge_tts

VOICE = "fil-PH-BlessicaNeural"
RATE = "+2%"

SCENES = [
    {
        "id": "scene-01-intro",
        "title": "Crowd Control",
        "eyebrow": "SM CITY BATANGAS · LIVE INTELLIGENCE",
        "ttsText": "Ito ang Crowd Control. Real time crowd guide para sa Es Em City Batangas. Para alam mo na agad bago ka pa pumunta.",
        "text": "Ito ang Crowd Control. Real-time crowd guide para sa SM City Batangas. Para alam mo na agad bago ka pa pumunta.",
        "paddingSec": 0.45,
    },
    {
        "id": "scene-02-overview",
        "title": "Live Mall Pulse",
        "eyebrow": "OVERVIEW · REAL-TIME SNAPSHOT",
        "ttsText": "Sa isang tingin lang, kita mo agad ang mall capacity, dami ng tao, at ang pinakatahimik o pinaka-busy na zone. May smooth light at dark mode din.",
        "text": "Sa isang tingin lang, kita mo agad ang mall capacity, dami ng tao, at ang pinakatahimik o pinaka-busy na zone. May smooth light at dark mode din.",
        "paddingSec": 0.35,
    },
    {
        "id": "scene-03-planner",
        "title": "Smart Visit Planner",
        "eyebrow": "AUTO QUEUE WAIT OPTIMIZER",
        "ttsText": "Pumili ng hanggang limang stops at oras ng alis mo. Aayusin ng Smart Order ang ruta mo para mas maikli ang pila.",
        "text": "Pumili ng hanggang limang stops at oras ng alis mo. Aayusin ng Smart Order ang ruta mo para mas maikli ang pila.",
        "paddingSec": 0.40,
    },
    {
        "id": "scene-04-floormap",
        "title": "Interactive Floor Map",
        "eyebrow": "G/F & 2/F · LIVE HEATMAP & ROUTE",
        "ttsText": "Silipin ang Ground at Second Floor na may real time wait pins, heat map, ruta mo, Time Travel preview, at one tap crowd check in.",
        "text": "Silipin ang Ground at Second Floor na may real-time wait pins, heatmap, ruta mo, Time Travel preview, at one-tap crowd check-in.",
        "paddingSec": 0.35,
    },
    {
        "id": "scene-05-forecast",
        "title": "Forecast & Area Insights",
        "eyebrow": "SMART SWAPS · HOURLY CHARTS",
        "ttsText": "Sa Forecast, makikita mo kung kailan maluwag. May Smart Swaps para iwas siksikan, at kada oras na charts para sa bawat zone.",
        "text": "Sa Forecast, makikita mo kung kailan maluwag. May Smart Swaps para iwas siksikan, at kada oras na charts para sa bawat zone.",
        "paddingSec": 0.40,
    },
    {
        "id": "scene-06-ai",
        "title": "Live Crowd AI",
        "eyebrow": "INSTANT MALL RECOMMENDATIONS",
        "ttsText": "Tanungin lang si Crowd A. I. para sa real time tips gamit ang totoong wait times, na may zone cards na puwede mong i-add sa plan mo.",
        "text": "Tanungin lang si Crowd AI para sa real-time tips gamit ang totoong wait times, na may zone cards na puwede mong i-add sa plan mo.",
        "paddingSec": 0.35,
    },
    {
        "id": "scene-07-outro",
        "title": "Know Before You Go",
        "eyebrow": "CROWD CONTROL · SM CITY BATANGAS",
        "ttsText": "Crowd Control para sa Es Em City Batangas. Alam mo na, bago ka pumunta.",
        "text": "Crowd Control para sa SM City Batangas. Alam mo na, bago ka pumunta.",
        "paddingSec": 0.65,
    },
]


def normalize_display_caption(text: str) -> str:
    replacements = [
        (r"\bEs\s+Em\b", "SM"),
        (r"\bCrowd\s+A\.?\s+I\.?\b", "Crowd AI"),
        (r"\bA\.?\s+I\.?\b", "AI"),
        (r"\bReal\s+time\b", "Real-time"),
        (r"\breal\s+time\b", "real-time"),
        (r"\bheat\s+map\b", "heatmap"),
        (r"\bone\s+tap\b", "one-tap"),
        (r"\bcheck\s+in\b", "check-in"),
    ]
    out = text
    for pat, repl in replacements:
        out = re.sub(pat, repl, out)
    return out


def fmt_srt_time(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    hrs = ms // 3_600_000
    ms %= 3_600_000
    mins = ms // 60_000
    ms %= 60_000
    secs = ms // 1000
    ms %= 1000
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def build_caption_chunks(words: list[dict], max_words: int = 8) -> list[dict]:
    if not words:
        return []
    # Merge multi-token phonetic pairs ("Es"+"Em", "A"+"I", "heat"+"map", "Real"+"time", "one"+"tap", "check"+"in")
    # so they never get split across two different caption bubbles
    pair_merges = {
        ("es", "em"): "SM",
        ("a", "i"): "AI",
        ("real", "time"): "real-time",
        ("heat", "map"): "heatmap",
        ("one", "tap"): "one-tap",
        ("check", "in"): "check-in",
    }
    merged: list[dict] = []
    i = 0
    while i < len(words):
        if i + 1 < len(words):
            k = (words[i]["text"].rstrip(".").lower(), words[i + 1]["text"].rstrip(".").lower())
            if k in pair_merges:
                disp = pair_merges[k]
                if k == ("real", "time") and words[i]["text"][0].isupper():
                    disp = "Real-time"
                merged.append(
                    {
                        "startSec": words[i]["startSec"],
                        "endSec": words[i + 1]["endSec"],
                        "text": disp,
                    }
                )
                i += 2
                continue
        merged.append(words[i])
        i += 1

    chunks = []
    buf = []
    for w in merged:
        buf.append(w)
        ends_clause = w["text"].endswith((".", ",", "?", "!"))
        if len(buf) >= max_words or (ends_clause and len(buf) >= 4):
            chunks.append(
                {
                    "startSec": buf[0]["startSec"],
                    "endSec": buf[-1]["endSec"],
                    "text": normalize_display_caption(" ".join(x["text"] for x in buf)),
                }
            )
            buf = []
    if buf:
        # Merge 1-word trailing orphan ("mo", "pa") cleanly into the previous caption bubble
        if len(buf) == 1 and chunks:
            chunks[-1]["endSec"] = buf[0]["endSec"]
            chunks[-1]["text"] = normalize_display_caption(
                chunks[-1]["text"] + " " + buf[0]["text"]
            )
        else:
            chunks.append(
                {
                    "startSec": buf[0]["startSec"],
                    "endSec": buf[-1]["endSec"],
                    "text": normalize_display_caption(" ".join(x["text"] for x in buf)),
                }
            )
    return chunks


async def generate_scene(scene: dict, assets_dir: Path, public_dir: Path) -> dict:
    scene_id = scene["id"]
    mp3_asset = assets_dir / f"{scene_id}.mp3"
    mp3_public = public_dir / f"{scene_id}.mp3"
    srt_path = assets_dir / f"{scene_id}.srt"

    speak_text = scene.get("ttsText", scene["text"])
    communicate = edge_tts.Communicate(
        speak_text, voice=VOICE, rate=RATE, boundary="WordBoundary"
    )

    word_cues = []
    sentence_cues = []
    with open(mp3_asset, "wb") as f:
        async for chunk in communicate.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                f.write(chunk["data"])
            elif ctype == "WordBoundary":
                start_s = chunk["offset"] / 10_000_000.0
                dur_s = chunk["duration"] / 10_000_000.0
                word_cues.append(
                    {
                        "startSec": round(start_s, 3),
                        "endSec": round(start_s + dur_s, 3),
                        "text": chunk["text"],
                    }
                )
            elif ctype == "SentenceBoundary":
                start_s = chunk["offset"] / 10_000_000.0
                dur_s = chunk["duration"] / 10_000_000.0
                sentence_cues.append(
                    {
                        "startSec": round(start_s, 3),
                        "endSec": round(start_s + dur_s, 3),
                        "text": normalize_display_caption(chunk["text"]),
                    }
                )

    shutil.copy2(mp3_asset, mp3_public)

    captions = build_caption_chunks(word_cues) if word_cues else sentence_cues
    with open(srt_path, "w", encoding="utf-8") as srt:
        for i, c in enumerate(captions, 1):
            srt.write(
                f"{i}\n{fmt_srt_time(c['startSec'])} --> {fmt_srt_time(c['endSec'])}\n{c['text']}\n\n"
            )

    print(
        f"Generated {scene_id}: {mp3_asset.stat().st_size} bytes, {len(word_cues)} words, {len(captions)} caption chunks"
    )
    return {
        "id": scene["id"],
        "title": scene["title"],
        "eyebrow": scene["eyebrow"],
        "text": scene["text"],
        "paddingSec": scene["paddingSec"],
        "audioFile": f"audio/{scene_id}.mp3",
        "captions": captions,
        "wordCount": len(word_cues),
    }


async def main():
    root = Path(__file__).resolve().parent.parent
    assets_dir = root / "assets" / "audio"
    public_dir = root / "public" / "audio"
    assets_dir.mkdir(parents=True, exist_ok=True)
    public_dir.mkdir(parents=True, exist_ok=True)

    results = []
    for scene in SCENES:
        results.append(await generate_scene(scene, assets_dir, public_dir))

    cues_path = assets_dir / "cues.json"
    with open(cues_path, "w", encoding="utf-8") as f:
        json.dump({"voice": VOICE, "rate": RATE, "scenes": results}, f, indent=2)
    print(f"Saved cue metadata to {cues_path}")


if __name__ == "__main__":
    asyncio.run(main())
