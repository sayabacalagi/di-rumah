# Meningitis

**Meningitis** is the inflammation of the meninges, the protective membranes covering the brain and spinal cord. It's associated with abnormal cell counts in the cerebrospinal fluid (CSF) and can be bacterial, viral, or aseptic.

### Classification of Meningitis

| **Type** | **Definition** | **Etiology** | **Symptoms** | **CSF Findings** |
| --- | --- | --- | --- | --- |
| Bacterial | Infection of meninges by bacteria | *S. pneumoniae, N. meningitidis, H. influenzae*, Group B*Streptococcus*,*L. monocytogenes*,*E. coli* | Fever, severe headache, neck stiffness, photophobia, altered mental status, seizures, focal neurological deficits | Turbid, high WBC (>1000/μL), neutrophil predominance, low glucose, high protein |
| Viral | Infection of meninges by viruses | Enteroviruses, herpesviruses (HSV, VZV), arboviruses, mumps virus, HIV | Fever, headache, neck stiffness, photophobia, nausea, vomiting, less severe than bacterial | Clear, normal/slightly elevated WBC (< 500/μL), lymphocyte predominance, normal glucose, normal/slightly elevated protein |
| Fungal | Infection of meninges by fungi | *Cryptococcus neoformans*,*Candida*species,*Histoplasma capsulatum* | Gradual onset headache, fever, altered mental status, often in immunocompromised | Clear/slightly turbid, low to moderately elevated WBC, lymphocyte predominance, low glucose, high protein |
| Aseptic | Inflammation without bacterial growth in cultures | Viruses, partially treated bacterial meningitis, autoimmune causes, drugs | Similar to viral meningitis | Clear, normal/slightly elevated WBC, lymphocyte predominance, normal glucose, normal/slightly elevated protein |

### Main Symptoms and Signs

- Fever
- Headache
- Nuchal rigidity (stiff neck)
- Altered mental status (AMS)
- Nausea and vomiting
- Photophobia
- Systemic inflammation: hypotension, tachycardia
- Increased intracranial pressure: papilledema
- Encephalitis: focal neurological deficits, seizures

### Diagnostics

- **Blood Tests:** BCx, CBC, CMP, CRP, coagulation panel, blood gas analysis
- **Lumbar Puncture (LP):**
    - Bacterial: Cloudy fluid, leukocytosis > 1000, granulocytes, increased glucose, decreased protein
    - Viral: Clear fluid, no white cells, normal glucose and protein
    - Special Stains: Acid-fast (TB), India ink (cryptococcal), Wright-Giemsa (toxoplasmosis)

### LP Contraindications and Imaging Criteria

- Contraindications: Increased ICP, bleeding disorders, local infections
- Image before LP if: FND, AMS, immunocompromised, papilledema, CNS disease history, recent seizures
- Imaging options: CT with/without contrast, MRI with contrast

### Treatment

Empirical antibiotics: Vancomycin + Ceftriaxone

Specific treatments:

- Doxycycline for suspected rickettsial infection
- Ampicillin for Listeria risk groups
- [Acyclovir](https://app.notion.com/p/Acyclovir-bf089c96724f4d3d81c4b6423c7d874e?pvs=21) for suspected viral etiology
- Steroids: Dexamethasone for suspected bacterial causes
- Supportive care: Fluids, electrolytes, antipyretics, pain management, anti-nausea medications
- Monitoring: Serial neurological checks
- Post-exposure prophylaxis: Rifampin or Ceftriaxone

```mermaid
graph TD
    A[Suspected Meningitis] --> B{Contraindications for LP?}
    B -->|Yes| C[Imaging before LP]
    B -->|No| D[Perform LP]
    C --> D
    D --> E{LP Results}
    E -->|Bacterial| F[Empirical Antibiotics]
    E -->|Viral| G[Supportive Care]
    E -->|Aseptic| H[Further Investigation]
    F --> I[Specific Antibiotics]
    G --> J[Antiviral if indicated]
    H --> K[Treat underlying cause]
    I --> L[Monitor and Adjust]
    J --> L
    K --> L
```