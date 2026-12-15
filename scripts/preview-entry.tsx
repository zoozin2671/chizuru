// 한 장짜리 미리보기(HTML 파일 하나)용 진입점. Next.js 없이 같은 화면을 그린다.
import { createRoot } from "react-dom/client";
import Home from "@/app/page";

createRoot(document.getElementById("root")!).render(<Home />);
