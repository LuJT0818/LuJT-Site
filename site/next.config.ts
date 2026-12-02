import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 全站内容随会话身份变化，关掉缓存组件（PPR），
  // 避免任何"静态外壳被复用给另一个用户"的可能。安全优先于那点性能。
  cacheComponents: false,
  // 便于部署到云服务器：产出自包含的 .next/standalone
  output: "standalone",
  experimental: {
    serverActions: {
      // 上传照片的体积上限。默认 1MB，手机拍的照片必然超。
      bodySizeLimit: "16mb",
    },
  },
};

export default nextConfig;
