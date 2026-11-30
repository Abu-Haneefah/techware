# Techware 3D Model Submission Guide for Vendors

Welcome to the **Techware 3D Experience**. As part of our *"See it from every side"* commitment to Nigerian tech buyers, verified vendors on Techware can showcase laptops, monitors, and accessories using interactive 360° 3D models.

This guide outlines technical specifications, file optimization requirements, texture standards, and submission guidelines for uploading 3D product models to the Techware marketplace.

---

## 1. Supported File Formats

| Format | Extension | Status | Recommendation |
| :--- | :--- | :--- | :--- |
| **glTF 2.0 Binary** | `.glb` | **Supported (Primary)** | Single-file format bundling mesh, animations, and textures. Recommended. |
| **glTF 2.0 JSON** | `.gltf` + `.bin` | Supported | Multi-file format. Must be packaged with embedded textures. |
| **OBJ / FBX** | `.obj`, `.fbx` | Legacy Only | Automatically queued for server-side GLB conversion. |

> [!IMPORTANT]
> Always export models as **`.glb`** with embedded PBR textures to ensure fastest load times and zero missing asset links on customer devices.

---

## 2. Technical Asset Budgets

Given Nigerian mobile internet conditions, models must be lean, optimized, and fast to download.

| Metric | Target Budget | Hard Maximum |
| :--- | :--- | :--- |
| **File Size** | **< 5 MB** | 15 MB |
| **Triangle Count (Laptops / PCs)** | 20,000 – 40,000 tris | 60,000 tris |
| **Triangle Count (Accessories / Cables)** | 5,000 – 15,000 tris | 25,000 tris |
| **Draw Calls** | 1 – 4 draw calls | 8 draw calls |
| **Texture Dimensions** | 1024 × 1024 (1K) | 2048 × 2048 (2K) |
| **Texture Format** | JPEG / PNG (WebP if Draco) | PNG |

---

## 3. Scale, Pivot, and Orientation

All models rendered in Techware's Three.js WebGL canvas must adhere to the standard Three.js coordinate system:

1. **Units & Scale**: 1 Three.js unit = **1 meter (1.0 = 1m)**.
   - Example 15.6" Laptop dimensions: ~0.36m width, ~0.02m height, ~0.24m depth.
2. **Coordinate Orientation**: **Y-Up, -Z Forward**.
3. **Pivot Point**: The origin `(0, 0, 0)` must be centered at the bottom base of the device so contact shadows and ground planes render accurately without clipping.
4. **Transform Reset**: Apply all transforms (`Scale 1.0, 1.0, 1.0`, `Rotation 0, 0, 0`) prior to export in Blender, Maya, or 3ds Max.

---

## 4. Materials & Texture Maps (PBR Metallic-Roughness)

Techware utilizes standard **PBR (Physically-Based Rendering)** materials calibrated for neutral studio lighting environments:

- **Base Color (Albedo)**: sRGB color space. Avoid baked-in directional lighting or harsh shadows; ambient occlusion can be multiplied or packed.
- **Metallic-Roughness Map**: Linear color space.
  - Blue channel: **Metallic**
  - Green channel: **Roughness**
- **Normal Map**: Tangent space normal map (OpenGL format, Y+ green channel).
- **Emissive Map**: Used for keyboard backlights, power LEDs, and display screens (e.g. glowing `#22C55E` power indicator).

---

## 5. Procedural 3D Fallback System

If a vendor does not yet have a custom 3D model prepared for an approved product, Techware automatically displays an interactive **Procedural 3D Model** corresponding to the product's category:

- `laptop-generic`: High-poly procedural laptop with clamshell hinge, keyboard chiclet grid, trackpad, and screen.
- `keyboard-generic`: Mechanical keyboard with keycap switches and LED backlight accents.
- `mouse-generic`: Ergonomic wireless mouse with scroll wheel and rubber grip materials.
- `charger-generic`: Power brick with UK 3-pin wall plug pins and braided USB-C cable.
- `phone-case-generic`: Shock-absorbing armor case with camera cutout bumper.
- `earbuds-generic`: In-ear wireless earbuds with magnetic charging capsule case.

Vendors can preview and test all procedural models anytime via the **Model Inspector** at [`/dev/models`](http://localhost:3000/dev/models).

---

## 6. How to Submit Models

1. **Vendor Dashboard**: Navigate to your vendor store portal and edit your product listing.
2. **Media & 3D Section**: Locate the **"Upload 3D Asset (.glb)"** dropzone.
3. **Automated Validation**:
   - The platform verifies MIME type (`model/gltf-binary`), file size, and triangle counts.
   - A real-time 3D preview is rendered in your browser before saving.
4. **Publishing**: Once approved by Techware QC, the 3D toggle will be enabled live on your product page (`/product/[slug]`).

For technical support or asset conversion assistance, reach out to the Techware 3D Lab via email at `3d-support@techware.ng` or WhatsApp `+234 906 911 5484`.
