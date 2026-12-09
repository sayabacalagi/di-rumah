export const INDONESIAN_FK_LIST = [
  "FK Universitas Syiah Kuala (USK)",
  "FK Universitas Malikussaleh",
  "FK Universitas Teuku Umar",
  "FK Universitas Sumatera Utara (USU)",
  "FK Universitas Prima Indonesia (UNPRI)",
  "FK Universitas HKBP Nommensen",
  "FK Universitas Methodist Indonesia",
  "FK Universitas Islam Sumatera Utara (UISU)",
  "FK Institut Kesehatan Helvetia",
  "FK Universitas Muhammadiyah Sumatera Utara (UMSU)",
  "FK UIN Sumatera Utara",
  "FK Universitas Andalas (UNAND)",
  "FK Universitas Baiturrahmah",
  "FK Universitas Riau (UNRI)",
  "FK Universitas Abdurrab",
  "FK Universitas Awal Bros",
  "FK Universitas Jambi (UNJA)",
  "FK Universitas Sriwijaya (UNSRI)",
  "FK Universitas Muhammadiyah Palembang",
  "FK Universitas Lampung (UNILA)",
  "FK UIN Raden Intan Lampung",
  "FK Universitas Indonesia (UI)",
  "FK Universitas Trisakti",
  "FK Universitas Tarumanagara (UNTAR)",
  "FKIK Universitas Katolik Indonesia Atma Jaya",
  "FK Universitas Kristen Indonesia (UKI)",
  "FK Universitas YARSI",
  "FK UPN Veteran Jakarta",
  "FK Universitas Muhammadiyah Jakarta (UMJ)",
  "FK UIN Syarif Hidayatullah Jakarta",
  "FK Universitas Padjadjaran (UNPAD)",
  "FK Universitas Pendidikan Indonesia (UPI)",
  "FK Universitas Pasundan (Unpas)",
  "FK Universitas Swadaya Gunung Jati (UGJ)",
  "FK Universitas Kristen Maranatha",
  "FK Universitas Islam Bandung (UNISBA)",
  "FK Universitas Jenderal Achmad Yani (UNJANI)",
  "FK Universitas Sultan Ageng Tirtayasa (UNTIRTA)",
  "FK Universitas Pelita Harapan (UPH)",
  "FK Universitas Diponegoro (UNDIP)",
  "FK Universitas Sebelas Maret (UNS)",
  "FK Universitas Islam Sultan Agung (UNISSULA)",
  "FK Universitas Muhammadiyah Semarang (UNIMUS)",
  "FK Universitas Wahid Hasyim (UNWAHAS)",
  "FK Universitas Dian Nuswantoro (UDINUS)",
  "FK Universitas Muhammadiyah Purwokerto (UMP)",
  "FK Universitas Jenderal Soedirman (UNSOED)",
  "FK-KMK Universitas Gadjah Mada (UGM)",
  "FK Universitas Islam Indonesia (UII)",
  "FK Universitas Muhammadiyah Yogyakarta (UMY)",
  "FK Universitas Ahmad Dahlan (UAD)",
  "FK Universitas Kristen Duta Wacana (UKDW)",
  "FK Universitas 'Aisyiyah Yogyakarta (UNISA)",
  "FK UIN Sunan Kalijaga",
  "FK Universitas Airlangga (UNAIR)",
  "FK Universitas Brawijaya (UB)",
  "FK Universitas Surabaya (Ubaya)",
  "FK Universitas Katolik Widya Mandala",
  "FK Universitas Ciputra",
  "FK Universitas Nahdlatul Ulama Surabaya (UNUSA)",
  "FK Universitas Hang Tuah",
  "FK Universitas Wijaya Kusuma Surabaya (UWKS)",
  "FK Universitas Jember (UNEJ)",
  "FK Universitas Muhammadiyah Malang (UMM)",
  "FK Universitas Muhammadiyah Surabaya (UMSurabaya)",
  "FK UIN Maulana Malik Ibrahim Malang",
  "FK Universitas Islam Malang (UNISMA)",
  "FK Universitas Negeri Surabaya (UNESA)",
  "FK Universitas Negeri Malang (UM)",
  "FK Institut Teknologi Sepuluh Nopember (ITS)",
  "FK Universitas Udayana (UNUD)",
  "FK Universitas Warmadewa",
  "FK Universitas Mataram (UNRAM)",
  "FK Universitas Nusa Cendana (UNDANA)",
  "FK Universitas Hasanuddin (UNHAS)",
  "FK Universitas Muslim Indonesia (UMI)",
  "FK Universitas Sam Ratulangi (UNSRAT)",
  "FK Universitas Katolik De La Salle Manado",
  "FK Universitas Negeri Manado (UNIMA)",
  "FK Universitas Tadulako (UNTAD)",
  "FK Universitas Halu Oleo (UHO)",
  "FK Universitas Negeri Gorontalo (UNG)",
  "FK Universitas Muhammadiyah Gorontalo (UMGO)",
  "FK Universitas Tanjungpura (UNTAN)",
  "FK Universitas Lambung Mangkurat (ULM)",
  "FK Universitas Mulawarman (UNMUL)",
  "FK Universitas Muhammadiyah Kalimantan Timur (UMKT)",
  "FK Universitas Palangka Raya (UPR)",
  "FK Universitas Pattimura (UNPATTI)",
  "FK Universitas Khairun (Unkhair)",
  "FK Universitas Cenderawasih (UNCEN)",
] as const;

