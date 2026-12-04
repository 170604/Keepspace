import os
from PIL import Image, ImageDraw

def generate_icons():
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    master_path = os.path.join(project_root, 'apps', 'mobile', 'assets', 'icon-master.png')
    mobile_assets = os.path.join(project_root, 'apps', 'mobile', 'assets')
    web_public = os.path.join(project_root, 'apps', 'web', 'public')

    if not os.path.exists(master_path):
        raise FileNotFoundError(f"Master icon not found at {master_path}")

    src = Image.open(master_path).convert('RGBA')

    # 1. Base clean squircle with transparent corners
    squircle = src.copy()
    for pt in [(0, 0), (1023, 0), (0, 1023), (1023, 1023)]:
        ImageDraw.floodfill(squircle, pt, (0, 0, 0, 0), thresh=40)

    # Main Expo / mobile icon
    squircle.save(os.path.join(mobile_assets, 'icon.png'), 'PNG')
    print("Generated apps/mobile/assets/icon.png (1024x1024)")

    # Full-bleed square icon (edge-to-edge crimson background)
    full_bleed = Image.new('RGBA', (1024, 1024), (126, 1, 1, 255))
    full_bleed.paste(squircle, (0, 0), squircle)
    full_bleed.save(os.path.join(mobile_assets, 'icon-fullbleed.png'), 'PNG')
    print("Generated apps/mobile/assets/icon-fullbleed.png (1024x1024)")

    # Android Adaptive Icon foreground (sized within 66% safe zone circle)
    adaptive = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    sq_scaled = squircle.resize((720, 720), Image.Resampling.LANCZOS)
    offset = ((1024 - 720) // 2, (1024 - 720) // 2)
    adaptive.paste(sq_scaled, offset, sq_scaled)
    adaptive.save(os.path.join(mobile_assets, 'adaptive-icon.png'), 'PNG')
    print("Generated apps/mobile/assets/adaptive-icon.png (1024x1024)")

    # Splash screen icon
    splash = squircle.resize((512, 512), Image.Resampling.LANCZOS)
    splash.save(os.path.join(mobile_assets, 'splash-icon.png'), 'PNG')
    print("Generated apps/mobile/assets/splash-icon.png (512x512)")

    # Mobile & Web Favicons
    fav_48 = squircle.resize((48, 48), Image.Resampling.LANCZOS)
    fav_48.save(os.path.join(mobile_assets, 'favicon.png'), 'PNG')
    fav_48.save(os.path.join(web_public, 'favicon.png'), 'PNG')
    print("Generated favicons (48x48)")

    fav_32 = squircle.resize((32, 32), Image.Resampling.LANCZOS)
    fav_32.save(os.path.join(web_public, 'favicon-32x32.png'), 'PNG')
    print("Generated web favicon-32x32.png")

    touch_180 = squircle.resize((180, 180), Image.Resampling.LANCZOS)
    touch_180.save(os.path.join(web_public, 'apple-touch-icon.png'), 'PNG')
    print("Generated web apple-touch-icon.png (180x180)")

    web_512 = squircle.resize((512, 512), Image.Resampling.LANCZOS)
    web_512.save(os.path.join(web_public, 'keepspace-icon.png'), 'PNG')
    print("Generated web keepspace-icon.png (512x512)")

if __name__ == '__main__':
    generate_icons()
