from PIL import Image
import os

source = r"C:\Users\LENOVO\.gemini\antigravity\brain\21f33098-16fc-4b55-88ff-d86d78ae3ceb\app_icon_logo_1774029467935.png"
base_dir = r"android\app\src\main\res"

sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

if __name__ == "__main__":
    img = Image.open(source).convert("RGBA")
    for density, size in sizes.items():
        out_path = os.path.join(base_dir, density)
        os.makedirs(out_path, exist_ok=True)
        resized = img.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(os.path.join(out_path, "ic_launcher.png"), "PNG")
        resized.save(os.path.join(out_path, "ic_launcher_round.png"), "PNG")
    print("Icons resized successfully!")
