"use client";

import { useEffect, useRef, useState } from "react";

interface OathSegment {
  text: string;
  strong?: boolean;
}

interface OathClause {
  roman: string;
  segments: OathSegment[];
}

const OATH_CLAUSES: OathClause[] = [
  {
    roman: "I",
    segments: [
      {
        text: "Aku bersumpah demi Apollo sang tabib, Asclepius, Hygieia, Panacea, serta seluruh dewa dan dewi, dengan menjadikan mereka saksiku, bahwa aku akan ",
      },
      {
        text: "menepati sumpah dan perjanjian ini sesuai dengan kemampuan dan pertimbanganku.",
        strong: true,
      },
    ],
  },
  {
    roman: "II",
    segments: [
      { text: "Aku akan " },
      {
        text: "memperlakukan guruku yang telah mengajarkan ilmu ini setara dengan kedua orang tuaku,",
        strong: true,
      },
      {
        text: " menjalani hidup dalam kebersamaan dengannya, dan apabila ia membutuhkan bantuan materi, aku akan memberikan sebagian dari milikku kepadanya; memandang keturunannya setara dengan saudara kandungku sendiri, serta mengajarkan ilmu ini kepada mereka apabila mereka ingin mempelajarinya, tanpa memungut bayaran maupun ikatan perjanjian. Aku akan ",
      },
      { text: "mewariskan ilmu ini", strong: true },
      {
        text: " melalui tuntunan, kuliah, dan segala bentuk pengajaran lainnya, tidak hanya kepada anak-anakku sendiri, tetapi juga kepada anak-anak guruku, serta kepada para murid yang terikat oleh perjanjian dan sumpah sesuai hukum para tabib, dan tidak kepada orang lain.",
      },
    ],
  },
  {
    roman: "III",
    segments: [
      { text: "Aku akan menerapkan tata laksana pengobatan " },
      { text: "demi kebaikan dan manfaat pasien", strong: true },
      { text: " sesuai dengan kemampuan dan pertimbanganku terbaik, dan " },
      { text: "tidak pernah untuk mencelakai", strong: true },
      { text: " atau untuk tujuan yang keliru." },
    ],
  },
  {
    roman: "IV",
    segments: [
      {
        text: "Aku tidak akan memberikan obat yang mematikan kepada siapa pun meskipun diminta, dan tidak akan menyarankan rencana semacam itu. Demikian pula, aku tidak akan memberikan alat atau obat kepada seorang perempuan untuk menggugurkan kandungan. Aku akan ",
      },
      {
        text: "menjaga hidup dan keilmuanku dalam kemurnian dan kesucian.",
        strong: true,
      },
      {
        text: " Aku tidak akan melakukan pembedahan batu saluran kemih, melainkan menyerahkannya kepada mereka yang memang ahli dalam bidang tersebut.",
      },
    ],
  },
  {
    roman: "V",
    segments: [
      { text: "Ke rumah mana pun aku melangkah masuk, aku akan " },
      { text: "masuk demi kesembuhan dan kebaikan orang sakit,", strong: true },
      {
        text: " menjauhkan diri dari segala perbuatan salah dan kerusakan yang disengaja, terutama penyalahgunaan atau pelecehan terhadap laki-laki maupun perempuan, baik yang merdeka maupun hamba sahaya.",
      },
    ],
  },
  {
    roman: "VI",
    segments: [
      {
        text: "Apa pun yang kulihat atau kudengar mengenai kehidupan manusia, baik saat menjalankan praktik merawat orang sakit maupun di luar praktik, yang tidak patut disebarluaskan, akan ",
      },
      {
        text: "kusimpan rapat dalam diam dan kujaga sebagai rahasia suci.",
        strong: true,
      },
    ],
  },
  {
    roman: "VII",
    segments: [
      {
        text: "Apabila aku menepati sumpah ini dan tidak melanggarnya, semoga aku dianugerahi kenikmatan hidup dan ",
      },
      {
        text: "keluhuran ilmu dengan nama baik sepanjang masa;",
        strong: true,
      },
      {
        text: " namun apabila aku melanggar dan mengkhianati sumpah ini, biarlah hal yang sebaliknya menimpaku.",
      },
    ],
  },
];

