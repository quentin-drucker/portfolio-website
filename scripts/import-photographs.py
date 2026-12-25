"""Makes the site's copies of the photographs: whole, sRGB, 2000 px on the long side, no camera data.
python -X utf8 scripts/import-photographs.py <folder with the edited photographs>"""
import io, sys
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

PICKS = {
    "elephant-splash": "Portland Zoo/IMG_3602", "fish-light": "Seattle Aquarium/Final29 v2", "anemone": "Seattle Aquarium/Final23 v2",
    "bear": "Seattle Zoo/_MG_4483", "gorilla-lying": "Seattle Zoo/IMG_4671", "bird-window": "Portland Zoo/IMG_3651",
    "eagle": "Portland Zoo/IMG_3528", "orange-fish": "Seattle Aquarium/Final12 v2", "wrasse": "Seattle Aquarium/Final22 v2",
    "oystercatcher": "Seattle Aquarium/Final33 v2", "school": "Seattle Aquarium/Final34 v2", "rhino": "Seattle Zoo/IMG_4524",
    "giraffes": "Seattle Zoo/IMG_4575", "green-bird": "Seattle Zoo/IMG_4604", "gorilla-log": "Seattle Zoo/IMG_4646",
    "gorilla-close": "Seattle Zoo/IMG_4656", "flamingo": "Seattle Zoo/IMG_4694", "flamingo-dark": "Seattle Zoo/IMG_4695",
    "flamingo-resting": "Seattle Zoo/IMG_4707", "crow-gull": "Seattle Zoo/IMG_4724", "penguin-splashing": "Seattle Zoo/IMG_4739",
    "penguin-swimming": "Seattle Zoo/IMG_4731", "kookaburra": "Seattle Zoo/_MG_4515", "langur": "Seattle Zoo/_MG_4533",
    "green-bird-front": "Seattle Zoo/_MG_4597", "monkey": "Portland Zoo/IMG_3694", "elephant-swimming": "Portland Zoo/IMG_3611",
    # elephant-trunk (Portland Zoo/IMG_3581) is made by blur-elephant-crowd.py, which hides the visitors behind it.
    "goat": "Portland Zoo/IMG_3561", "ducks": "Portland Zoo/IMG_3537",
}
source, out = Path(sys.argv[1]), Path(__file__).parent.parent / "src/assets/photographs"
for name, pick in PICKS.items():
    place, file = pick.split("/")
    image = ImageOps.exif_transpose(Image.open(source / place / "edited_images" / f"{file}.jpg"))
    profile = image.info.get("icc_profile")
    if profile:
        image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile("sRGB"), outputMode="RGB")
    image = image.convert("RGB")
    image.thumbnail((2000, 2000), Image.Resampling.LANCZOS)
    image.info.clear()
    image.save(out / f"{name}.webp", quality=82, method=5)
print(len(PICKS), "photographs")
