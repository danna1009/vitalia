import base64
import os
from contextlib import asynccontextmanager
from pathlib import Path

import torch
import torch.nn.functional as F
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from models import (
    WOUND_CLASSES,
    build_resnet18_classifier,
    build_unet,
    load_checkpoint,
    load_image,
    preprocess_for_classifier,
    preprocess_for_segmenter,
)

CHECKPOINT_DIR = Path(os.environ.get("CHECKPOINT_DIR", Path(__file__).parent / "checkpoints"))
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

models: dict[str, torch.nn.Module] = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    models["unet"] = load_checkpoint(build_unet(), str(CHECKPOINT_DIR / "unet_resnet50.pth"), DEVICE)
    models["classifier"] = load_checkpoint(
        build_resnet18_classifier(), str(CHECKPOINT_DIR / "resnet18_cls.pth"), DEVICE
    )
    print(f"Modelos cargados desde {CHECKPOINT_DIR} en {DEVICE}")
    yield
    models.clear()


app = FastAPI(title="Vitalia - Servicio de inferencia de heridas", lifespan=lifespan)


class AnalyzeRequest(BaseModel):
    image_base64: str


class AnalyzeResponse(BaseModel):
    wound_class: str
    confidence: float
    coverage_pct: float
    class_probabilities: dict[str, float]


@app.get("/health")
def health():
    return {"status": "ok", "device": str(DEVICE), "models_loaded": list(models.keys())}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest):
    if "unet" not in models or "classifier" not in models:
        raise HTTPException(status_code=503, detail="Modelos aun no cargados")

    try:
        image_bytes = base64.b64decode(req.image_base64)
        img = load_image(image_bytes)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Imagen invalida: {exc}") from exc

    with torch.inference_mode():
        # Modulo B - clasificacion del tipo de herida (ResNet18, 7 clases)
        cls_input = preprocess_for_classifier(img).to(DEVICE)
        logits = models["classifier"](cls_input)
        probs = F.softmax(logits, dim=1).squeeze(0).cpu()
        pred_idx = int(torch.argmax(probs).item())
        confidence = float(probs[pred_idx].item())

        # Modulo A - segmentacion binaria del area de la herida (U-Net + ResNet50)
        seg_input = preprocess_for_segmenter(img).to(DEVICE)
        mask_logits = models["unet"](seg_input)
        mask = torch.sigmoid(mask_logits) > 0.5
        coverage_pct = float(mask.float().mean().item() * 100)

    return AnalyzeResponse(
        wound_class=WOUND_CLASSES[pred_idx],
        confidence=round(confidence, 4),
        coverage_pct=round(coverage_pct, 2),
        class_probabilities={WOUND_CLASSES[i]: round(float(p), 4) for i, p in enumerate(probs)},
    )
