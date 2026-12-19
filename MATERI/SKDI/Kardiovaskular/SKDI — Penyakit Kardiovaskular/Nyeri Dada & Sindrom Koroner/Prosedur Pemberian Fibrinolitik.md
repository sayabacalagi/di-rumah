---
title: "Prosedur Pemberian Fibrinolitik"
legacy_title: "Prosedur Pemberian Fibrinolitik"
---

# Prosedur Pemberian Fibrinolitik

### Rekomendasi Pemberian:

- Waktu: Dalam 12 jam sejak awitan gejala
- Kondisi: Pasien tanpa kontraindikasi
- Indikasi: PCI primer tidak bisa dilakukan dalam 120 menit sejak kontak medis pertama

### Pemilihan Agen Fibrinolitik:

| Lebih Disarankan | Kurang Disarankan |
| --- | --- |
| Agen spesifik fibrin:
- Tenekteplase
- Alteplase
- Reteplase | Agen tidak spesifik fibrin:
- Streptokinase |

### Flowchart Pengambilan Keputusan:

```mermaid
graph TD
    A["Pasien STEMI"] --> B{"PCI dalam 120 menit?"}
    B -- Ya --> C["Lakukan PCI"]
    B -- Tidak --> D{"Awitan gejala < 12 jam?"}
    D -- Ya --> E{"Ada kontraindikasi?"}
    E -- Tidak --> F["Berikan fibrinolitik"]
    E -- Ya --> G["Pertimbangkan alternatif lain"]
    D -- Tidak --> G
```
