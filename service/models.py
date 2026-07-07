import io

import numpy as np
import segmentation_models_pytorch as smp
import torch
import torch.nn as nn
import torchvision.models as tv_models
from PIL import Image

MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]

# Orden identico a full_dataset.class_to_idx del notebook de entrenamiento
# (torchvision.datasets.ImageFolder ordena las carpetas alfabeticamente):
# Abrasions=0, Bruises=1, Burns=2, Cut=3, Ingrown_nails=4, Laceration=5, Stab_wound=6
WOUND_CLASSES = [
    "Abrasion",
    "Hematoma",
    "Quemadura",
    "Corte",
    "Una encarnada",
    "Laceracion",
    "Herida punzante",
]


def _normalize(img_array: np.ndarray) -> torch.Tensor:
    """img_array: HWC float32 en [0,1]. Devuelve CHW normalizado con stats de ImageNet."""
    tensor = torch.from_numpy(img_array).permute(2, 0, 1).float()
    mean = torch.tensor(MEAN).view(3, 1, 1)
    std = torch.tensor(STD).view(3, 1, 1)
    return (tensor - mean) / std


def load_image(image_bytes: bytes) -> Image.Image:
    return Image.open(io.BytesIO(image_bytes)).convert("RGB")


def preprocess_for_classifier(img: Image.Image) -> torch.Tensor:
    """Replica transform_val_cls del notebook: resize 224x224 + normalize ImageNet."""
    resized = img.resize((224, 224), Image.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    return _normalize(arr).unsqueeze(0)


def preprocess_for_segmenter(img: Image.Image) -> torch.Tensor:
    """Replica transform_seg_val del notebook: resize 256x256 + normalize ImageNet."""
    resized = img.resize((256, 256), Image.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    return _normalize(arr).unsqueeze(0)


def build_unet() -> nn.Module:
    return smp.Unet(
        encoder_name="resnet50",
        encoder_weights=None,
        in_channels=3,
        classes=1,
        activation=None,
    )


def build_resnet18_classifier() -> nn.Module:
    model = tv_models.resnet18(weights=None)
    num_ftrs = model.fc.in_features
    model.fc = nn.Sequential(nn.Dropout(0.4), nn.Linear(num_ftrs, len(WOUND_CLASSES)))
    return model


def load_checkpoint(model: nn.Module, path: str, device: torch.device) -> nn.Module:
    ckpt = torch.load(path, map_location=device)
    state_dict = ckpt["model_state_dict"] if "model_state_dict" in ckpt else ckpt
    model.load_state_dict(state_dict)
    model.to(device)
    model.eval()
    return model
