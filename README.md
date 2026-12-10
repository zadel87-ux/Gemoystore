# GEMOY STORE: cara pasang di Vercel

1. Upload semua file ini (index.html, admin.html, folder api) ke repo GitHub, lalu Import di Vercel.
2. Di Vercel: Storage > Create > pilih Upstash Redis (Marketplace) > hubungkan ke proyek. Variabel KV_REST_API_URL dan KV_REST_API_TOKEN terisi otomatis.
3. Di Settings > Environment Variables, tambahkan:
   - ADMIN_PASSWORD = password panel admin (pakai yang panjang dan sulit ditebak)
   - TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID (opsional, untuk notifikasi order ke Telegram)
4. Redeploy. Pembeli order di halaman utama. Pemilik buka /admin.html, masuk dengan ADMIN_PASSWORD, lalu lihat bukti bayar dan ubah status order (baru, diproses, selesai, ditolak).
