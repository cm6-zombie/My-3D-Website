import { ImageResponse } from "next/og";

export const alt = "Mainak Chandra — QA Automation Engineer | Java, Selenium, TestNG and SQL";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"center",padding:80,background:"#070910",color:"#f5f7fb",borderLeft:"16px solid #56e0d3"}}>
      <div style={{display:"flex",fontSize:24,color:"#56e0d3",letterSpacing:5}}>TEST AUTOMATION · PRODUCTION RELIABILITY</div>
      <div style={{display:"flex",fontSize:72,fontWeight:700,marginTop:35}}>Mainak Chandra</div>
      <div style={{display:"flex",fontSize:42,marginTop:18}}>QA Automation Engineer</div>
      <div style={{display:"flex",fontSize:28,color:"#9aa6b7",marginTop:35}}>Java · Selenium WebDriver · TestNG · SQL</div>
      <div style={{display:"flex",fontSize:22,color:"#9aa6b7",marginTop:45}}>Projects, frameworks and engineering experience</div>
    </div>, size
  );
}
