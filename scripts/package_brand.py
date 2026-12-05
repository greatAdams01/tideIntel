"""Package the identity and its source without bundling unrelated project files."""
from pathlib import Path
import zipfile

root=Path(__file__).resolve().parents[1]
dest=root/'output/branding/Tideintel-Brand-Kit-v1.zip'
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
    for p in sorted((root/'brand').rglob('*')):
        if p.is_file():z.write(p,p.relative_to(root))
    for name in ['build_brand.py','export_brand.mjs','package_brand.py','check_brand.mjs']:
        z.write(root/'scripts'/name,'scripts/'+name)
    p=root/'output/pdf/Tideintel-Brand-Guidelines-v1.pdf'
    z.write(p,p.relative_to(root))
    p=root/'output/branding/07-field-intelligence-claw-dots.png'
    z.write(p,'reference/approved-concept.png')
print(f'{dest} ({dest.stat().st_size:,} bytes)')
