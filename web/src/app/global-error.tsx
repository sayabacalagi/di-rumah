"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#faf8f3",
          color: "#1f2421",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            textAlign: "center",
            backgroundColor: "#ffffff",
            border: "1px solid rgba(31, 36, 33, 0.1)",
            borderRadius: "16px",
            padding: "28px 24px",
          }}
        >
          <p
            style={{
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#22463a",
              margin: "0 0 8px",
            }}
          >
            di-rumah.
          </p>
          <h1 style={{ fontSize: "20px", margin: "0 0 8px" }}>
            Ada gangguan sementara.
          </h1>
          <p style={{ fontSize: "14px", color: "#5a645e", margin: "0 0 20px", lineHeight: 1.5 }}>
            Koneksi atau halaman sedang terkendala. Coba muat ulang sebentar lagi.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              backgroundColor: "#22463a",
              color: "#ffffff",
              border: "none",
              borderRadius: "9999px",
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Muat ulang
          </button>
        </div>
      </body>
    </html>
  );
}