export type IndonesianFkName = (typeof INDONESIAN_FK_LIST)[number];

export interface DominionCommunity {
  number: number;
  slug: string;
  name: string;
  region: string;
  animal: string;
  category: "dominion";
  campuses: readonly string[];
  description: string;
}

export const DOMINION_COMMUNITIES: DominionCommunity[] = [
  {
    "number": 1,
    "slug": "tigris-dominion",
    "name": "Tigris Dominion",
    "region": "Aceh – Sumatera Utara",
    "animal": "Harimau Sumatera",
    "campuses": [
      "FK Universitas Syiah Kuala (USK)",
      "FK Universitas Malikussaleh",
      "FK Universitas Teuku Umar",
      "FK Universitas Sumatera Utara (USU)",
      "FK Universitas Prima Indonesia (UNPRI)",
      "FK Universitas HKBP Nommensen",
      "FK Universitas Methodist Indonesia"
    ],
    "category": "dominion",
    "description": "Aceh – Sumatera Utara • Harimau Sumatera. Ruang sejawat untuk 7 FK."
  },
  {
    "number": 2,
    "slug": "pongo-dominion",
    "name": "Pongo Dominion",
    "region": "Sumut – Sumbar – Riau",
    "animal": "Orangutan Sumatera",
    "campuses": [
      "FK Universitas Islam Sumatera Utara (UISU)",
      "FK Institut Kesehatan Helvetia",
      "FK Universitas Muhammadiyah Sumatera Utara (UMSU)",
      "FK UIN Sumatera Utara",
      "FK Universitas Andalas (UNAND)",
      "FK Universitas Baiturrahmah",
      "FK Universitas Riau (UNRI)"
    ],
    "category": "dominion",
    "description": "Sumut – Sumbar – Riau • Orangutan Sumatera. Ruang sejawat untuk 7 FK."
  },
  {
    "number": 3,
    "slug": "elephas-dominion",
    "name": "Elephas Dominion",
    "region": "Riau – Jambi – Sumsel – Lampung",
    "animal": "Gajah Sumatera",
    "campuses": [
      "FK Universitas Abdurrab",
      "FK Universitas Awal Bros",
      "FK Universitas Jambi (UNJA)",
      "FK Universitas Sriwijaya (UNSRI)",
      "FK Universitas Muhammadiyah Palembang",
      "FK Universitas Lampung (UNILA)",
      "FK UIN Raden Intan Lampung"
    ],
    "category": "dominion",
    "description": "Riau – Jambi – Sumsel – Lampung • Gajah Sumatera. Ruang sejawat untuk 7 FK."
  },
  {
    "number": 4,
    "slug": "rhinoceros-dominion",
    "name": "Rhinoceros Dominion",
    "region": "Jakarta",
    "animal": "Badak Jawa",
    "campuses": [
      "FK Universitas Indonesia (UI)",
      "FK Universitas Trisakti",
      "FK Universitas Tarumanagara (UNTAR)",
      "FKIK Universitas Katolik Indonesia Atma Jaya",
      "FK Universitas Kristen Indonesia (UKI)",
      "FK Universitas YARSI",
      "FK UPN Veteran Jakarta",
      "FK Universitas Muhammadiyah Jakarta (UMJ)",
      "FK UIN Syarif Hidayatullah Jakarta"
    ],
    "category": "dominion",
    "description": "Jakarta • Badak Jawa. Ruang sejawat untuk 9 FK."
  },
  {
    "number": 5,
    "slug": "pardus-dominion",
    "name": "Pardus Dominion",
    "region": "Jawa Barat – Banten",
    "animal": "Macan tutul Jawa",
    "campuses": [
      "FK Universitas Padjadjaran (UNPAD)",
      "FK Universitas Pendidikan Indonesia (UPI)",
      "FK Universitas Pasundan (Unpas)",
      "FK Universitas Swadaya Gunung Jati (UGJ)",
      "FK Universitas Kristen Maranatha",
      "FK Universitas Islam Bandung (UNISBA)",
      "FK Universitas Jenderal Achmad Yani (UNJANI)",
      "FK Universitas Sultan Ageng Tirtayasa (UNTIRTA)",
      "FK Universitas Pelita Harapan (UPH)"
    ],
    "category": "dominion",
    "description": "Jawa Barat – Banten • Macan tutul Jawa. Ruang sejawat untuk 9 FK."
  },
  {
    "number": 6,
    "slug": "bos-dominion",
    "name": "Bos Dominion",
    "region": "Jawa Tengah",
    "animal": "Banteng Jawa",
    "campuses": [
      "FK Universitas Diponegoro (UNDIP)",
      "FK Universitas Sebelas Maret (UNS)",
      "FK Universitas Islam Sultan Agung (UNISSULA)",
      "FK Universitas Muhammadiyah Semarang (UNIMUS)",
      "FK Universitas Wahid Hasyim (UNWAHAS)",
      "FK Universitas Dian Nuswantoro (UDINUS)",
      "FK Universitas Muhammadiyah Purwokerto (UMP)",
      "FK Universitas Jenderal Soedirman (UNSOED)"
    ],
    "category": "dominion",
    "description": "Jawa Tengah • Banteng Jawa. Ruang sejawat untuk 8 FK."
  },
  {
    "number": 7,
    "slug": "nisaetus-dominion",
    "name": "Nisaetus Dominion",
    "region": "DI Yogyakarta",
    "animal": "Elang Jawa",
    "campuses": [
      "FK-KMK Universitas Gadjah Mada (UGM)",
      "FK Universitas Islam Indonesia (UII)",
      "FK Universitas Muhammadiyah Yogyakarta (UMY)",
      "FK Universitas Ahmad Dahlan (UAD)",
      "FK Universitas Kristen Duta Wacana (UKDW)",
      "FK Universitas 'Aisyiyah Yogyakarta (UNISA)",
      "FK UIN Sunan Kalijaga"
    ],
    "category": "dominion",
    "description": "DI Yogyakarta • Elang Jawa. Ruang sejawat untuk 7 FK."
  },
  {
    "number": 8,
    "slug": "pavo-dominion",
    "name": "Pavo Dominion",
    "region": "Jawa Timur Barat – Tengah",
    "animal": "Merak hijau",
    "campuses": [
      "FK Universitas Airlangga (UNAIR)",
      "FK Universitas Brawijaya (UB)",
      "FK Universitas Surabaya (Ubaya)",
      "FK Universitas Katolik Widya Mandala",
      "FK Universitas Ciputra",
      "FK Universitas Nahdlatul Ulama Surabaya (UNUSA)",
      "FK Universitas Hang Tuah",
      "FK Universitas Wijaya Kusuma Surabaya (UWKS)"
    ],
    "category": "dominion",
    "description": "Jawa Timur Barat – Tengah • Merak hijau. Ruang sejawat untuk 8 FK."
  },
  {
    "number": 9,
    "slug": "manis-dominion",
    "name": "Manis Dominion",
    "region": "Jawa Timur Tengah – Timur",
    "animal": "Trenggiling Sunda",
    "campuses": [
      "FK Universitas Jember (UNEJ)",
      "FK Universitas Muhammadiyah Malang (UMM)",
      "FK Universitas Muhammadiyah Surabaya (UMSurabaya)",
      "FK UIN Maulana Malik Ibrahim Malang",
      "FK Universitas Islam Malang (UNISMA)",
      "FK Universitas Negeri Surabaya (UNESA)",
      "FK Universitas Negeri Malang (UM)",
      "FK Institut Teknologi Sepuluh Nopember (ITS)"
    ],
    "category": "dominion",
    "description": "Jawa Timur Tengah – Timur • Trenggiling Sunda. Ruang sejawat untuk 8 FK."
  },
  {
    "number": 10,
    "slug": "varanus-dominion",
    "name": "Varanus Dominion",
    "region": "Bali – Nusa Tenggara – Sulawesi Selatan",
    "animal": "Komodo",
    "campuses": [
      "FK Universitas Udayana (UNUD)",
      "FK Universitas Warmadewa",
      "FK Universitas Mataram (UNRAM)",
      "FK Universitas Nusa Cendana (UNDANA)",
      "FK Universitas Hasanuddin (UNHAS)",
      "FK Universitas Muslim Indonesia (UMI)"
    ],
    "category": "dominion",
    "description": "Bali – Nusa Tenggara – Sulawesi Selatan • Komodo. Ruang sejawat untuk 6 FK."
  },
  {
    "number": 11,
    "slug": "bubalus-dominion",
    "name": "Bubalus Dominion",
    "region": "Sulawesi Tengah – Utara – Tenggara – Gorontalo",
    "animal": "Anoa dataran rendah",
    "campuses": [
      "FK Universitas Sam Ratulangi (UNSRAT)",
      "FK Universitas Katolik De La Salle Manado",
      "FK Universitas Negeri Manado (UNIMA)",
      "FK Universitas Tadulako (UNTAD)",
      "FK Universitas Halu Oleo (UHO)",
      "FK Universitas Negeri Gorontalo (UNG)",
      "FK Universitas Muhammadiyah Gorontalo (UMGO)"
    ],
    "category": "dominion",
    "description": "Sulawesi Tengah – Utara – Tenggara – Gorontalo • Anoa dataran rendah. Ruang sejawat untuk 7 FK."
  },
  {
    "number": 12,
    "slug": "paradisaea-dominion",
    "name": "Paradisaea Dominion",
    "region": "Kalimantan – Maluku – Papua",
    "animal": "Cenderawasih kuning-besar",
    "campuses": [
      "FK Universitas Tanjungpura (UNTAN)",
      "FK Universitas Lambung Mangkurat (ULM)",
      "FK Universitas Mulawarman (UNMUL)",
      "FK Universitas Muhammadiyah Kalimantan Timur (UMKT)",
      "FK Universitas Palangka Raya (UPR)",
      "FK Universitas Pattimura (UNPATTI)",
      "FK Universitas Khairun (Unkhair)",
      "FK Universitas Cenderawasih (UNCEN)"
    ],
    "category": "dominion",
    "description": "Kalimantan – Maluku – Papua • Cenderawasih kuning-besar. Ruang sejawat untuk 8 FK."
  }
];

export function getDominionByCampus(campus: string | null | undefined): DominionCommunity | null {
  if (!campus) return null;
  const target = campus.trim().toLowerCase();
  return (
    DOMINION_COMMUNITIES.find((d) =>
      d.campuses.some((c) => c.toLowerCase() === target)
    ) ?? null
  );
}
