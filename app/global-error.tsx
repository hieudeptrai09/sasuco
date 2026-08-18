"use client";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, 'Segoe UI', Roboto, Arial, sans-serif",
          background: "#f2f4f7",
          color: "#1f1f1f",
        }}
      >
        <title>Lỗi hệ thống — SASUCO</title>
        <div style={{ maxWidth: 480, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>Đã xảy ra lỗi nghiêm trọng</h1>
          <p style={{ color: "#595959", marginBottom: 24 }}>
            {error.message ||
              "Hệ thống SASUCO gặp sự cố không mong muốn. Vui lòng tải lại trang."}
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              padding: "8px 20px",
              borderRadius: 8,
              border: "none",
              background: "#1668dc",
              color: "#fff",
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