export function HippocraticOathSection() {
  const headerRef = useRef<HTMLDivElement | null>(null);
  const verseRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [visibleVerses, setVisibleVerses] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => {
        setHeaderVisible(true);
        setVisibleVerses(Object.fromEntries(OATH_CLAUSES.map((_, i) => [i, true])));
      }, 0);
      return () => window.clearTimeout(timer);
    }

    const headerObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHeaderVisible(true);
          headerObserver.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    if (headerRef.current) headerObserver.observe(headerRef.current);

    const verseObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number((entry.target as HTMLElement).dataset.index);
          if (!Number.isNaN(idx)) {
            setVisibleVerses((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
            verseObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
    );

    verseRefs.current.forEach((el) => {
      if (el) verseObserver.observe(el);
    });

    return () => {
      headerObserver.disconnect();
      verseObserver.disconnect();
    };
  }, []);

  return (
    <section id="sumpah-hipokrates" aria-label="Sumpah Hipokrates" className="mx-auto max-w-3xl">
      {/* Lembaran manuskrip berbingkai ganda dengan ornamen sudut */}
      <article
        aria-label="Naskah Sumpah Hipokrates"
        className="relative overflow-hidden rounded-2xl border p-2.5 sm:p-4"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
          boxShadow: "0 18px 50px -28px rgba(24, 24, 21, 0.16)",
        }}
      >
        {/* Cahaya ambient tipis di puncak naskah */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 opacity-35"
          style={{
            background:
              "radial-gradient(60% 100% at 50% 0%, var(--dr-terracotta), transparent 78%)",
          }}
        />

        <div
          className="relative rounded-xl border px-6 py-10 sm:px-14 sm:py-16"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-paper)",
          }}
        >
          {/* Ornamen sudut halus (4 penjuru) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l opacity-45"
            style={{ borderColor: "var(--dr-terracotta)" }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 h-3 w-3 border-t border-r opacity-45"
            style={{ borderColor: "var(--dr-terracotta)" }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l opacity-45"
            style={{ borderColor: "var(--dr-terracotta)" }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r border-b opacity-45"
            style={{ borderColor: "var(--dr-terracotta)" }}
          />

          {/* Header tunggal yang tenang dan seremonial */}
          <header ref={headerRef} className="flex flex-col items-center text-center">
            <p
              className="text-[10px] font-medium tracking-[0.26em] uppercase sm:text-[11px]"
              style={{ color: "var(--dr-muted)" }}
            >
              Naskah Klasik Kedokteran
            </p>
            <p
              className="font-classical mt-1 text-xs italic tracking-[0.14em]"
              style={{ color: "var(--dr-terracotta)" }}
            >
              Kos, Abad ke-5 SM
            </p>

            <h2
              className="font-editorial mt-5 text-3xl font-normal tracking-tight sm:text-5xl"
              style={{ color: "var(--dr-ink)" }}
            >
              Sumpah Hipokrates
            </h2>

            <p
              className="font-classical mt-3 max-w-md text-sm italic leading-relaxed sm:text-[15px]"
              style={{ color: "var(--dr-muted)" }}
            >
              Ikrar yang kelak akan kamu ucapkan. Baca perlahan sebagai pengingat untuk siapa ilmu
              ini dipelajari.
            </p>

            {/* Garis tipis terbentang halus dengan ornamen bintang */}
            <div className="mt-7 flex w-full max-w-xs items-center gap-3">
              <div
                data-visible={headerVisible}
                className="dr-oath-rule h-px flex-1 opacity-40"
                style={{ backgroundColor: "var(--dr-terracotta)" }}
              />
              <span
                aria-hidden="true"
                className="text-xs opacity-75"
                style={{ color: "var(--dr-terracotta)" }}
              >
                &#10022;
              </span>
              <div
                data-visible={headerVisible}
                className="dr-oath-rule h-px flex-1 opacity-40"
                style={{ backgroundColor: "var(--dr-terracotta)" }}
              />
            </div>
          </header>

          {/* Isi Naskah: Newsreader tipis & bernapas, inti ikrar ditebalkan */}
          <ol className="font-classical mx-auto mt-10 max-w-[54ch] space-y-7 text-left text-[16px] leading-[1.95] sm:mt-12 sm:space-y-8 sm:text-[18px] sm:leading-[2]">
            {OATH_CLAUSES.map((clause, idx) => (
              <li
                key={clause.roman}
                data-index={idx}
                data-visible={Boolean(visibleVerses[idx])}
                ref={(el) => {
                  verseRefs.current[idx] = el;
                }}
                className="dr-oath-verse grid grid-cols-[1.75rem_1fr] items-baseline gap-3 sm:grid-cols-[2.25rem_1fr] sm:gap-5"
              >
                <span
                  className="text-right text-xs tracking-[0.14em] opacity-70 select-none sm:text-[13px]"
                  style={{ color: "var(--dr-terracotta)" }}
                >
                  {clause.roman}
                </span>
                <p
                  className="font-normal"
                  style={{ color: "color-mix(in srgb, var(--dr-ink) 78%, var(--dr-paper))" }}
                >
                  {clause.segments.map((seg, sIdx) => {
                    if (idx === 0 && sIdx === 0) {
                      return (
                        <span key={sIdx}>
                          <span
                            className="font-editorial float-left mr-2.5 mt-1 text-4xl leading-[0.82] sm:text-5xl"
                            style={{ color: "var(--dr-terracotta)" }}
                          >
                            {seg.text.charAt(0)}
                          </span>
                          {seg.text.slice(1)}
                        </span>
                      );
                    }
                    if (seg.strong) {
                      return (
                        <strong
                          key={sIdx}
                          className="font-semibold"
                          style={{ color: "var(--dr-ink)" }}
                        >
                          {seg.text}
                        </strong>
                      );
                    }
                    return <span key={sIdx}>{seg.text}</span>;
                  })}
                </p>
              </li>
            ))}
          </ol>

          {/* Penutup & Segel Monogram */}
          <footer className="mt-12 flex flex-col items-center gap-4 pt-8 text-center">
            <div
              className="h-px w-16 opacity-35"
              style={{ backgroundColor: "var(--dr-terracotta)" }}
            />
            <div
              aria-hidden="true"
              className="font-editorial inline-flex h-11 w-11 items-center justify-center rounded-full border text-lg"
              style={{
                borderColor: "color-mix(in srgb, var(--dr-terracotta) 55%, transparent)",
                color: "var(--dr-terracotta)",
                backgroundColor: "var(--dr-surface)",
              }}
            >
              d.
            </div>
            <p
              className="font-classical max-w-sm text-sm italic leading-relaxed"
              style={{ color: "var(--dr-muted)" }}
            >
              “Untuk dibaca perlahan, direnungkan, dan dijaga oleh setiap calon dokter.”
            </p>
          </footer>
        </div>
      </article>
    </section>
  );
}
