import type { NextConfig } from "next";
const config: NextConfig = { distDir:process.env.FASALFLOW_PRO_BUILD==="1"?".next-pro-build":process.env.FASALFLOW_PRO_DEV==="1"?".next-professional":process.env.FASALFLOW_LOCAL_DEV==="1"?".next-local":process.env.FASALFLOW_VERIFY_BUILD==="2"?".next-release":process.env.FASALFLOW_VERIFY_BUILD==="1"?".next-verify":".next", poweredByHeader:false, devIndicators:false, agentRules:false, experimental:{agentUpgrade:false} };
export default config;
