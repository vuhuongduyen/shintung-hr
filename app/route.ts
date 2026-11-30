import index from "../public/index.html?raw";
import {requireChatGPTUser} from "./chatgpt-auth";

export async function GET(request: Request){
  const url=new URL(request.url);
  const reviewExample=/^review-demo\/v1\/(schedule|member|director|complete)$/.test(url.searchParams.get("work")||"");
  if(!reviewExample&&(["work","hrCase","goal"].some(key=>url.searchParams.has(key))||/^-?\d+$/.test(url.searchParams.get("assessmentCar")||""))){
    await requireChatGPTUser("/"+url.search);
  }
  return new Response(index,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store"}});
}
