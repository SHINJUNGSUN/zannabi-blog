import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 예약 글(publishAt)을 가르는 기준 시각. 빌드할 때 한 번 정해지고, 매일 다시 빌드해서 예약 글을 연다.
  env: { BUILD_TIME: String(Date.now()) },
  partialPrefetching: true,
};

export default nextConfig;
