const OATH_POINTS = [
  "Aku bersumpah demi Apollo sang tabib, Asclepius, Hygieia, Panacea, serta seluruh dewa dan dewi, dengan menjadikan mereka saksiku, bahwa aku akan menepati sumpah dan perjanjian ini sesuai dengan kemampuan dan pertimbanganku.",
  "Aku akan memperlakukan guruku yang telah mengajarkan ilmu ini setara dengan kedua orang tuaku, menjalani hidup dalam kebersamaan dengannya, dan apabila ia membutuhkan bantuan materi, aku akan memberikan sebagian dari milikku kepadanya; memandang keturunannya setara dengan saudara kandungku sendiri, serta mengajarkan ilmu ini kepada mereka apabila mereka ingin mempelajarinya, tanpa memungut bayaran maupun ikatan perjanjian. Aku akan mewariskan ilmu ini melalui tuntunan, kuliah, dan segala bentuk pengajaran lainnya, tidak hanya kepada anak-anakku sendiri, tetapi juga kepada anak-anak guruku, serta kepada para murid yang terikat oleh perjanjian dan sumpah sesuai hukum para tabib, dan tidak kepada orang lain.",
  "Aku akan menerapkan tata laksana pengobatan demi kebaikan dan manfaat pasien sesuai dengan kemampuan dan pertimbanganku terbaik, dan tidak pernah untuk mencelakai atau untuk tujuan yang keliru.",
  "Aku tidak akan memberikan obat yang mematikan kepada siapa pun meskipun diminta, dan tidak akan menyarankan rencana semacam itu. Demikian pula, aku tidak akan memberikan alat atau obat kepada seorang perempuan untuk menggugurkan kandungan. Aku akan menjaga hidup dan keilmuanku dalam kemurnian dan kesucian. Aku tidak akan melakukan pembedahan batu saluran kemih, melainkan menyerahkannya kepada mereka yang memang ahli dalam bidang tersebut.",
  "Ke rumah mana pun aku melangkah masuk, aku akan masuk demi kesembuhan dan kebaikan orang sakit, menjauhkan diri dari segala perbuatan salah dan kerusakan yang disengaja, terutama penyalahgunaan atau pelecehan terhadap laki-laki maupun perempuan, baik yang merdeka maupun hamba sahaya.",
  "Apa pun yang kulihat atau kudengar mengenai kehidupan manusia, baik saat menjalankan praktik merawat orang sakit maupun di luar praktik, yang tidak patut disebarluaskan, akan kusimpan rapat dalam diam dan kujaga sebagai rahasia suci.",
  "Apabila aku menepati sumpah ini dan tidak melanggarnya, semoga aku dianugerahi kenikmatan hidup dan keluhuran ilmu dengan nama baik sepanjang masa; namun apabila aku melanggar dan mengkhianati sumpah ini, biarlah hal yang sebaliknya menimpaku.",
];

export function HippocraticOathSection() {
  return (
    <section
      id="sumpah-hipokrates"
      aria-label="Sumpah Hipokrates"
      className="space-y-6 border-t pt-10"
      style={{ borderColor: "var(--dr-border)" }}
    >
      <div className="max-w-2xl space-y-2">
        <p
          className="text-xs font-bold tracking-widest uppercase"
          style={{ color: "var(--dr-terracotta)" }}
        >
          REFLEKSI ETIKA KEDOKTERAN
        </p>
        <h2 className="font-editorial text-2xl sm:text-3xl">
          Sumpah yang Kelak Akan Kamu Ucapkan.
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          Baca perlahan sebelum atau sesudah belajar—sebagai pengingat untuk siapa ilmu ini
          dipelajari dan dokter seperti apa yang ingin kita wujudkan.
        </p>
      </div>

      {/* Surat arsip klasik berbingkai ganda */}
      <article
        aria-label="Naskah Sumpah Hipokrates"
        className="rounded-xl border p-2 shadow-sm sm:p-3"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        <div
          className="rounded-lg border px-5 py-7 sm:px-10 sm:py-10"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-paper)",
          }}
        >
          <header
            className="flex flex-col items-center border-b pb-5 text-center"
            style={{ borderColor: "var(--dr-border)" }}
          >
            <span
              className="text-[11px] font-semibold tracking-widest uppercase"
              style={{ color: "var(--dr-muted)" }}
            >
              Naskah Klasik Kedokteran &middot; Kos, Abad ke-5 SM
            </span>
            <span
              aria-hidden="true"
              className="my-2 text-sm"
              style={{ color: "var(--dr-terracotta)" }}
            >
              &#10022;
            </span>
            <h3 className="font-editorial text-xl sm:text-2xl">
              Sumpah Dokter — Sumpah Hipokrates
            </h3>
          </header>

          <ol className="font-editorial mt-6 space-y-4 text-[15px] leading-relaxed sm:text-base">
            {OATH_POINTS.map((point, idx) => (
              <li key={idx} className="flex gap-3.5">
                <span
                  className="mt-0.5 shrink-0 text-xs font-bold tabular-nums"
                  style={{ color: "var(--dr-terracotta)" }}
                >
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ol>

          <footer
            className="mt-8 flex flex-col items-center gap-3 border-t pt-6 text-center"
            style={{ borderColor: "var(--dr-border)" }}
          >
            <div
              aria-hidden="true"
              className="font-editorial inline-flex h-10 w-10 items-center justify-center rounded-full border text-lg"
              style={{
                borderColor: "var(--dr-terracotta)",
                color: "var(--dr-terracotta)",
                backgroundColor: "var(--dr-surface)",
              }}
            >
              d.
            </div>
            <p className="font-editorial text-sm italic" style={{ color: "var(--dr-muted)" }}>
              “Untuk dibaca, direnungkan, dan dijaga oleh setiap calon dokter.”
            </p>
          </footer>
        </div>
      </article>
    </section>
  );
}
