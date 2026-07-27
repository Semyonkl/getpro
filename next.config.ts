import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Фотографии заявки уходят одним multipart-телом server action:
    // до 6 файлов × 5 МБ (см. src/lib/images.ts) плюс накладные расходы.
    serverActions: { bodySizeLimit: "32mb" },
  },
};

export default nextConfig;
