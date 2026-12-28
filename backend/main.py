import base64
import io
import json
from typing import List, Optional

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from PIL import Image

from processor import cutout_hero_image, export_bytes, render_thumbnail_layers

app = FastAPI(title="Thumbnail Maker Studio API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/cutout")
async def api_cutout(file: UploadFile = File(...)):
    data = await file.read()
    cutout_img = cutout_hero_image(data)
    buf = io.BytesIO()
    cutout_img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return {
        "cutoutDataUrl": f"data:image/png;base64,{b64}",
        "width": cutout_img.width,
        "height": cutout_img.height,
    }


@app.post("/api/render")
async def api_render(
    config_json: str = Form(...),
    export_format: str = Form("png"),
    bg_file: Optional[UploadFile] = File(None),
    hero_cutout_file: Optional[UploadFile] = File(None),
    inset_files: List[UploadFile] = File(default=[]),
):
    config = json.loads(config_json)

    bg_img = Image.open(io.BytesIO(await bg_file.read())) if bg_file else None
    hero_img = Image.open(io.BytesIO(await hero_cutout_file.read())) if hero_cutout_file else None

    insets = []
    for f in inset_files:
        insets.append(Image.open(io.BytesIO(await f.read())))

    final_img, layers = render_thumbnail_layers(bg_img, hero_img, insets, config)
    payload, media_type, filename = export_bytes(final_img, layers, fmt=export_format)

    return Response(
        content=payload,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
