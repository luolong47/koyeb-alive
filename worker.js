// 封装核心的唤醒逻辑，包含 503 自动重试
async function wakeUpService(url) {
  let finalStatus = 0;
  try {
    console.log(`[请求] 发起访问: ${url}`);
    const headers = { 
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) WakeUp/1.0',
      'Cache-Control': 'no-cache'
    };
    
    let response = await fetch(url, { headers });
    finalStatus = response.status;
    console.log(`[第一次请求] 返回状态码: ${finalStatus}`);

    // 针对 Koyeb 常见的 503 进行重试
    if (finalStatus === 503) {
      console.log("[重试机制] 收到 503，等待 5 秒后再次请求...");
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      const retryResponse = await fetch(url, { headers });
      finalStatus = retryResponse.status;
      console.log(`[第二次请求] 返回状态码: ${finalStatus}`);
    }
  } catch (e) {
    console.error(`[请求异常] 错误信息: ${e.message}`);
    finalStatus = 500;
  }
  
  return finalStatus;
}

export default {
  // 1. 定时保活入口
  async scheduled(event, env, ctx) {
    const url = env.TARGET_URL;
    const delay = Math.floor(Math.random() * 20000);
    console.log(`[定时触发] 随机延迟 ${delay / 1000} 秒后开始执行唤醒任务...`);

    const performTask = async () => {
      await new Promise(resolve => setTimeout(resolve, delay));
      const status = await wakeUpService(url);
      console.log(`[定时触发] 唤醒任务完成，最终状态码: ${status}`);
    };

    ctx.waitUntil(performTask());
  },

  // 2. 手动测试入口 (通过浏览器直接访问 Workers 链接)
  async fetch(request, env, ctx) {
    const url = env.TARGET_URL;
    console.log("[手动触发] 开始执行唤醒任务...");
    const status = await wakeUpService(url);
    console.log(`[手动触发] 唤醒任务完成，最终状态码: ${status}`);
    
    return new Response(`手动触发完成，最终状态码: ${status}`, {
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' }
    });
  }
};
